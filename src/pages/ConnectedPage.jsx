import React, { useEffect, useRef } from 'react';
import { useHistory } from 'react-router-dom';
import { MonitorOff, Power, RefreshCcw } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import Footer from '../components/Footer';
import RoomCodeChip from '../components/RoomCodeChip';
import { ConnectedCheckIcon, LaptopFrame } from '../components/DeviceFrames';
import { useBroadcasterSession } from '../context/BroadcasterSessionContext';

export default function ConnectedPage() {
  const history = useHistory();
  const {
    stream,
    roomId,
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

  // If all viewers disconnect, return smoothly to QR waiting page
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
          <>
            <RoomCodeChip roomId={roomId} copyValue={roomId} title="Copy room code" />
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
          </>
        }
      />

      <main className="sace-stage-wrap">
        <div className="sace-container">
          <section className="sace-card" aria-label="Camera Connected">
            <div className="card-status-header">
              <div>
                <h1 className="card-status-heading">Phone connected</h1>
                <p className="card-status-sub">
                  Encrypted peer-to-peer stream · Zero recording · Screen Wake Lock ready
                </p>
              </div>
              <span className="status-pill live" role="status" aria-live="polite">
                <span className="status-dot" />
                <span>
                  Live · {viewerCount} {viewerCount === 1 ? 'viewer' : 'viewers'}
                </span>
              </span>
            </div>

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

              <div className="connected-status-box" aria-hidden="true">
                <ConnectedCheckIcon />
                <p className="connected-label">Connected</p>
                <span className="connected-subcount">
                  {viewerCount} {viewerCount === 1 ? 'device' : 'devices'} watching
                </span>
              </div>

              <div className="connected-actions-col">
                <div className="connected-action-group">
                  <button
                    type="button"
                    className="sace-btn sace-btn-primary"
                    onClick={handleOpenBlankScreen}
                  >
                    <MonitorOff size={18} strokeWidth={2.2} />
                    <span>Open blank screen</span>
                  </button>
                  <p className="connected-action-desc">
                    Turns your display matte black while live streaming stays active in the background.
                  </p>
                </div>

                <div className="connected-action-group">
                  <button
                    type="button"
                    className="sace-btn sace-btn-danger-outline"
                    onClick={handleDisconnect}
                  >
                    <Power size={17} strokeWidth={2.2} />
                    <span>Disconnect</span>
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
