import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_BIN_WIN = path.resolve(__dirname, '..', '.bin', 'cloudflared.exe');
const LOCAL_BIN_UNIX = path.resolve(__dirname, '..', '.bin', 'cloudflared');

function resolveCloudflaredBin() {
  if (process.platform === 'win32' && fs.existsSync(LOCAL_BIN_WIN)) {
    return LOCAL_BIN_WIN;
  }
  if (fs.existsSync(LOCAL_BIN_UNIX)) {
    return LOCAL_BIN_UNIX;
  }
  return 'cloudflared';
}

export function startCloudflareTunnel({ localPort, onUrlReady, onError }) {
  const bin = resolveCloudflaredBin();
  const child = spawn(
    bin,
    ['tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${localPort}`],
    {
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    }
  );

  let urlFound = false;
  const urlRegex = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/i;

  function inspectChunk(chunk) {
    const text = chunk.toString();
    if (!urlFound) {
      const match = text.match(urlRegex);
      if (match && match[0]) {
        urlFound = true;
        if (typeof onUrlReady === 'function') {
          onUrlReady(match[0]);
        }
      }
    }
  }

  child.stdout.on('data', inspectChunk);
  child.stderr.on('data', inspectChunk);

  child.on('error', (err) => {
    if (typeof onError === 'function') {
      onError(err);
    }
  });

  function stop() {
    try {
      child.kill();
    } catch {
      // ignore
    }
  }

  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  process.once('exit', stop);

  return {
    child,
    stop,
  };
}
