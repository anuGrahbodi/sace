const MAX_RECONNECT_ATTEMPTS = 10;

export function getSignalingUrl(roomId = '') {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const query = roomId ? `?room=${encodeURIComponent(roomId)}` : '';
  return `${protocol}//${window.location.host}/ws${query}`;
}

export class SignalingClient {
  constructor({ roomId = '', onMessage, onOpen, onStatusChange }) {
    this.roomId = roomId;
    this.onMessage = onMessage;
    this.onOpen = onOpen;
    this.onStatusChange = onStatusChange;

    this.ws = null;
    this.manualClose = false;
    this.reconnectAttempts = 0;
    this.reconnectTimer = null;
    this.pingTimer = null;

    this._handleResume = () => {
      if (this.manualClose) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (!this.ws || this.ws.readyState === WebSocket.CLOSED) {
        this.reconnectAttempts = 0;
        this._openSocket();
      }
    };
  }

  connect() {
    this.manualClose = false;
    this.reconnectAttempts = 0;
    if (typeof window !== 'undefined') {
      window.addEventListener('online', this._handleResume);
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this._handleResume);
    }
    this._openSocket();
  }

  _setStatus(status) {
    if (typeof this.onStatusChange === 'function') {
      this.onStatusChange(status);
    }
  }

  _openSocket() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const url = getSignalingUrl(this.roomId);
    this._setStatus(this.reconnectAttempts > 0 ? 'reconnecting' : 'connecting');

    let ws;
    try {
      ws = new WebSocket(url);
    } catch {
      this._scheduleReconnect();
      return;
    }

    this.ws = ws;

    ws.onopen = () => {
      this.reconnectAttempts = 0;
      this._setStatus('connected');
      this._startPing();
      if (typeof this.onOpen === 'function') {
        this.onOpen();
      }
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'pong') return;
        if (typeof this.onMessage === 'function') {
          this.onMessage(data);
        }
      } catch {
        // Ignore malformed packets
      }
    };

    ws.onclose = (event) => {
      this._stopPing();
      if (this.ws === ws) {
        this.ws = null;
      }
      // Do not hammer server if closed manually or explicitly rejected by policy/rate limit
      if (this.manualClose || event?.code === 1008 || (event?.code >= 4000 && event?.code <= 4999)) {
        this._setStatus('disconnected');
      } else {
        this._scheduleReconnect();
      }
    };

    ws.onerror = () => {
      // onclose handles backoff
    };
  }

  _startPing() {
    this._stopPing();
    this.pingTimer = setInterval(() => {
      this.send({ type: 'ping' });
    }, 15000);
  }

  _stopPing() {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  _scheduleReconnect() {
    if (this.manualClose) return;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    // Pause background reconnects when tab is hidden; visibilitychange will resume cleanly
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      this._setStatus('disconnected');
      return;
    }

    if (this.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      this._setStatus('disconnected');
      return;
    }

    this.reconnectAttempts += 1;
    // Exponential backoff: 1s, 2s, 4s, 8s, 16s, capped at 30s
    const delayMs = Math.min(1000 * Math.pow(2, this.reconnectAttempts - 1), 30000);
    this._setStatus('reconnecting');
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.manualClose) {
        this._openSocket();
      }
    }, delayMs);
  }

  send(payload) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }

  close() {
    this.manualClose = true;
    this._stopPing();
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this._handleResume);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this._handleResume);
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      try {
        this.ws.close(1000, 'client-closed');
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this._setStatus('disconnected');
  }
}
