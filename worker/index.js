import { DurableObject } from 'cloudflare:workers';

const MAX_MESSAGE_BYTES = 32 * 1024; // 32 KB max signaling message
const MAX_SOCKETS_PER_ROOM = 16; // 1 broadcaster + up to 15 simultaneous viewers
const RATE_LIMIT_WINDOW_MS = 10_000; // 10 second sliding window
const RATE_LIMIT_MAX_MESSAGES = 60; // Max 60 messages per 10s per socket

const SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(self), microphone=(self), display-capture=(), geolocation=()',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' wss: https:; font-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
};

const STATIC_SPA_ROUTES = new Set([
  '/',
  '/scan',
  '/permission',
  '/camera',
  '/camera/connected',
  '/blank-screen',
]);

function isKnownAppRoute(pathname) {
  if (STATIC_SPA_ROUTES.has(pathname)) return true;
  if (/^\/watch\/[A-Za-z0-9_-]{3,32}$/.test(pathname)) return true;
  return false;
}

const NOT_FOUND_HTML = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex, nofollow" />
    <title>404 — Page Not Found | Sacé Safe Café Camera</title>
    <style>
      * { box-sizing: border-box; }
      body { margin: 0; min-height: 100dvh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 20px; background: #0b0d0e; color: #f4f7f8; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif; padding: 24px; }
      .brand { display: inline-flex; align-items: center; gap: 10px; text-decoration: none; color: #f4f7f8; font-size: 18px; font-weight: 700; letter-spacing: -0.02em; }
      .sa { background: #4ce0e8; color: #0b0d0e; border-radius: 6px; padding: 2px 7px 3px; line-height: 1.1; }
      .div { color: #384148; font-weight: 400; }
      .tag { color: #b0b9c1; font-weight: 400; font-size: 16px; }
      main { max-width: 440px; width: 100%; background: #16191b; border: 1px solid #2a3035; border-radius: 20px; padding: 36px 28px; text-align: center; box-shadow: 0 24px 48px -12px rgba(0,0,0,0.55); }
      .badge { display: inline-block; padding: 4px 10px; border-radius: 6px; background: rgba(76, 224, 232, 0.14); color: #4ce0e8; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; margin-bottom: 12px; }
      h1 { margin: 0 0 10px; font-size: 24px; line-height: 1.25; letter-spacing: -0.02em; }
      p { margin: 0 0 24px; color: #b0b9c1; font-size: 15px; line-height: 1.55; }
      .cta { display: inline-flex; align-items: center; justify-content: center; height: 46px; padding: 0 24px; border-radius: 12px; background: #4ce0e8; color: #0b0d0e; font-weight: 700; font-size: 15px; text-decoration: none; transition: background 150ms ease, transform 150ms ease, box-shadow 150ms ease; }
      .cta:hover { background: #74ebf1; transform: translateY(-1px); box-shadow: 0 0 24px rgba(76, 224, 232, 0.25); }
      .cta:focus-visible { outline: 2px solid #4ce0e8; outline-offset: 3px; }
    </style>
  </head>
  <body>
    <a href="/" class="brand" aria-label="Sacé — Safe Café Camera Home">
      <span><span class="sa">Sa</span> cé</span>
      <span class="div" aria-hidden="true">|</span>
      <span class="tag">Safe Café Camera</span>
    </a>
    <main>
      <span class="badge">404 NOT FOUND</span>
      <h1>This page doesn&apos;t exist.</h1>
      <p>The link may be broken or the camera session has ended. Return to Sacé to start or scan a live safe camera.</p>
      <a href="/" class="cta">Back to Sacé</a>
    </main>
  </body>
</html>`;

function getRouteSeoMeta(pathname) {
  if (pathname === '/scan') {
    return {
      title: 'Scan QR Code — Sacé Safe Café Camera',
      description:
        'Scan the cyan QR code on your laptop with your phone to watch your café desk live via private peer-to-peer WebRTC—free, zero app install.',
      canonical: 'https://sace.site/scan',
      isPrivate: false,
    };
  }

  const isPrivate =
    pathname.startsWith('/watch/') ||
    pathname.startsWith('/camera') ||
    pathname === '/permission' ||
    pathname === '/blank-screen';

  if (isPrivate) {
    return {
      title: 'Live Camera Session — Sacé Safe Café Camera',
      description: 'Private peer-to-peer live café camera session powered by Sacé.',
      canonical: 'https://sace.site/',
      isPrivate: true,
    };
  }

  return {
    title: 'Sacé — Safe Café Camera | Watch Your Laptop on Phone',
    description:
      'Turn your laptop webcam into a private peer-to-peer café camera. Scan the QR code with your phone to watch your desk safely—free, zero app install.',
    canonical: 'https://sace.site/',
    isPrivate: false,
  };
}

function applyEdgeSeoRewriter(response, meta, pathname) {
  const rewriter = new HTMLRewriter()
    .on('title', {
      element(el) {
        el.setInnerContent(meta.title);
      },
    })
    .on('meta[name="description"]', {
      element(el) {
        el.setAttribute('content', meta.description);
      },
    })
    .on('link[rel="canonical"]', {
      element(el) {
        el.setAttribute('href', meta.canonical);
      },
    })
    .on('meta[property="og:url"]', {
      element(el) {
        el.setAttribute('content', meta.canonical);
      },
    })
    .on('meta[property="og:title"]', {
      element(el) {
        el.setAttribute('content', meta.title);
      },
    })
    .on('meta[property="og:description"]', {
      element(el) {
        el.setAttribute('content', meta.description);
      },
    })
    .on('meta[name="twitter:title"]', {
      element(el) {
        el.setAttribute('content', meta.title);
      },
    })
    .on('meta[name="twitter:description"]', {
      element(el) {
        el.setAttribute('content', meta.description);
      },
    });

  // Google Structured Data Policy: only emit FAQPage/HowTo JSON-LD on '/' where they are visibly rendered
  if (pathname !== '/') {
    rewriter.on('script[type="application/ld+json"]', {
      element(el) {
        el.remove();
      },
    });
  }

  return rewriter.transform(response);
}

function sanitizeRoomId(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 32);
}

function isValidSdp(sdp, expectedType) {
  return (
    sdp &&
    typeof sdp === 'object' &&
    sdp.type === expectedType &&
    typeof sdp.sdp === 'string' &&
    sdp.sdp.length > 0 &&
    sdp.sdp.length <= 24_000
  );
}

function isValidIceCandidate(candidate) {
  return (
    candidate &&
    typeof candidate === 'object' &&
    typeof candidate.candidate === 'string' &&
    candidate.candidate.length <= 2048
  );
}

function safeSend(ws, payload) {
  try {
    ws.send(JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

function isAllowedOrigin(request, url) {
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  if (origin === url.origin) return true;
  try {
    const o = new URL(origin);
    if (o.hostname === 'localhost' || o.hostname === '127.0.0.1') return true;
    if (o.hostname === 'sace.site' || o.hostname.endsWith('.sace.site')) return true;
    if (o.hostname === 'sace.cloud' || o.hostname.endsWith('.sace.cloud')) return true;
    if (o.hostname.endsWith('.workers.dev')) return true;
  } catch {
    return false;
  }
  return false;
}

function withSecurityHeaders(response, extraHeaders = {}) {
  const headers = new Headers(response.headers);
  for (const [key, val] of Object.entries(SECURITY_HEADERS)) {
    headers.set(key, val);
  }
  for (const [key, val] of Object.entries(extraHeaders)) {
    headers.set(key, val);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Enforce canonical HTTPS + apex domain https://sace.site in production (301 Permanent Redirect)
    // Skip redirect in local `wrangler dev` (where Host or CF-Connecting-IP is loopback/empty)
    const cfIp = request.headers.get('CF-Connecting-IP') || '';
    const hostHeader = (request.headers.get('Host') || '').toLowerCase();
    const isLocalDev =
      hostHeader.startsWith('127.0.0.1') ||
      hostHeader.startsWith('localhost') ||
      hostHeader.startsWith('[::1]') ||
      cfIp === '127.0.0.1' ||
      cfIp === '::1' ||
      cfIp === '';
    const isProdHost = url.hostname === 'sace.site' || url.hostname === 'www.sace.site';
    const forwardedProto = request.headers.get('X-Forwarded-Proto') || url.protocol.replace(':', '');
    if (!isLocalDev && isProdHost && (forwardedProto === 'http' || url.hostname === 'www.sace.site')) {
      const target = new URL(url.pathname + url.search, 'https://sace.site');
      return Response.redirect(target.toString(), 301);
    }

    // Normalize trailing slashes on known SPA routes (e.g., /scan/ -> /scan)
    if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
      const cleanPath = url.pathname.replace(/\/+$/, '') || '/';
      if (isKnownAppRoute(cleanPath)) {
        const target = new URL(cleanPath + url.search, url.origin);
        return Response.redirect(target.toString(), 301);
      }
    }

    if (url.pathname === '/api/health') {
      return withSecurityHeaders(
        Response.json({
          ok: true,
          app: 'Sacé — Safe Café Camera',
          runtime: 'cloudflare-workers',
          domain: url.origin,
        }),
        { 'Cache-Control': 'no-store' }
      );
    }

    if (url.pathname === '/api/network-info') {
      return withSecurityHeaders(
        Response.json({
          protocol: 'https',
          port: 443,
          primaryIp: url.hostname,
          interfaces: [],
          publicUrl: url.origin,
          tunnelState: 'off',
          mode: 'cloudflare',
        }),
        { 'Cache-Control': 'no-store' }
      );
    }

    if (url.pathname === '/ws') {
      const upgradeHeader = request.headers.get('Upgrade');
      if (!upgradeHeader || upgradeHeader.toLowerCase() !== 'websocket') {
        return new Response('Expected Upgrade: websocket', {
          status: 426,
          headers: SECURITY_HEADERS,
        });
      }

      if (!isAllowedOrigin(request, url)) {
        return new Response('Forbidden origin', {
          status: 403,
          headers: SECURITY_HEADERS,
        });
      }

      const roomId = sanitizeRoomId(url.searchParams.get('room') || '');
      if (!roomId || roomId.length < 3) {
        return new Response('Missing or invalid room query parameter', {
          status: 400,
          headers: SECURITY_HEADERS,
        });
      }

      const id = env.SIGNALING_ROOM.idFromName(roomId);
      const stub = env.SIGNALING_ROOM.get(id);
      return stub.fetch(request);
    }

    const assetResponse = await env.ASSETS.fetch(request);
    const contentType = assetResponse.headers.get('content-type') || '';
    const isHtml = contentType.includes('text/html');
    const isHashedAsset = url.pathname.startsWith('/assets/');

    if (isHtml) {
      // Eliminate Soft 404: return real HTTP 404 + noindex for unrecognized paths
      if (!isKnownAppRoute(url.pathname)) {
        return new Response(request.method === 'HEAD' ? null : NOT_FOUND_HTML, {
          status: 404,
          headers: {
            ...SECURITY_HEADERS,
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Robots-Tag': 'noindex, nofollow',
          },
        });
      }

      const meta = getRouteSeoMeta(url.pathname);
      const rewritten = applyEdgeSeoRewriter(assetResponse, meta, url.pathname);
      const extraHeaders = {
        'Cache-Control': meta.isPrivate ? 'no-store' : 'public, max-age=0, must-revalidate',
        ...(meta.isPrivate ? { 'X-Robots-Tag': 'noindex, nofollow' } : {}),
      };
      return withSecurityHeaders(rewritten, extraHeaders);
    }

    return withSecurityHeaders(
      assetResponse,
      isHashedAsset ? { 'Cache-Control': 'public, max-age=31536000, immutable' } : {}
    );
  },
};

export class SignalingRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);

    // Handle 15s keepalive pings at the Cloudflare edge with ZERO DO wakeup & ZERO request quota cost
    this.ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair('{"type":"ping"}', '{"type":"pong"}')
    );
  }

  async fetch(request) {
    if (this.ctx.getWebSockets().length >= MAX_SOCKETS_PER_ROOM) {
      return new Response('Room capacity reached', {
        status: 429,
        headers: SECURITY_HEADERS,
      });
    }

    const url = new URL(request.url);
    const roomId = sanitizeRoomId(url.searchParams.get('room') || '');

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    const clientId = crypto.randomUUID();
    server.serializeAttachment({
      clientId,
      role: null,
      roomId,
      status: { videoEnabled: true, audioEnabled: true },
      rlWindowStart: Date.now(),
      rlCount: 0,
    });

    this.ctx.acceptWebSocket(server);

    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }

  _getAttachment(ws) {
    return (
      ws.deserializeAttachment() || {
        clientId: '',
        role: null,
        roomId: '',
        status: {},
        rlWindowStart: 0,
        rlCount: 0,
      }
    );
  }

  _setAttachment(ws, next) {
    ws.serializeAttachment(next);
  }

  _getBroadcaster(excludeWs = null) {
    for (const sock of this.ctx.getWebSockets()) {
      if (sock === excludeWs) continue;
      const att = this._getAttachment(sock);
      if (att.role === 'broadcaster') {
        return { ws: sock, att };
      }
    }
    return null;
  }

  _getViewers(excludeWs = null) {
    const list = [];
    for (const sock of this.ctx.getWebSockets()) {
      if (sock === excludeWs) continue;
      const att = this._getAttachment(sock);
      if (att.role === 'viewer') {
        list.push({ ws: sock, att });
      }
    }
    return list;
  }

  _findViewer(viewerId) {
    if (typeof viewerId !== 'string' || viewerId.length > 64) return null;
    for (const sock of this.ctx.getWebSockets()) {
      const att = this._getAttachment(sock);
      if (att.role === 'viewer' && att.clientId === viewerId) {
        return { ws: sock, att };
      }
    }
    return null;
  }

  async webSocketMessage(ws, rawMessage) {
    const text =
      typeof rawMessage === 'string'
        ? rawMessage
        : new TextDecoder().decode(rawMessage);

    if (text.length > MAX_MESSAGE_BYTES) {
      safeSend(ws, { type: 'error', code: 'PAYLOAD_TOO_LARGE', message: 'Signaling message too large' });
      ws.close(1009, 'Message too big');
      return;
    }

    const now = Date.now();
    let att = this._getAttachment(ws);
    if (!att.rlWindowStart || now - att.rlWindowStart > RATE_LIMIT_WINDOW_MS) {
      att = { ...att, rlWindowStart: now, rlCount: 1 };
    } else {
      att = { ...att, rlCount: (att.rlCount || 0) + 1 };
    }

    if (att.rlCount > RATE_LIMIT_MAX_MESSAGES) {
      safeSend(ws, { type: 'error', code: 'RATE_LIMITED', message: 'Too many signaling messages' });
      ws.close(1008, 'Rate limit exceeded');
      return;
    }
    this._setAttachment(ws, att);

    let msg;
    try {
      msg = JSON.parse(text);
    } catch {
      safeSend(ws, { type: 'error', code: 'INVALID_JSON', message: 'Invalid JSON payload' });
      return;
    }

    if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') {
      safeSend(ws, { type: 'error', code: 'INVALID_PAYLOAD', message: 'Malformed signaling message' });
      return;
    }

    const roomId = sanitizeRoomId(msg.roomId || att.roomId);

    switch (msg.type) {
      case 'ping': {
        safeSend(ws, { type: 'pong', ts: Date.now() });
        break;
      }

      case 'register-broadcaster': {
        if (!roomId) {
          safeSend(ws, { type: 'error', code: 'INVALID_ROOM', message: 'Invalid room ID' });
          return;
        }

        const existingBroadcaster = this._getBroadcaster(ws);
        if (existingBroadcaster) {
          safeSend(ws, {
            type: 'error',
            code: 'ROOM_TAKEN',
            message: 'Room ID is already active on another device',
          });
          return;
        }

        const nextAtt = {
          ...att,
          role: 'broadcaster',
          roomId,
          status: {
            videoEnabled: msg.videoEnabled !== false,
            audioEnabled: msg.audioEnabled !== false,
          },
        };
        this._setAttachment(ws, nextAtt);

        const viewers = this._getViewers(ws);

        safeSend(ws, {
          type: 'broadcaster-registered',
          roomId,
          broadcasterId: nextAtt.clientId,
          viewerCount: viewers.length,
        });

        for (const viewer of viewers) {
          safeSend(viewer.ws, {
            type: 'joined-room',
            roomId,
            viewerId: viewer.att.clientId,
            broadcasterOnline: true,
            broadcasterStatus: nextAtt.status,
          });
          safeSend(ws, {
            type: 'viewer-joined',
            roomId,
            viewerId: viewer.att.clientId,
            viewerCount: viewers.length,
          });
        }
        break;
      }

      case 'broadcaster-status': {
        if (att.role !== 'broadcaster') return;
        const nextStatus = {
          videoEnabled: msg.videoEnabled !== false,
          audioEnabled: msg.audioEnabled !== false,
        };
        this._setAttachment(ws, { ...att, status: nextStatus });

        for (const viewer of this._getViewers(ws)) {
          safeSend(viewer.ws, {
            type: 'broadcaster-status',
            roomId: att.roomId,
            status: nextStatus,
          });
        }
        break;
      }

      case 'close-room': {
        if (att.role !== 'broadcaster') return;
        this._setAttachment(ws, { ...att, role: null });

        for (const viewer of this._getViewers(ws)) {
          safeSend(viewer.ws, {
            type: 'broadcaster-left',
            roomId: att.roomId,
            reason: 'room-closed',
          });
        }
        break;
      }

      case 'join-room': {
        if (!roomId) {
          safeSend(ws, { type: 'error', code: 'INVALID_ROOM', message: 'Invalid room code' });
          return;
        }

        const nextAtt = { ...att, role: 'viewer', roomId };
        this._setAttachment(ws, nextAtt);

        const broadcaster = this._getBroadcaster(ws);
        if (!broadcaster) {
          safeSend(ws, {
            type: 'room-waiting',
            roomId,
            viewerId: nextAtt.clientId,
            message: 'Waiting for camera device to go live...',
          });
          return;
        }

        const viewerCount = this._getViewers().length;

        safeSend(ws, {
          type: 'joined-room',
          roomId,
          viewerId: nextAtt.clientId,
          broadcasterOnline: true,
          broadcasterStatus: broadcaster.att.status || { videoEnabled: true, audioEnabled: true },
        });

        safeSend(broadcaster.ws, {
          type: 'viewer-joined',
          roomId,
          viewerId: nextAtt.clientId,
          viewerCount,
        });
        break;
      }

      case 'request-offer': {
        if (att.role !== 'viewer') return;
        const broadcaster = this._getBroadcaster(ws);
        if (!broadcaster) {
          safeSend(ws, {
            type: 'room-waiting',
            roomId: att.roomId,
            viewerId: att.clientId,
            message: 'Waiting for camera device to go live...',
          });
          return;
        }
        safeSend(broadcaster.ws, {
          type: 'viewer-joined',
          roomId: att.roomId,
          viewerId: att.clientId,
          viewerCount: this._getViewers().length,
        });
        break;
      }

      case 'leave-room': {
        if (att.role !== 'viewer') return;
        this._setAttachment(ws, { ...att, role: null });
        const broadcaster = this._getBroadcaster(ws);
        if (broadcaster) {
          safeSend(broadcaster.ws, {
            type: 'viewer-left',
            roomId: att.roomId,
            viewerId: att.clientId,
            viewerCount: this._getViewers(ws).length,
          });
        }
        break;
      }

      case 'offer': {
        if (att.role !== 'broadcaster' || !isValidSdp(msg.sdp, 'offer')) return;
        const viewer = this._findViewer(msg.viewerId);
        if (viewer) {
          safeSend(viewer.ws, {
            type: 'offer',
            roomId: att.roomId,
            viewerId: msg.viewerId,
            sdp: { type: 'offer', sdp: msg.sdp.sdp },
          });
        }
        break;
      }

      case 'answer': {
        if (att.role !== 'viewer' || !isValidSdp(msg.sdp, 'answer')) return;
        const broadcaster = this._getBroadcaster(ws);
        if (broadcaster) {
          safeSend(broadcaster.ws, {
            type: 'answer',
            roomId: att.roomId,
            viewerId: att.clientId,
            sdp: { type: 'answer', sdp: msg.sdp.sdp },
          });
        }
        break;
      }

      case 'ice-candidate': {
        if (!isValidIceCandidate(msg.candidate)) return;
        const cleanCandidate = {
          candidate: msg.candidate.candidate,
          sdpMid: typeof msg.candidate.sdpMid === 'string' ? msg.candidate.sdpMid : null,
          sdpMLineIndex:
            typeof msg.candidate.sdpMLineIndex === 'number' ? msg.candidate.sdpMLineIndex : null,
        };

        if (att.role === 'broadcaster') {
          const viewer = this._findViewer(msg.viewerId);
          if (viewer) {
            safeSend(viewer.ws, {
              type: 'ice-candidate',
              from: 'broadcaster',
              roomId: att.roomId,
              candidate: cleanCandidate,
            });
          }
        } else if (att.role === 'viewer') {
          const broadcaster = this._getBroadcaster(ws);
          if (broadcaster) {
            safeSend(broadcaster.ws, {
              type: 'ice-candidate',
              from: 'viewer',
              roomId: att.roomId,
              viewerId: att.clientId,
              candidate: cleanCandidate,
            });
          }
        }
        break;
      }

      default:
        break;
    }
  }

  _handleDisconnect(ws) {
    const att = this._getAttachment(ws);
    if (att.role === 'broadcaster') {
      for (const viewer of this._getViewers(ws)) {
        safeSend(viewer.ws, {
          type: 'broadcaster-left',
          roomId: att.roomId,
          reason: 'broadcaster-disconnected',
        });
      }
    } else if (att.role === 'viewer') {
      const broadcaster = this._getBroadcaster(ws);
      if (broadcaster) {
        safeSend(broadcaster.ws, {
          type: 'viewer-left',
          roomId: att.roomId,
          viewerId: att.clientId,
          viewerCount: this._getViewers(ws).length,
        });
      }
    }
  }

  async webSocketClose(ws) {
    this._handleDisconnect(ws);
  }

  async webSocketError(ws) {
    this._handleDisconnect(ws);
  }
}
