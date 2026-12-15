import fs from 'fs';
import path from 'path';
import http from 'http';
import https from 'https';
import { fileURLToPath } from 'url';
import express from 'express';
import { ensureLocalHttpsCerts } from './certs.js';
import { getLanNetworkInfo } from './network.js';
import { attachSignalingServer } from './signaling.js';
import { startCloudflareTunnel } from './tunnel.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');

const isDevFlag = process.argv.includes('--dev');
const isTunnelEnabled = process.argv.includes('--tunnel') || process.env.ENABLE_TUNNEL === '1';
const PORT = Number(process.env.PORT || (isDevFlag ? 3001 : 3000));
const PUBLIC_PORT = Number(process.env.PUBLIC_PORT || (isDevFlag ? 3000 : PORT));
const TUNNEL_LOOPBACK_PORT = Number(process.env.TUNNEL_LOOPBACK_PORT || 3080);

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);
app.use(express.json());

let signalingController = null;
let activeTunnelUrl = process.env.PUBLIC_URL ? process.env.PUBLIC_URL.replace(/\/+$/, '') : '';
let tunnelState = isTunnelEnabled ? (activeTunnelUrl ? 'ready' : 'starting') : 'off';

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    app: 'Sacé — Safe Café Camera',
    mode: isDevFlag ? 'dev-signaling' : 'production',
    tunnelState,
    publicUrl: activeTunnelUrl || null,
    stats: signalingController ? signalingController.getStats() : { activeRooms: 0, totalViewers: 0 },
  });
});

app.get('/api/network-info', (req, res) => {
  const network = getLanNetworkInfo();
  const forwardedHost = req.headers['x-forwarded-host'] || req.headers.host || '';
  const hostPortMatch = String(forwardedHost).match(/:(\d+)$/);
  const detectedPort = hostPortMatch ? Number(hostPortMatch[1]) : PUBLIC_PORT;

  res.json({
    protocol: 'https',
    port: detectedPort,
    primaryIp: network.primaryIp,
    interfaces: network.interfaces,
    publicUrl: activeTunnelUrl || null,
    tunnelState,
    stats: signalingController ? signalingController.getStats() : { activeRooms: 0, totalViewers: 0 },
  });
});

if (!isDevFlag) {
  if (fs.existsSync(DIST_DIR)) {
    app.use(
      express.static(DIST_DIR, {
        index: false,
        maxAge: '1h',
      })
    );
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/ws')) {
        return res.status(404).json({ error: 'Not found' });
      }
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      return res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  } else {
    app.get('*', (_req, res) => {
      res
        .status(503)
        .send(
          '<h1>Sacé belum di-build</h1><p>Jalankan <code>npm run build</code> lalu <code>npm start</code>.</p>'
        );
    });
  }
}

const certs = ensureLocalHttpsCerts();
const httpsServer = https.createServer({ key: certs.key, cert: certs.cert }, app);

const serversToAttach = [httpsServer];
let loopbackHttpServer = null;

if (isTunnelEnabled && !isDevFlag) {
  loopbackHttpServer = http.createServer(app);
  serversToAttach.push(loopbackHttpServer);
}

signalingController = attachSignalingServer(serversToAttach);

httpsServer.listen(PORT, '0.0.0.0', () => {
  const network = getLanNetworkInfo();
  const displayPort = isDevFlag ? PUBLIC_PORT : PORT;
  console.log('');
  console.log('======================================================');
  console.log('  Sacé — Safe Café Camera (Local LAN HTTPS Server)');
  console.log('======================================================');
  if (isDevFlag) {
    console.log(`  Signaling Backend : https://localhost:${PORT} (proxied via Vite :${PUBLIC_PORT})`);
  }
  console.log(`  Akses Lokal       : https://localhost:${displayPort}`);
  console.log(`  Akses LAN (HP)    : https://${network.primaryIp}:${displayPort}`);
  if (network.interfaces.length > 1) {
    console.log('  Interface LAN lain:');
    for (const iface of network.interfaces) {
      if (iface.address !== network.primaryIp) {
        console.log(
          `    - ${iface.name}: https://${iface.address}:${displayPort}${iface.isVirtual ? ' (virtual)' : ''}`
        );
      }
    }
  }
  if (isTunnelEnabled) {
    console.log('  HTTPS Tunnel      : Memulai Cloudflare Quick Tunnel...');
  }
  console.log('======================================================');
  console.log('');
});

if (loopbackHttpServer) {
  loopbackHttpServer.listen(TUNNEL_LOOPBACK_PORT, '127.0.0.1', () => {
    startCloudflareTunnel({
      localPort: TUNNEL_LOOPBACK_PORT,
      onUrlReady: (url) => {
        activeTunnelUrl = url;
        tunnelState = 'ready';
        console.log('======================================================');
        console.log('  CLOUDFLARE HTTPS TUNNEL AKTIF (Tanpa Firewall/SSL Warning)');
        console.log(`  URL Publik (HP & Laptop): ${url}`);
        console.log('  QR Code otomatis menggunakan URL Tunnel ini!');
        console.log('======================================================');
        console.log('');
      },
      onError: (err) => {
        tunnelState = 'error';
        console.error('Gagal menjalankan Cloudflare Tunnel:', err.message);
      },
    });
  });
}
