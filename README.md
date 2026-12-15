# Sacé — Safe Café Camera

Aplikasi web pemantau kamera langsung (*live camera*) berbasis **Local LAN (100% offline tanpa internet)** dengan **React 18 + React Router v5**, **WebRTC P2P (`iceServers: []`)**, **QR Code otomatis**, serta **Local HTTPS + WebSocket Signaling Server**.

## Alur Halaman (React Router v5)

1. **`/` — Landing Page** (`mockup-app/1.jpg`): Pengenalan fitur + tombol **`Start Safe Camera`** dan tombol **`Scan QR`** (pojok kanan atas).
2. **`/permission` — Grant Camera Access** (`mockup-app/2.jpg`): Petunjuk izin kamera browser dengan bar cyan di atas.
3. **`/camera` — Live Cam & Auto-QR** (`mockup-app/3.jpg`): Preview kamera perangkat ini + instruksi 3 langkah + QR Code cyan ter-generate otomatis berbasis IP LAN.
4. **`/camera/connected` — Connected Dashboard** (`mockup-app/4.jpg`): Status `connected` + tombol **`Open blank screen`** dan **`Disconnect`**.
5. **`/blank-screen` — Blank Screen Mode** (`mockup-app/5.jpg`): Layar gelap penuh dengan countdown 10 detik *"press esc to exit on this blank screen"* sementara kamera & stream tetap aktif di background.
6. **`/scan` — QR Code Scanner**: Kamera pemindai QR + fallback input Kode Room manual untuk perangkat pemantau.
7. **`/watch/:roomId` — Live Camera Viewer**: Tampilan live kamera P2P via Local LAN lengkap dengan Unmute, Fullscreen, Snapshot, dan Disconnect.

## Cara Menjalankan

```bash
npm install
npm run preview
```
Atau jika sudah pernah di-build:
```bash
npm start
```
Untuk mode pengembangan dengan hot reload:
```bash
npm run dev
```

Terminal akan mencetak alamat lokal (`https://localhost:3000`) dan alamat LAN (`https://<IP-LAN>:3000`) yang dapat diakses oleh perangkat lain di Wi-Fi atau hotspot yang sama tanpa koneksi internet. Saat pertama kali membuka URL HTTPS lokal di browser HP, pilih **Advanced → Proceed** satu kali untuk menerima sertifikat SSL lokal.
