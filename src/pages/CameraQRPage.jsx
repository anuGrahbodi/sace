import React, { useEffect, useRef, useState } from 'react';
import { useHistory } from 'react-router-dom';
import QRCode from 'qrcode';
import { RefreshCcw, Square } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import Footer from '../components/Footer';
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

  // Guard: require granted camera permission first
  useEffect(() => {
    if (!stream && cameraStatus !== 'requesting') {
      history.replace('/permission');
    }
  }, [stream, cameraStatus, history]);

  // Auto-advance to Connected Page (4.jpg) once any device connects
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

  // Auto-generate cyan-styled QR Code matching mockup-app/3.jpg
  useEffect(() => {
    let active = true;
    if (!watchUrl) return undefined;

    QRCode.toDataURL(watchUrl, {
      width: 380,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#3f4747',
        light: '#5ce1e6',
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

  return (
    <div className="sace-page">
      <BrandLogo
        rightSlot={
          <>
            <span className="header-room-tag" title="Room Code for manual entry on /scan">
              {roomId}
            </span>

            {(publicUrl || interfaces.length > 1) && (
              <select
                aria-label="Select QR network target"
                className="header-ip-select"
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
              <Square size={13} fill="currentColor" />
              <span>Stop</span>
            </button>
          </>
        }
      />

      <main className="sace-stage-wrap">
        <section className="sace-card" aria-label="Scan QR to Watch Camera">
          <div className="camera-qr-row">
            <div className="devices-pair-wrap">
              <div className="devices-connector-arch" aria-hidden="true" />

              <LaptopFrame caption="this device's cam">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={facingMode === 'user' ? 'video-mirrored' : ''}
                />
              </LaptopFrame>

              <PhoneFrame variant="steps">
                <div className="phone-steps-content">
                  <p className="phone-steps-heading">
                    scan to
                    <br />
                    watch
                  </p>
                  <ol className="phone-steps-list">
                    <li>
                      <span className="step-hl-white">1. connect</span> devices to the same wi-fi
                    </li>
                    <li>
                      <span className="step-hl-cyan">2. scan</span> the qr with your phone
                    </li>
                    <li>
                      <span className="step-hl-white">3. watch</span>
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
                  <span style={{ color: '#2b3232', fontSize: '0.85rem', fontWeight: 600 }}>
                    generating qr...
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
