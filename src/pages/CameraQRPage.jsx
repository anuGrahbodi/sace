import React, { useEffect, useRef, useState } from 'react';
import { useHistory } from 'react-router-dom';
import QRCode from 'qrcode';
import { Check, Link2, RefreshCcw, Square } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import Footer from '../components/Footer';
import RoomCodeChip from '../components/RoomCodeChip';
import { LaptopFrame, PhoneFrame } from '../components/DeviceFrames';
import { TUNNEL_TARGET_VALUE, useBroadcasterSession } from '../context/BroadcasterSessionContext';

export default function CameraQRPage() {
  const history = useHistory();
  const {
    stream,
    cameraStatus,
    facingMode,
    canSwitchCamera,
    roomId,
    watchUrl,
    publicUrl,
    interfaces,
    selectedIp,
    setSelectedIp,
    hasConnectedViewer,
    switchCamera,
    stopSession,
  } = useBroadcasterSession();

  const videoRef = useRef(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);

  // Guard: require granted camera permission first
  useEffect(() => {
    if (!stream && cameraStatus !== 'requesting') {
      history.replace('/permission');
    }
  }, [stream, cameraStatus, history]);

  // Auto-advance to Connected Page once any viewer connects
  useEffect(() => {
    if (stream && hasConnectedViewer) {
      history.replace('/camera/connected');
    }
  }, [stream, hasConnectedViewer, history]);

  // Attach persistent MediaStream to local preview video
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !stream) return;
    video.srcObject = stream;
    video.play().catch(() => {});
  }, [stream]);

  // Auto-generate WCAG AAA high-contrast cyan QR code
  useEffect(() => {
    let active = true;
    if (!watchUrl) return undefined;

    QRCode.toDataURL(watchUrl, {
      width: 380,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0b0d0e',
        light: '#4ce0e8',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [watchUrl]);

  function handleStopCam() {
    stopSession();
    history.push('/');
  }

  async function handleCopyWatchLink() {
    if (!watchUrl) return;
    try {
      await navigator.clipboard.writeText(watchUrl);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="sace-page">
      <BrandLogo
        rightSlot={
          <>
            <RoomCodeChip roomId={roomId} copyValue={roomId} title="Copy room code" />

            {(publicUrl || interfaces.length > 1) && (
              <select
                aria-label="Select QR network target"
                className="header-ip-select desktop-only-inline"
                value={selectedIp}
                onChange={(e) => setSelectedIp(e.target.value)}
              >
                {publicUrl && (
                  <option value={TUNNEL_TARGET_VALUE}>
                    HTTPS Tunnel ({publicUrl.replace(/^https?:\/\//, '')})
                  </option>
                )}
                {interfaces.map((iface) => (
                  <option key={`${iface.name}-${iface.address}`} value={iface.address}>
                    LAN {iface.address} ({iface.name})
                  </option>
                ))}
              </select>
            )}

            {canSwitchCamera && (
              <button
                type="button"
                className="header-pill-btn"
                onClick={switchCamera}
                title="Switch front/rear camera"
              >
                <RefreshCcw size={14} />
                <span>Flip Cam</span>
              </button>
            )}

            <button
              type="button"
              className="header-pill-btn header-pill-btn--danger"
              onClick={handleStopCam}
            >
              <Square size={12} fill="currentColor" />
              <span>Stop</span>
            </button>
          </>
        }
      />

      <main className="sace-stage-wrap">
        <div className="sace-container">
          <section className="sace-card" aria-label="Scan QR to Watch Camera">
            <div className="card-status-header">
              <div>
                <h1 className="card-status-heading">Scan to connect your phone</h1>
                <p className="card-status-sub">
                  Point your phone camera at the QR code or tap the room code above to copy.
                </p>
              </div>
              <span className="status-pill warn" role="status" aria-live="polite">
                <span className="status-dot" />
                <span>Waiting for scan</span>
              </span>
            </div>

            <div className="camera-qr-row">
              <div className="devices-pair-wrap">
                <div className="devices-connector-arch" aria-hidden="true" />

                <LaptopFrame caption="1. Laptop (Camera)">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className={facingMode === 'user' ? 'video-mirrored' : ''}
                  />
                </LaptopFrame>

                <PhoneFrame variant="steps" className="desktop-only-flex">
                  <div className="phone-steps-clean">
                    <p className="phone-steps-heading">On your phone</p>
                    <ol className="phone-steps-list">
                      <li>
                        <span className="phone-step-badge">1</span>
                        <span>Use Wi-Fi or mobile data</span>
                      </li>
                      <li>
                        <span className="phone-step-badge">2</span>
                        <span>Scan the cyan QR code</span>
                      </li>
                      <li>
                        <span className="phone-step-badge">3</span>
                        <span>Watch your desk live</span>
                      </li>
                    </ol>
                  </div>
                </PhoneFrame>
              </div>

              <div className="qr-column">
                <div className="qr-cyan-box">
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt={`QR Code Room ${roomId}`} />
                  ) : (
                    <span style={{ color: '#0b0d0e', fontSize: '0.85rem', fontWeight: 600 }}>
                      Generating QR...
                    </span>
                  )}
                </div>
                <div className="qr-caption-row">
                  <button
                    type="button"
                    className="sace-btn-ghost"
                    onClick={handleCopyWatchLink}
                    title="Copy direct watch link"
                  >
                    {linkCopied ? <Check size={14} color="#34d399" /> : <Link2 size={14} />}
                    <span>{linkCopied ? 'Watch link copied' : 'Copy watch link'}</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
