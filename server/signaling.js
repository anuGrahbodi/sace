import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';

function sanitizeRoomId(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 32);
}

function safeSend(ws, payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
    return true;
  }
  return false;
}

export function attachSignalingServer(httpServers) {
  const serverList = Array.isArray(httpServers) ? httpServers : [httpServers];
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 32 * 1024, // 32 KB signaling message safety cap
  });

  for (const srv of serverList) {
    if (!srv) continue;
    srv.on('upgrade', (request, socket, head) => {
      let pathname = '';
      try {
        pathname = new URL(request.url, 'http://localhost').pathname;
      } catch {
        socket.destroy();
        return;
      }

      if (pathname === '/ws') {
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit('connection', ws, request);
        });
      } else {
        socket.destroy();
      }
    });
  }

  const rooms = new Map();
  const waitingViewers = new Map();

  function addWaitingViewer(roomId, viewerId, ws) {
    if (!waitingViewers.has(roomId)) {
      waitingViewers.set(roomId, new Map());
    }
    waitingViewers.get(roomId).set(viewerId, ws);
  }

  function removeWaitingViewer(roomId, viewerId) {
    const waiting = waitingViewers.get(roomId);
    if (!waiting) return;
    waiting.delete(viewerId);
    if (waiting.size === 0) {
      waitingViewers.delete(roomId);
    }
  }

  function cleanupBroadcasterRoom(ws, reason = 'broadcaster-disconnected') {
    const roomId = ws.roomId;
    if (!roomId) return;
    const room = rooms.get(roomId);
    if (!room || room.broadcaster !== ws) return;

    for (const [viewerId, viewerWs] of room.viewers.entries()) {
      safeSend(viewerWs, {
        type: 'broadcaster-left',
        roomId,
        reason,
      });
      if (reason !== 'room-closed' && viewerWs.readyState === WebSocket.OPEN) {
        addWaitingViewer(roomId, viewerId, viewerWs);
      }
    }

    rooms.delete(roomId);
    ws.roomId = null;
    ws.role = null;
  }

  function cleanupViewer(ws) {
    const roomId = ws.roomId;
    if (!roomId) return;

    removeWaitingViewer(roomId, ws.clientId);

    const room = rooms.get(roomId);
    if (room && room.viewers.has(ws.clientId)) {
      room.viewers.delete(ws.clientId);
      safeSend(room.broadcaster, {
        type: 'viewer-left',
        roomId,
        viewerId: ws.clientId,
        viewerCount: room.viewers.size,
      });
    }

    ws.roomId = null;
    ws.role = null;
  }

  function attachWaitingViewersToRoom(room) {
    const waiting = waitingViewers.get(room.roomId);
    if (!waiting || waiting.size === 0) return;

    for (const [viewerId, viewerWs] of waiting.entries()) {
      if (viewerWs.readyState !== WebSocket.OPEN) continue;
      room.viewers.set(viewerId, viewerWs);
      viewerWs.roomId = room.roomId;
      viewerWs.role = 'viewer';

      safeSend(viewerWs, {
        type: 'joined-room',
        roomId: room.roomId,
        viewerId,
        broadcasterOnline: true,
        broadcasterStatus: room.status,
      });

      safeSend(room.broadcaster, {
        type: 'viewer-joined',
        roomId: room.roomId,
        viewerId,
        viewerCount: room.viewers.size,
      });
    }

    waitingViewers.delete(room.roomId);
  }

  wss.on('connection', (ws) => {
    ws.clientId = crypto.randomUUID();
    ws.role = null;
    ws.roomId = null;
    ws.isAlive = true;

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', (rawData) => {
      let msg;
      try {
        msg = JSON.parse(rawData.toString());
      } catch {
        safeSend(ws, { type: 'error', code: 'INVALID_JSON', message: 'Invalid signaling payload' });
        return;
      }

      switch (msg.type) {
        case 'ping': {
          safeSend(ws, { type: 'pong', ts: Date.now() });
          break;
        }

        case 'register-broadcaster': {
          const roomId = sanitizeRoomId(msg.roomId);
          if (!roomId) {
            safeSend(ws, { type: 'error', code: 'INVALID_ROOM', message: 'Room ID tidak valid' });
            return;
          }

          if (ws.role === 'broadcaster' && ws.roomId && ws.roomId !== roomId) {
            cleanupBroadcasterRoom(ws, 'room-closed');
          } else if (ws.role === 'viewer') {
            cleanupViewer(ws);
          }

          const existing = rooms.get(roomId);
          if (existing && existing.broadcaster !== ws && existing.broadcaster.readyState === WebSocket.OPEN) {
            safeSend(ws, {
              type: 'error',
              code: 'ROOM_TAKEN',
              message: 'Room ID sedang dipakai perangkat lain',
            });
            return;
          }

          const room = {
            roomId,
            broadcaster: ws,
            broadcasterId: ws.clientId,
            createdAt: Date.now(),
            viewers: existing && existing.broadcaster === ws ? existing.viewers : new Map(),
            status: {
              videoEnabled: msg.videoEnabled !== false,
              audioEnabled: msg.audioEnabled !== false,
            },
          };

          rooms.set(roomId, room);
          ws.role = 'broadcaster';
          ws.roomId = roomId;

          safeSend(ws, {
            type: 'broadcaster-registered',
            roomId,
            broadcasterId: ws.clientId,
            viewerCount: room.viewers.size,
          });

          attachWaitingViewersToRoom(room);
          break;
        }

        case 'broadcaster-status': {
          if (ws.role !== 'broadcaster' || !ws.roomId) return;
          const room = rooms.get(ws.roomId);
          if (!room) return;
          room.status = {
            videoEnabled: msg.videoEnabled !== false,
            audioEnabled: msg.audioEnabled !== false,
          };
          for (const viewerWs of room.viewers.values()) {
            safeSend(viewerWs, {
              type: 'broadcaster-status',
              roomId: room.roomId,
              status: room.status,
            });
          }
          break;
        }

        case 'close-room': {
          if (ws.role === 'broadcaster') {
            cleanupBroadcasterRoom(ws, 'room-closed');
          }
          break;
        }

        case 'join-room': {
          const roomId = sanitizeRoomId(msg.roomId);
          if (!roomId) {
            safeSend(ws, { type: 'error', code: 'INVALID_ROOM', message: 'Kode room tidak valid' });
            return;
          }

          if (ws.role === 'viewer' && ws.roomId && ws.roomId !== roomId) {
            cleanupViewer(ws);
          } else if (ws.role === 'broadcaster') {
            cleanupBroadcasterRoom(ws, 'room-closed');
          }

          ws.role = 'viewer';
          ws.roomId = roomId;

          const room = rooms.get(roomId);
          if (!room || room.broadcaster.readyState !== WebSocket.OPEN) {
            addWaitingViewer(roomId, ws.clientId, ws);
            safeSend(ws, {
              type: 'room-waiting',
              roomId,
              viewerId: ws.clientId,
              message: 'Waiting for camera device to go live...',
            });
            return;
          }

          removeWaitingViewer(roomId, ws.clientId);
          room.viewers.set(ws.clientId, ws);

          safeSend(ws, {
            type: 'joined-room',
            roomId,
            viewerId: ws.clientId,
            broadcasterOnline: true,
            broadcasterStatus: room.status,
          });

          safeSend(room.broadcaster, {
            type: 'viewer-joined',
            roomId,
            viewerId: ws.clientId,
            viewerCount: room.viewers.size,
          });
          break;
        }

        case 'request-offer': {
          if (ws.role !== 'viewer' || !ws.roomId) return;
          const room = rooms.get(ws.roomId);
          if (!room || room.broadcaster.readyState !== WebSocket.OPEN) {
            addWaitingViewer(ws.roomId, ws.clientId, ws);
            safeSend(ws, {
              type: 'room-waiting',
              roomId: ws.roomId,
              viewerId: ws.clientId,
              message: 'Waiting for camera device to go live...',
            });
            return;
          }
          room.viewers.set(ws.clientId, ws);
          safeSend(room.broadcaster, {
            type: 'viewer-joined',
            roomId: ws.roomId,
            viewerId: ws.clientId,
            viewerCount: room.viewers.size,
          });
          break;
        }

        case 'leave-room': {
          if (ws.role === 'viewer') {
            cleanupViewer(ws);
          }
          break;
        }

        case 'offer': {
          if (ws.role !== 'broadcaster' || !ws.roomId) return;
          const room = rooms.get(ws.roomId);
          if (!room) return;
          const viewerWs = room.viewers.get(msg.viewerId);
          if (viewerWs) {
            safeSend(viewerWs, {
              type: 'offer',
              roomId: ws.roomId,
              viewerId: msg.viewerId,
              sdp: msg.sdp,
            });
          }
          break;
        }

        case 'answer': {
          if (ws.role !== 'viewer' || !ws.roomId) return;
          const room = rooms.get(ws.roomId);
          if (!room) return;
          safeSend(room.broadcaster, {
            type: 'answer',
            roomId: ws.roomId,
            viewerId: ws.clientId,
            sdp: msg.sdp,
          });
          break;
        }

        case 'ice-candidate': {
          if (!ws.roomId) return;
          const room = rooms.get(ws.roomId);
          if (!room) return;

          if (ws.role === 'broadcaster' && msg.viewerId) {
            const viewerWs = room.viewers.get(msg.viewerId);
            if (viewerWs) {
              safeSend(viewerWs, {
                type: 'ice-candidate',
                from: 'broadcaster',
                roomId: ws.roomId,
                candidate: msg.candidate,
              });
            }
          } else if (ws.role === 'viewer') {
            safeSend(room.broadcaster, {
              type: 'ice-candidate',
              from: 'viewer',
              roomId: ws.roomId,
              viewerId: ws.clientId,
              candidate: msg.candidate,
            });
          }
          break;
        }

        default:
          break;
      }
    });

    ws.on('close', () => {
      if (ws.role === 'broadcaster') {
        cleanupBroadcasterRoom(ws, 'broadcaster-disconnected');
      } else if (ws.role === 'viewer') {
        cleanupViewer(ws);
      }
    });

    ws.on('error', () => {
      // Close event handles cleanup
    });
  });

  const heartbeatInterval = setInterval(() => {
    for (const ws of wss.clients) {
      if (ws.isAlive === false) {
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      ws.ping();
    }
  }, 20000);

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  return {
    wss,
    getStats: () => ({
      activeRooms: rooms.size,
      totalViewers: Array.from(rooms.values()).reduce((sum, r) => sum + r.viewers.size, 0),
    }),
  };
}
