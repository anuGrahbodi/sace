const ROOM_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function generateRoomId(length = 8) {
  let code = '';
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i += 1) {
      code += ROOM_ALPHABET[bytes[i] % ROOM_ALPHABET.length];
    }
  } else {
    for (let i = 0; i < length; i += 1) {
      code += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
    }
  }
  if (length === 8) {
    return `CAFE-${code.slice(0, 4)}-${code.slice(4)}`;
  }
  return `CAFE-${code}`;
}

export function normalizeRoomId(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 32);
}

export function buildWatchUrl({ ip, port, protocol = 'https', roomId }) {
  const cleanRoom = normalizeRoomId(roomId);
  const host = ip || window.location.hostname;
  const resolvedPort = port !== undefined && port !== null ? String(port) : window.location.port;
  const omitPort =
    !resolvedPort ||
    (protocol === 'https' && resolvedPort === '443') ||
    (protocol === 'http' && resolvedPort === '80');

  return `${protocol}://${host}${omitPort ? '' : `:${resolvedPort}`}/watch/${cleanRoom}`;
}

export function parseRoomInput(input) {
  if (!input || typeof input !== 'string') {
    return { roomId: '', scannedUrl: null };
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return { roomId: '', scannedUrl: null };
  }

  try {
    const url = new URL(trimmed);
    const match = url.pathname.match(/\/watch\/([^/?#]+)/i);
    if (match && match[1]) {
      return {
        roomId: normalizeRoomId(decodeURIComponent(match[1])),
        scannedUrl: url.href,
        scannedOrigin: url.origin,
      };
    }
    const queryRoom = url.searchParams.get('room');
    if (queryRoom) {
      return {
        roomId: normalizeRoomId(queryRoom),
        scannedUrl: url.href,
        scannedOrigin: url.origin,
      };
    }
  } catch {
    // Not a full URL
  }

  const pathMatch = trimmed.match(/\/watch\/([^/?#]+)/i);
  if (pathMatch && pathMatch[1]) {
    return {
      roomId: normalizeRoomId(decodeURIComponent(pathMatch[1])),
      scannedUrl: null,
    };
  }

  const normalized = normalizeRoomId(trimmed);
  if (normalized.length >= 3) {
    return {
      roomId: normalized,
      scannedUrl: null,
    };
  }

  return { roomId: '', scannedUrl: null };
}
