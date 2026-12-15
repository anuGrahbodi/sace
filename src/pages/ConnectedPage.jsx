import React, { useEffect, useRef } from 'react';
import { useHistory } from 'react-router-dom';
import { RefreshCcw } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import Footer from '../components/Footer';
import { ConnectedCheckIcon, LaptopFrame } from '../components/DeviceFrames';
import { useBroadcasterSession } from '../context/BroadcasterSessionContext';

export default function ConnectedPage() {
  const history = useHistory();
  const {
    stream,
    facingMode,
    canSwitchCamera,
    viewerCount,
    hasConnectedViewer,
    switchCamera,
    disconnectAndRotateRoom,
  } = useBroadcasterSession();

  const videoRef = useRef(null);

  // Guard: require active camera
  useEffect(() => {
    if (!stream) {
      history.replace('/permission');
    }
  }, [stream, history]);

  // If all viewers disconnect, return smoothly to QR waiting page (3.jpg)
  useEffect(() => {
    if (stream && !hasConnectedViewer) {
      history.replace('/camera');
    }
  }, [stream, hasConnectedViewer, history]);

  // Keep live local camera preview attached
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !stream) return;
    video.srcObject = stream;
    video.play().catch(() => {});
  }, [stream]);

  function handleOpenBlankScreen() {
    if (document.documentElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
    history.push('/blank-screen');
  }

  function handleDisconnect() {
    disconnectAndRotateRoom();
    history.replace('/camera');
  }

  return (
    <div className="sace-page">
      <BrandLogo
        rightSlot={
          canSwitchCamera ? (
            <button
              type="button"
              className="header-pill-btn"
              onClick={switchCamera}
              title="Switch front/rear camera"
            >
              <RefreshCcw size={14} />
              <span>Flip Cam</span>
            </button>
          ) : null
        }
      />

      <main className="sace-stage-wrap">
        <div className="sace-container">
          <section className="sace-card" aria-label="Camera Connected">
            <div className="connected-row">
              <LaptopFrame caption="1. Laptop (Camera)">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={facingMode === 'user' ? 'video-mirrored' : ''}
                />
              </LaptopFrame>

              <div className="connected-status-box" role="status" aria-live="polite">
                <ConnectedCheckIcon />
                <p className="connected-label">Connected</p>
                {viewerCount > 1 && (
                  <span className="connected-subcount">{viewerCount} devices watching</span>
                )}
              </div>

              <div className="connected-actions-col">
                <div className="connected-action-group">
                  <button
                    type="button"
                    className="sace-btn sace-btn-primary"
                    onClick={handleOpenBlankScreen}
                  >
                    Open blank screen
                  </button>
                  <p className="connected-action-desc">
                    Turns your display black while live streaming stays active in the background.
                  </p>
                </div>

                <div className="connected-action-group">
                  <button
                    type="button"
                    className="sace-btn sace-btn-red"
                    onClick={handleDisconnect}
                  >
                    Disconnect
                  </button>
                  <p className="connected-action-desc">
                    End this session and generate a fresh QR code for another device.
                  </p>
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
