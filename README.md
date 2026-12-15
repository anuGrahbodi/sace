# Sacé — Safe Café Camera

**Live App:** https://sace.site

Watch your laptop on the café desk safely from your phone via instant QR code & peer-to-peer WebRTC live streaming.

Built with **React 18 + React Router v5**, **WebRTC P2P**, **Cloudflare Workers + SQLite Durable Objects (WebSocket Hibernation)**, and a self-hosted **Local LAN HTTPS** mode that works 100% offline without internet.

---

## Features

- **Instant QR Pairing** — Open your laptop camera, generate a private cryptographic Room QR code, and scan it with your phone to start watching immediately.
- **Peer-to-Peer Live Video** — Media flows directly between devices (prefers Local LAN when on the same Wi-Fi, with automatic STUN fallback over cellular/internet). Zero video passes through the server.
- **Blank Screen Stealth Mode** — Turn your laptop screen completely black (with a 10-second countdown hint and `Esc` to exit) while the webcam continues streaming in the background.
- **Mobile Scanning-First UX** — Full-bleed QR scanner (`BarcodeDetector` hardware acceleration + `jsQR` fallback, flashlight/torch toggle, haptic lock feedback, manual room code bottom sheet) and live monitor with Screen Wake Lock, Zoom/Fit toggle, Audio unmute, Fullscreen, and Snapshot download.
- **Multi-Viewer Support** — Multiple phones can monitor a single camera simultaneously.
- **Zero-Cost Hosting Ready** — Runs on Cloudflare Workers Free Plan (Static Assets + SQLite Durable Objects) with zero credit card required and 0ms cold starts.

---

## Page Flow (React Router v5)

1. **`/` — Landing Page**: Desktop overview with **`Start Safe Camera`** CTA; mobile displays a 1-screen scanning-first hero (**`Scan Laptop QR`**).
2. **`/permission` — Grant Camera Access**: Guides the user to allow browser camera permission.
3. **`/camera` — Live Cam & Auto-QR**: Local webcam preview + 3-step guide + auto-generated cyan QR code.
4. **`/camera/connected` — Connected Dashboard**: Live status with **`Open blank screen`** and **`Disconnect`**.
5. **`/blank-screen` — Blank Screen Mode**: Matte black screen with auto-hiding 10s countdown (`Esc` or double-tap to exit).
6. **`/scan` — QR Code Scanner**: Full-bleed camera QR scanner + manual room code entry.
7. **`/watch/:roomId` — Live Camera Viewer**: Live P2P stream with Sound, Zoom/Fit, Snapshot, Fullscreen, and Disconnect controls.

---

## Quick Start (Local Development & Offline LAN)

```bash
npm install
npm run preview
```

- `npm run dev` — Hot-reload Vite HTTPS dev server (`:3000`) + local signaling backend (`:3001`).
- `npm run preview` — Builds `dist/` and starts the local HTTPS + WebSocket server on port `3000` (auto-generates self-signed SAN SSL certs in `.certs/`).
- `npm run tunnel` — Starts the local server together with a Cloudflare Quick Tunnel HTTPS URL.
- `npm run cf:dev` — Runs the Cloudflare Worker + Durable Objects runtime locally via Wrangler.
- `npm run cf:deploy` — Builds and deploys to Cloudflare Workers (see [DEPLOY_SACE_CLOUD.md](./DEPLOY_SACE_CLOUD.md)).
