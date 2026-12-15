import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { buildWatchUrl, generateRoomId } from '../utils/room';
import { SignalingClient } from '../utils/signalingClient';
import { createManagedPeer, isPublicHostname, stopMediaStream } from '../utils/webrtc';

const BroadcasterSessionContext = createContext(null);
export const TUNNEL_TARGET_VALUE = '__TUNNEL__';

export function BroadcasterSessionProvider({ children }) {
  const [stream, setStream] = useState(null);
  const [cameraStatus, setCameraStatus] = useState('idle'); // idle | requesting | active | denied
  const [cameraError, setCameraError] = useState('');
  const [facingMode, setFacingMode] = useState('user');
  const [videoDevices, setVideoDevices] = useState([]);

  const [roomId, setRoomId] = useState(() => generateRoomId());
  const [interfaces, setInterfaces] = useState([]);
  const [selectedIp, setSelectedIp] = useState('');
  const [publicUrl, setPublicUrl] = useState('');
  const [serverPort, setServerPort] = useState(() => window.location.port || '3000');

  const [signalingStatus, setSignalingStatus] = useState('disconnected');
  const [viewerCount, setViewerCount] = useState(0);

  const streamRef = useRef(null);
  const signalingRef = useRef(null);
  const peersRef = useRef(new Map());
  const pendingViewersRef = useRef(new Set());
  const roomIdRef = useRef(roomId);
  const facingModeRef = useRef(facingMode);
  const useStunRef = useRef(isPublicHostname());
  const mountedRef = useRef(true);

  roomIdRef.current = roomId;
  facingModeRef.current = facingMode;
  useStunRef.current = Boolean(publicUrl) || isPublicHostname();

  const watchUrl = useMemo(() => {
    // Public domain (e.g. https://sace.cloud) always generates QR pointing directly to its own origin
    if (isPublicHostname()) {
      return `${window.location.origin}/watch/${roomId}`;
    }
    if (publicUrl && (selectedIp === TUNNEL_TARGET_VALUE || !selectedIp)) {
      return `${publicUrl.replace(/\/+$/, '')}/watch/${roomId}`;
    }
    const protocol = window.location.protocol === 'http:' ? 'http' : 'https';
    const ip =
      selectedIp && selectedIp !== TUNNEL_TARGET_VALUE ? selectedIp : window.location.hostname;
    return buildWatchUrl({
      ip,
      port: window.location.port || serverPort,
      protocol,
      roomId,
    });
  }, [publicUrl, selectedIp, serverPort, roomId]);

  // Discover host LAN IP / active HTTPS Tunnel URL only when running locally (not on public domain)
  useEffect(() => {
    if (isPublicHostname()) {
      setInterfaces([]);
      setPublicUrl('');
      setSelectedIp('');
      return undefined;
    }

    let active = true;
    let pollTimer = null;

    async function loadNetworkInfo() {
      try {
        const res = await fetch('/api/network-info');
        if (!res.ok) return;
        const data = await res.json();
        if (!active || !data) return;

        const list = Array.isArray(data.interfaces) ? data.interfaces : [];
        setInterfaces(list);
        if (data.port) setServerPort(String(data.port));

        if (data.publicUrl) {
          setPublicUrl(data.publicUrl);
          setSelectedIp((prev) =>
            !prev || prev === data.primaryIp || prev === window.location.hostname
              ? TUNNEL_TARGET_VALUE
              : prev
          );
          return;
        }

        const currentHost = window.location.hostname;
        const matchesCurrent = list.find((item) => item.address === currentHost);
        setSelectedIp((prev) => {
          if (prev) return prev;
          if (matchesCurrent) return matchesCurrent.address;
          return data.primaryIp || currentHost;
        });

        if (data.tunnelState === 'starting') {
          pollTimer = setTimeout(loadNetworkInfo, 2000);
        }
      } catch {
        if (active) {
          setSelectedIp((prev) => prev || window.location.hostname);
        }
      }
    }

    loadNetworkInfo();

    return () => {
      active = false;
      if (pollTimer) clearTimeout(pollTimer);
    };
  }, []);

  const closeAllPeers = useCallback(() => {
    for (const peer of peersRef.current.values()) {
      peer.close();
    }
    peersRef.current.clear();
    pendingViewersRef.current.clear();
    setViewerCount(0);
  }, []);

  const createOfferForViewer = useCallback(async (viewerId) => {
    const activeStream = streamRef.current;
    const signaling = signalingRef.current;
    if (!signaling) return;

    if (!activeStream) {
      pendingViewersRef.current.add(viewerId);
      return;
    }

    pendingViewersRef.current.delete(viewerId);

    const existing = peersRef.current.get(viewerId);
    if (existing) {
      existing.close();
      peersRef.current.delete(viewerId);
    }

    const managedPeer = createManagedPeer({
      useStun: useStunRef.current,
      onIceCandidate: (candidate) => {
        signaling.send({
          type: 'ice-candidate',
          viewerId,
          candidate,
        });
      },
      onConnectionStateChange: (state) => {
        if (state === 'failed' || state === 'closed') {
          const current = peersRef.current.get(viewerId);
          if (current === managedPeer) {
            managedPeer.close();
            peersRef.current.delete(viewerId);
          }
        }
      },
    });

    peersRef.current.set(viewerId, managedPeer);

    activeStream.getTracks().forEach((track) => {
      managedPeer.pc.addTrack(track, activeStream);
    });

    try {
      const offer = await managedPeer.pc.createOffer();
      await managedPeer.pc.setLocalDescription(offer);
      signaling.send({
        type: 'offer',
        viewerId,
        sdp: managedPeer.pc.localDescription,
      });
    } catch {
      managedPeer.close();
      peersRef.current.delete(viewerId);
    }
  }, []);

  const ensureSignalingConnected = useCallback(() => {
    if (signalingRef.current) {
      return signalingRef.current;
    }

    const client = new SignalingClient({
      roomId: roomIdRef.current,
      onStatusChange: (status) => {
        if (mountedRef.current) setSignalingStatus(status);
      },
      onOpen: () => {
        client.send({
          type: 'register-broadcaster',
          roomId: roomIdRef.current,
          videoEnabled: true,
          audioEnabled: true,
        });
      },
      onMessage: async (msg) => {
        if (!mountedRef.current) return;

        switch (msg.type) {
          case 'broadcaster-registered': {
            setViewerCount(msg.viewerCount || 0);
            break;
          }
          case 'viewer-joined': {
            setViewerCount(msg.viewerCount || 0);
            await createOfferForViewer(msg.viewerId);
            break;
          }
          case 'viewer-left': {
            setViewerCount(msg.viewerCount || 0);
            pendingViewersRef.current.delete(msg.viewerId);
            const peer = peersRef.current.get(msg.viewerId);
            if (peer) {
              peer.close();
              peersRef.current.delete(msg.viewerId);
            }
            break;
          }
          case 'answer': {
            const peer = peersRef.current.get(msg.viewerId);
            if (peer && msg.sdp) {
              try {
                await peer.setRemoteDescriptionAndFlush(msg.sdp);
              } catch {
                // Ignore stale answer
              }
            }
            break;
          }
          case 'ice-candidate': {
            const peer = peersRef.current.get(msg.viewerId);
            if (peer && msg.candidate) {
              await peer.addRemoteIceCandidate(msg.candidate);
            }
            break;
          }
          case 'error': {
            if (msg.code === 'ROOM_TAKEN') {
              const fresh = generateRoomId();
              roomIdRef.current = fresh;
              setRoomId(fresh);
              // Reconnect to a fresh Durable Object instance keyed by the new roomId
              client.close();
              if (signalingRef.current === client) {
                signalingRef.current = null;
              }
              setTimeout(() => {
                if (mountedRef.current) {
                  ensureSignalingConnected();
                }
              }, 0);
            }
            break;
          }
          default:
            break;
        }
      },
    });

    signalingRef.current = client;
    client.connect();
    return client;
  }, [createOfferForViewer]);

  const acquireStream = useCallback(
    async ({ requestedFacing = facingModeRef.current, deviceId = null, forceReacquire = false } = {}) => {
      if (!forceReacquire && streamRef.current) {
        const hasLiveVideo = streamRef.current
          .getVideoTracks()
          .some((track) => track.readyState === 'live');
        if (hasLiveVideo) {
          setCameraStatus('active');
          setCameraError('');
          ensureSignalingConnected();
          return true;
        }
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraStatus('denied');
        setCameraError(
          'Camera access requires HTTPS. Please make sure the URL starts with https://.'
        );
        return false;
      }

      setCameraStatus('requesting');
      setCameraError('');

      // Release existing camera first so mobile single-sensor devices don't throw NotReadableError
      if (streamRef.current) {
        stopMediaStream(streamRef.current);
        streamRef.current = null;
      }

      const videoConstraint = deviceId
        ? { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
        : {
            facingMode: { ideal: requestedFacing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          };

      let acquiredStream = null;
      try {
        acquiredStream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraint,
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
          },
        });
      } catch (err) {
        if (err && (err.name === 'NotFoundError' || err.name === 'OverconstrainedError')) {
          try {
            acquiredStream = await navigator.mediaDevices.getUserMedia({
              video: deviceId ? { deviceId: { exact: deviceId } } : true,
              audio: false,
            });
          } catch (fallbackErr) {
            if (mountedRef.current) {
              setCameraStatus('denied');
              setCameraError(
                fallbackErr?.name === 'NotAllowedError'
                  ? 'Camera permission was denied. Please allow camera access in your browser.'
                  : 'No camera detected or camera is currently in use.'
              );
            }
            return false;
          }
        } else {
          if (mountedRef.current) {
            setCameraStatus('denied');
            setCameraError(
              err?.name === 'NotAllowedError'
                ? 'Camera permission was denied. Please allow camera access in your browser.'
                : `Unable to start camera (${err?.message || 'unknown error'}).`
            );
          }
          return false;
        }
      }

      if (!mountedRef.current) {
        stopMediaStream(acquiredStream);
        return false;
      }

      // Detect actual facingMode reported by the active video track when available
      const activeTrack = acquiredStream.getVideoTracks()[0];
      const trackSettings = activeTrack?.getSettings?.() || {};
      const resolvedFacing =
        trackSettings.facingMode === 'environment' || trackSettings.facingMode === 'user'
          ? trackSettings.facingMode
          : requestedFacing;
      facingModeRef.current = resolvedFacing;
      setFacingMode(resolvedFacing);

      // Handle unexpected hardware unplug / OS camera revocation cleanly
      if (activeTrack) {
        activeTrack.onended = () => {
          if (!mountedRef.current || streamRef.current !== acquiredStream) return;
          closeAllPeers();
          if (signalingRef.current) {
            signalingRef.current.send({ type: 'close-room' });
            signalingRef.current.close();
            signalingRef.current = null;
          }
          streamRef.current = null;
          setStream(null);
          setCameraStatus('denied');
          setCameraError(
            'Camera was disconnected by your device or browser. Tap Try Again to reconnect.'
          );
        };
      }

      streamRef.current = acquiredStream;
      setStream(acquiredStream);
      setCameraStatus('active');

      // Enumerate available cameras after permission is granted
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        if (mountedRef.current) {
          setVideoDevices(devices.filter((d) => d.kind === 'videoinput'));
        }
      } catch {
        // Ignore enumeration errors
      }

      ensureSignalingConnected();

      // Seamlessly push new tracks to active viewers without breaking connections
      for (const [viewerId, peer] of peersRef.current.entries()) {
        const replaced = await peer.replaceTracksFromStream(acquiredStream);
        if (!replaced) {
          await createOfferForViewer(viewerId);
        }
      }

      const pendingIds = Array.from(pendingViewersRef.current);
      for (const viewerId of pendingIds) {
        await createOfferForViewer(viewerId);
      }

      return true;
    },
    [closeAllPeers, createOfferForViewer, ensureSignalingConnected]
  );

  const requestCameraAccess = useCallback(
    () => acquireStream({ requestedFacing: facingModeRef.current, forceReacquire: false }),
    [acquireStream]
  );

  const switchCamera = useCallback(async () => {
    const nextFacing = facingModeRef.current === 'user' ? 'environment' : 'user';
    if (videoDevices.length > 1 && streamRef.current) {
      const currentTrack = streamRef.current.getVideoTracks()[0];
      const currentId = currentTrack?.getSettings?.().deviceId;
      const currentIndex = videoDevices.findIndex((d) => d.deviceId === currentId);
      const nextDevice = videoDevices[(currentIndex + 1) % videoDevices.length];
      return acquireStream({
        requestedFacing: nextFacing,
        deviceId: nextDevice.deviceId,
        forceReacquire: true,
      });
    }
    return acquireStream({ requestedFacing: nextFacing, forceReacquire: true });
  }, [acquireStream, videoDevices]);

  const disconnectAndRotateRoom = useCallback(() => {
    const freshRoom = generateRoomId();
    roomIdRef.current = freshRoom;
    closeAllPeers();
    if (signalingRef.current) {
      signalingRef.current.send({ type: 'close-room' });
      signalingRef.current.close();
      signalingRef.current = null;
    }
    setRoomId(freshRoom);
    // Reconnect signaling bound to the new room (enables per-room Cloudflare Durable Object sharding)
    ensureSignalingConnected();
  }, [closeAllPeers, ensureSignalingConnected]);

  const stopSession = useCallback(() => {
    closeAllPeers();
    if (signalingRef.current) {
      signalingRef.current.send({ type: 'close-room' });
      signalingRef.current.close();
      signalingRef.current = null;
    }
    if (streamRef.current) {
      stopMediaStream(streamRef.current);
      streamRef.current = null;
    }
    setStream(null);
    setCameraStatus('idle');
    setCameraError('');
    setSignalingStatus('disconnected');
    const fresh = generateRoomId();
    roomIdRef.current = fresh;
    setRoomId(fresh);
  }, [closeAllPeers]);

  useEffect(() => {
    mountedRef.current = true;

    function handlePageHide() {
      if (signalingRef.current) {
        signalingRef.current.send({ type: 'close-room' });
      }
    }

    window.addEventListener('pagehide', handlePageHide);

    return () => {
      mountedRef.current = false;
      window.removeEventListener('pagehide', handlePageHide);
      if (signalingRef.current) {
        signalingRef.current.send({ type: 'close-room' });
        signalingRef.current.close();
        signalingRef.current = null;
      }
      for (const peer of peersRef.current.values()) {
        peer.close();
      }
      peersRef.current.clear();
      if (streamRef.current) {
        stopMediaStream(streamRef.current);
        streamRef.current = null;
      }
    };
  }, []);

  const canSwitchCamera =
    videoDevices.length > 1 || /Android|iPhone|iPad/i.test(navigator.userAgent);

  const value = useMemo(
    () => ({
      stream,
      cameraStatus,
      cameraError,
      facingMode,
      canSwitchCamera,
      roomId,
      watchUrl,
      publicUrl,
      interfaces,
      selectedIp,
      setSelectedIp,
      signalingStatus,
      viewerCount,
      hasConnectedViewer: viewerCount > 0,
      requestCameraAccess,
      switchCamera,
      disconnectAndRotateRoom,
      stopSession,
    }),
    [
      stream,
      cameraStatus,
      cameraError,
      facingMode,
      canSwitchCamera,
      roomId,
      watchUrl,
      publicUrl,
      interfaces,
      selectedIp,
      signalingStatus,
      viewerCount,
      requestCameraAccess,
      switchCamera,
      disconnectAndRotateRoom,
      stopSession,
    ]
  );

  return (
    <BroadcasterSessionContext.Provider value={value}>
      {children}
    </BroadcasterSessionContext.Provider>
  );
}

export function useBroadcasterSession() {
  const ctx = useContext(BroadcasterSessionContext);
  if (!ctx) {
    throw new Error('useBroadcasterSession must be used inside BroadcasterSessionProvider');
  }
  return ctx;
}
