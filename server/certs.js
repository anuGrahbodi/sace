import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import selfsigned from 'selfsigned';
import { getLanNetworkInfo } from './network.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CERT_DIR = path.resolve(__dirname, '..', '.certs');
const KEY_PATH = path.join(CERT_DIR, 'sace-key.pem');
const CERT_PATH = path.join(CERT_DIR, 'sace-cert.pem');
const META_PATH = path.join(CERT_DIR, 'meta.json');

export function ensureLocalHttpsCerts() {
  const { interfaces, primaryIp } = getLanNetworkInfo();
  const lanIps = Array.from(
    new Set(['127.0.0.1', primaryIp, ...interfaces.map((i) => i.address)].filter(Boolean))
  ).sort();

  if (fs.existsSync(KEY_PATH) && fs.existsSync(CERT_PATH) && fs.existsSync(META_PATH)) {
    try {
      const meta = JSON.parse(fs.readFileSync(META_PATH, 'utf8'));
      const sameIps =
        Array.isArray(meta.ips) &&
        meta.ips.length === lanIps.length &&
        meta.ips.every((ip, idx) => ip === lanIps[idx]);
      const notExpired = meta.expiresAt && Date.now() < meta.expiresAt - 7 * 24 * 60 * 60 * 1000;

      if (sameIps && notExpired) {
        return {
          key: fs.readFileSync(KEY_PATH, 'utf8'),
          cert: fs.readFileSync(CERT_PATH, 'utf8'),
          regenerated: false,
          ips: lanIps,
        };
      }
    } catch {
      // Regenerate below if metadata cannot be read
    }
  }

  fs.mkdirSync(CERT_DIR, { recursive: true });

  const altNames = [
    { type: 2, value: 'localhost' },
    ...lanIps.map((ip) => ({ type: 7, ip })),
  ];

  const attrs = [
    { name: 'commonName', value: primaryIp || 'localhost' },
    { name: 'organizationName', value: 'Sace Safe Cafe Camera (Local LAN)' },
  ];

  const days = 365;
  const pems = selfsigned.generate(attrs, {
    keySize: 2048,
    days,
    algorithm: 'sha256',
    extensions: [
      { name: 'basicConstraints', cA: true },
      {
        name: 'keyUsage',
        keyCertSign: true,
        digitalSignature: true,
        nonRepudiation: true,
        keyEncipherment: true,
        dataEncipherment: true,
      },
      {
        name: 'extKeyUsage',
        serverAuth: true,
        clientAuth: true,
      },
      {
        name: 'subjectAltName',
        altNames,
      },
    ],
  });

  fs.writeFileSync(KEY_PATH, pems.private, 'utf8');
  fs.writeFileSync(CERT_PATH, pems.cert, 'utf8');
  fs.writeFileSync(
    META_PATH,
    JSON.stringify(
      {
        generatedAt: Date.now(),
        expiresAt: Date.now() + days * 24 * 60 * 60 * 1000,
        ips: lanIps,
      },
      null,
      2
    ),
    'utf8'
  );

  return {
    key: pems.private,
    cert: pems.cert,
    regenerated: true,
    ips: lanIps,
  };
}
