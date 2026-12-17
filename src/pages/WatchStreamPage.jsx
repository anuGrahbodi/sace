import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useHistory, useParams } from 'react-router-dom';
import {
  Download,
  Expand,
  Maximize2,
  Minimize2,
  RefreshCw,
  ScanLine,
  Shrink,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import Footer from '../components/Footer';
import { WifiGlyph } from '../components/DeviceFrames';
import { normalizeRoomId } from '../utils/room';
import { SignalingClient } from '../utils/signalingClient';
import { createManagedPeer, isPublicHostname } from '../utils/webrtc';

export default function WatchStreamPage() {
  const history = useHistory();
  const { roomId: rawRoomId } = useParams();
  const roomId = useMemo(() => normalizeRoomId(rawRoomId || ''), [rawRoomId]);

  const videoRef = useRef(null);
  const stageRef = useRef(null);
  const signalingRef = useRef(null);
  const peerRef = useRef(null);
  const wakeLockRef = useRef(null);
  const lastTapRef = useRef(0);
  const retryTimerRef = useRef(null);
  const retryCountRef = useRef(0);
  const mountedRef = useRef(true);

  const [streamStatus, setStreamStatus] = useState('connecting');
  const [statusMessage, setStatusMessage] = useState(() =>
    isPublicHostname() ? 'Connecting securely peer-to-peer...' : 'Connecting over Local LAN...'
  );
  const [remoteStream, setRemoteStream] = useState(null);
  const [isMuted, setIsMuted] = useState(true);
  const [fillMode, setFillMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [snapshotToast, setSnapshotToast] = useState('');

  const clearRetryTimer = useCallback(() => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const closePeer = useCallback(() => {
    clearRetryTimer();
    if (peerRef.current) {
      peerRef.current.close();
      peerRef.current = null;
    }
    setRemoteStream(null);
  }, [clearRetryTimer]);

  useEffect(() => {
    mountedRef.current = true;
    if (!roomId) {
      setStreamStatus('offline');
      setStatusMessage('Invalid room code.');
      return undefined;
    }

    const client = new SignalingClient({
      roomId,
      onOpen: () => {
        setStreamStatus('connecting');
        setStatusMessage(`Joining room ${roomId}...`);
        client.send({ type: 'join-room', roomId });
      },
      onMessage: async (msg) => {
        if (!mountedRef.current) return;

        switch (msg.type) {
          case 'room-waiting': {
            closePeer();
            setStreamStatus('waiting');
            setStatusMessage(msg.message || `Waiting for camera in ${roomId}...`);
            break;
          }
          case 'joined-room': {
            setStreamStatus('connecting');
            setStatusMessage('Camera found — establishing live video stream...');
            break;
          }
          case 'offer': {
            closePeer();

            const managedPeer = createManagedPeer({
              useStun: isPublicHostname(),
              onIceCandidate: (candidate) => {
                client.send({
                  type: 'ice-candidate',
                  roomId,
                  candidate,
                });
              },
              onTrack: (incomingStream) => {
                if (!mountedRef.current) return;
                clearRetryTimer();
                retryCountRef.current = 0;
                setRemoteStream(incomingStream);
                setStreamStatus('live');
                setStatusMessage('Live connected');
              },
              onConnectionStateChange: (state, iceState) => {
                if (!mountedRef.current) return;
                if (state === 'connected' || iceState === 'connected' || iceState === 'completed') {
                  clearRetryTimer();
                  retryCountRef.current = 0;
                  setStreamStatus('live');
                  setStatusMessage('Live connected');
                } else if (state === 'failed' || iceState === 'failed') {
                  if (retryCountRef.current < 4) {
                    retryCountRef.current += 1;
                    const delay = retryCountRef.current * 2000;
                    setStreamStatus('connecting');
                    setStatusMessage(`Network switched — auto-reconnecting (${retryCountRef.current}/4)...`);
                    clearRetryTimer();
                    retryTimerRef.current = setTimeout(() => {
                      if (mountedRef.current) {
                        client.send({ type: 'request-offer', roomId });
                      }
                    }, delay);
                  } else {
                    setStreamStatus('offline');
                    setStatusMessage(
                      'Connection failed. Check Wi-Fi / internet and tap Reconnect.'
                    );
                  }
                } else if (state === 'disconnected') {
                  setStreamStatus('connecting');
                  setStatusMessage('Connection interrupted, reconnecting...');
                }
              },
            });

            peerRef.current = managedPeer;

            try {
              await managedPeer.setRemoteDescriptionAndFlush(msg.sdp);
              const answer = await managedPeer.pc.createAnswer();
              await managedPeer.pc.setLocalDescription(answer);
              client.send({
                type: 'answer',
                roomId,
                sdp: managedPeer.pc.localDescription,
              });
            } catch {
              setStreamStatus('offline');
              setStatusMessage('Failed to complete WebRTC handshake.');
            }
            break;
          }
          case 'ice-candidate': {
            if (peerRef.current && msg.candidate) {
              await peerRef.current.addRemoteIceCandidate(msg.candidate);
            }
            break;
          }
          case 'broadcaster-left': {
            closePeer();
            if (msg.reason === 'room-closed') {
              setStreamStatus('closed');
              setStatusMessage('Camera session was disconnected by the host device.');
            } else {
              setStreamStatus('waiting');
              setStatusMessage('Camera disconnected temporarily — waiting to reconnect...');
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

    return () => {
      mountedRef.current = false;
      clearRetryTimer();
      closePeer();
      client.send({ type: 'leave-room' });
      client.close();
      signalingRef.current = null;
    };
  }, [roomId, closePeer, clearRetryTimer]);

  // Keep phone screen awake while actively monitoring the live camera
  useEffect(() => {
    let active = true;

    async function requestWakeLock() {
      if (!navigator.wakeLock || !navigator.wakeLock.request) return;
      try {
        const lock = await navigator.wakeLock.request('screen');
        if (active) {
          wakeLockRef.current = lock;
        } else {
          lock.release().catch(() => {});
        }
      } catch {
        // Ignore if disallowed
      }
    }

    requestWakeLock();

    function handleVisibility() {
      if (document.visibilityState === 'visible') {
        requestWakeLock();
      }
    }

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibility);
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.srcObject = remoteStream || null;
    if (remoteStream) {
      video.play().catch(() => {});
    }
  }, [remoteStream]);

  useEffect(() => {
    function handleFsChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  function handleReconnect() {
    retryCountRef.current = 0;
    closePeer();
    setStreamStatus('connecting');
    setStatusMessage('Requesting fresh camera stream...');
    signalingRef.current?.send({ type: 'request-offer', roomId });
  }

  function handleToggleMute() {
    const next = !isMuted;
    setIsMuted(next);
    if (videoRef.current) {
      videoRef.current.muted = next;
      videoRef.current.play().catch(() => {});
    }
  }

  function handleToggleFillMode() {
    setFillMode((prev) => !prev);
  }

  function handleVideoTouchEnd() {
    if (!remoteStream) return;
    const now = Date.now();
    if (now - lastTapRef.current < 320) {
      setFillMode((prev) => !prev);
    }
    lastTapRef.current = now;
  }

  async function handleToggleFullscreen() {
    const stage = stageRef.current;
    const video = videoRef.current;
    try {
      if (!document.fullscreenElement) {
        if (stage && stage.requestFullscreen) {
          await stage.requestFullscreen();
        } else if (video && video.webkitEnterFullscreen) {
          video.webkitEnterFullscreen();
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen rejection
    }
  }

  function handleSnapshot() {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const link = document.createElement('a');
    link.download = `sace-${roomId}-${timestamp}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();

    setSnapshotToast('Snapshot saved to your device.');
    setTimeout(() => setSnapshotToast(''), 2500);
  }

  function handleDisconnect() {
    closePeer();
    signalingRef.current?.send({ type: 'leave-room' });
    history.push('/');
  }

  const pillClass =
    streamStatus === 'live'
      ? 'live'
      : streamStatus === 'waiting'
      ? 'warn'
      : streamStatus === 'closed' || streamStatus === 'offline'
      ? 'danger'
      : '';

  const pillLabel =
    streamStatus === 'live'
      ? 'Live'
      : streamStatus === 'waiting'
      ? 'Waiting'
      : streamStatus === 'closed'
      ? 'Ended'
      : streamStatus === 'offline'
      ? 'Offline'
      : 'Connecting...';

  return (
    <div className="sace-page watch-page-root">
      <BrandLogo
        rightSlot={
          <Link to="/scan" className="header-pill-btn">
            <ScanLine size={16} />
            <span>Scan QR</span>
          </Link>
        }
      />

      <main className="sace-stage-wrap watch-stage-wrap">
        <div className="sace-container">
          <section className="sace-card viewer-card" aria-label="Live Camera Viewer">
            <div className="subpage-top-bar watch-subpage-bar">
              <div>
                <h1 className="subpage-title">{roomId || 'Live Camera'}</h1>
                <p className="subpage-subtitle desktop-only-block">
                  {remoteStream ? statusMessage : 'Peer-to-peer live monitor · Screen Wake Lock active'}
                </p>
              </div>
              <span className={`status-pill ${pillClass}`} role="status" aria-live="polite">
                <span className="status-dot" />
                <span>{pillLabel}</span>
              </span>
            </div>

            <div className="viewer-stage-shell">
              <div className="laptop-top-bar desktop-only-flex">
                <span className="laptop-bar-label">P2P Encrypted · Screen Awake</span>
                <span className="laptop-cam-dot" aria-hidden="true" />
                <div className="laptop-wifi-wrap">
                  <WifiGlyph size={18} />
                </div>
              </div>

              <div
                className="viewer-video-stage"
                ref={stageRef}
                onDoubleClick={() => remoteStream && handleToggleFillMode()}
                onTouchEnd={handleVideoTouchEnd}
              >
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted={isMuted}
                  className={fillMode ? 'viewer-video-cover' : ''}
                />

                {/* One-tap unmute helper pill when stream starts muted on mobile */}
                {remoteStream && isMuted && (
                  <button
                    type="button"
                    className="viewer-unmute-pill"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleMute();
                    }}
                    onTouchEnd={(e) => e.stopPropagation()}
                  >
                    <VolumeX size={15} />
                    <span>Tap for sound</span>
                  </button>
                )}

                {!remoteStream && (
                  <div className="viewport-overlay-msg">
                    <Wifi
                      size={32}
                      color={
                        streamStatus === 'waiting'
                          ? '#fbbf24'
                          : streamStatus === 'closed' || streamStatus === 'offline'
                          ? '#fb7185'
                          : '#4ce0e8'
                      }
                    />
                    <p style={{ margin: 0, maxWidth: 320 }}>{statusMessage}</p>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                      <button
                        type="button"
                        className="sace-btn sace-btn-primary sace-btn-sm"
                        onClick={handleReconnect}
                      >
                        <RefreshCw size={14} />
                        <span>Reconnect</span>
                      </button>
                      <Link to="/scan" className="sace-btn sace-btn-secondary sace-btn-sm">
                        <ScanLine size={14} />
                        <span>Scan QR</span>
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="viewer-controls-row">
              <div className="viewer-controls-left">
                <button
                  type="button"
                  className={`sace-btn sace-btn-sm ${isMuted ? 'sace-btn-secondary' : 'sace-btn-primary'}`}
                  onClick={handleToggleMute}
                  disabled={!remoteStream}
                >
                  {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                  <span>{isMuted ? 'Unmute' : 'Sound'}</span>
                </button>

                <button
                  type="button"
                  className={`sace-btn sace-btn-sm ${fillMode ? 'sace-btn-primary' : 'sace-btn-secondary'}`}
                  onClick={handleToggleFillMode}
                  disabled={!remoteStream}
                  title="Toggle fit or fill zoom"
                >
                  {fillMode ? <Shrink size={16} /> : <Expand size={16} />}
                  <span>{fillMode ? 'Fit' : 'Zoom'}</span>
                </button>

                <button
                  type="button"
                  className="sace-btn sace-btn-secondary sace-btn-sm"
                  onClick={handleSnapshot}
                  disabled={!remoteStream}
                >
                  <Download size={16} />
                  <span>Snap</span>
                </button>

                <button
                  type="button"
                  className="sace-btn sace-btn-secondary sace-btn-sm"
                  onClick={handleToggleFullscreen}
                  disabled={!remoteStream}
                >
                  {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                  <span>{isFullscreen ? 'Exit' : 'Full'}</span>
                </button>

                <button
                  type="button"
                  className="sace-btn sace-btn-secondary sace-btn-sm"
                  onClick={handleReconnect}
                  title="Reconnect live stream"
                >
                  <RefreshCw size={15} />
                  <span>Refresh</span>
                </button>
              </div>

              <button
                type="button"
                className="sace-btn sace-btn-danger-outline sace-btn-sm viewer-disconnect-btn"
                onClick={handleDisconnect}
              >
                Disconnect
              </button>
            </div>

            {snapshotToast && <div className="inline-notice">{snapshotToast}</div>}
          </section>
        </div>
      </main>

      <div className="desktop-only-block">
        <Footer />
      </div>
    </div>
  );
}
