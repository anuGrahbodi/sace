// Pure offline LAN config (zero external servers)
export const LAN_RTC_CONFIG = {
  iceServers: [],
  iceCandidatePoolSize: 2,
};

// Hybrid config when HTTPS Tunnel is active: prefers direct Local LAN host candidates first,
// and seamlessly falls back to STUN if cafe Wi-Fi uses AP Isolation or phone uses cellular data.
export const HYBRID_RTC_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: 'stun:stun.l.google.com:19302' },
  ],
  iceCandidatePoolSize: 4,
};

export function isPublicHostname(hostname = typeof window !== 'undefined' ? window.location.hostname : '') {
  if (!hostname) return false;
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') return false;
  if (/^192\.168\.\d+\.\d+$/.test(hostname)) return false;
  if (/^10\.\d+\.\d+\.\d+$/.test(hostname)) return false;
  if (/^172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+$/.test(hostname)) return false;
  return true;
}

export function createManagedPeer({
  onIceCandidate,
  onConnectionStateChange,
  onTrack,
  useStun = false,
}) {
  const pc = new RTCPeerConnection(useStun ? HYBRID_RTC_CONFIG : LAN_RTC_CONFIG);
  const pendingCandidates = [];
  let remoteDescReady = false;

  pc.onicecandidate = (event) => {
    if (event.candidate && typeof onIceCandidate === 'function') {
      onIceCandidate(event.candidate);
    }
  };

  pc.onconnectionstatechange = () => {
    if (typeof onConnectionStateChange === 'function') {
      onConnectionStateChange(pc.connectionState, pc.iceConnectionState);
    }
  };

  pc.oniceconnectionstatechange = () => {
    if (typeof onConnectionStateChange === 'function') {
      onConnectionStateChange(pc.connectionState, pc.iceConnectionState);
    }
  };

  if (typeof onTrack === 'function') {
    const fallbackStream = new MediaStream();
    pc.ontrack = (event) => {
      if (event.streams && event.streams[0]) {
        onTrack(event.streams[0]);
      } else if (event.track) {
        fallbackStream.addTrack(event.track);
        onTrack(fallbackStream);
      }
    };
  }

  async function addRemoteIceCandidate(candidate) {
    if (!candidate) return;
    if (!remoteDescReady) {
      pendingCandidates.push(candidate);
      return;
    }
    try {
      await pc.addIceCandidate(new RTCIceCandidate(candidate));
    } catch {
      // Ignore late candidates
    }
  }

  async function setRemoteDescriptionAndFlush(sdp) {
    await pc.setRemoteDescription(new RTCSessionDescription(sdp));
    remoteDescReady = true;
    while (pendingCandidates.length > 0) {
      const next = pendingCandidates.shift();
      try {
        await pc.addIceCandidate(new RTCIceCandidate(next));
      } catch {
        // Ignore stale candidates
      }
    }
  }

  async function replaceTracksFromStream(stream) {
    if (!stream) return false;
    const senders = pc.getSenders();
    const newVideo = stream.getVideoTracks()[0] || null;
    const newAudio = stream.getAudioTracks()[0] || null;

    let replaced = false;
    const videoSender = senders.find((s) => s.track && s.track.kind === 'video');
    const audioSender = senders.find((s) => s.track && s.track.kind === 'audio');

    if (videoSender && newVideo) {
      await videoSender.replaceTrack(newVideo);
      replaced = true;
    }
    if (audioSender && newAudio) {
      await audioSender.replaceTrack(newAudio);
    }
    return replaced;
  }

  function close() {
    pc.onicecandidate = null;
    pc.onconnectionstatechange = null;
    pc.oniceconnectionstatechange = null;
    pc.ontrack = null;
    try {
      pc.close();
    } catch {
      // ignore
    }
  }

  return {
    pc,
    addRemoteIceCandidate,
    setRemoteDescriptionAndFlush,
    replaceTracksFromStream,
    close,
  };
}

export function stopMediaStream(stream) {
  if (!stream) return;
  stream.getTracks().forEach((track) => {
    try {
      track.stop();
    } catch {
      // ignore
    }
  });
}
