import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useHistory } from 'react-router-dom';
import jsQR from 'jsqr';
import {
  ArrowLeft,
  Camera,
  Check,
  Flashlight,
  FlashlightOff,
  Keyboard,
  RefreshCcw,
  X,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import Footer from '../components/Footer';
import { useBroadcasterSession } from '../context/BroadcasterSessionContext';
import { parseRoomInput } from '../utils/room';
import { stopMediaStream } from '../utils/webrtc';

export default function ScanQRPage() {
  const history = useHistory();
  const { stopSession } = useBroadcasterSession();

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const lockTimerRef = useRef(null);
  const mountedRef = useRef(true);
  const scannedLockRef = useRef(false);
  const detectorRef = useRef(null);
  const busyDetectRef = useRef(false);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [scanNotice, setScanNotice] = useState('');
  const [scanLocked, setScanLocked] = useState(false);
  const [facingMode, setFacingMode] = useState('environment');

  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  const [manualSheetOpen, setManualSheetOpen] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [manualError, setManualError] = useState('');

  const stopScanner = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (lockTimerRef.current) {
      clearTimeout(lockTimerRef.current);
      lockTimerRef.current = null;
    }
    if (streamRef.current) {
      stopMediaStream(streamRef.current);
      streamRef.current = null;
    }
    setTorchOn(false);
    setTorchSupported(false);
  }, []);

  const performNavigation = useCallback(
    (parsed) => {
      stopScanner();
      if (parsed.scannedUrl && parsed.scannedOrigin && parsed.scannedOrigin !== window.location.origin) {
        window.location.href = parsed.scannedUrl;
        return;
      }
      history.push(`/watch/${parsed.roomId}`);
    },
    [history, stopScanner]
  );

  const handleDecodedPayload = useCallback(
    (rawPayload, { withLockFeedback = false } = {}) => {
      const parsed = parseRoomInput(rawPayload);
      if (!parsed.roomId) return false;

      if (!withLockFeedback) {
        performNavigation(parsed);
        return true;
      }

      scannedLockRef.current = true;
      setScanLocked(true);
      setScanNotice('');

      // Gentle haptic pulse on supported mobile browsers (Android Chrome)
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(45);
        } catch {
          // ignore
        }
      }

      lockTimerRef.current = setTimeout(() => {
        if (mountedRef.current) {
          performNavigation(parsed);
        }
      }, 250);

      return true;
    },
    [performNavigation]
  );

  const startScanner = useCallback(
    async (requestedFacing = 'environment') => {
      stopScanner();
      scannedLockRef.current = false;
      busyDetectRef.current = false;
      setScanLocked(false);
      setCameraReady(false);
      setCameraError('');
      setScanNotice('');

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Scanner camera requires HTTPS. Tap "Enter Code" to type the Room Code manually.'
        );
        return;
      }

      // Initialize hardware-accelerated BarcodeDetector when available (Chrome Android)
      if (!detectorRef.current && typeof window !== 'undefined' && 'BarcodeDetector' in window) {
        try {
          const formats = await window.BarcodeDetector.getSupportedFormats();
          if (Array.isArray(formats) && formats.includes('qr_code')) {
            detectorRef.current = new window.BarcodeDetector({ formats: ['qr_code'] });
          }
        } catch {
          detectorRef.current = null;
        }
      }

      let stream = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: requestedFacing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      } catch {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        } catch (err) {
          if (mountedRef.current) {
            setCameraError(
              err?.name === 'NotAllowedError'
                ? 'Camera permission denied. Allow camera access or tap "Enter Code" below.'
                : 'Unable to open scanner camera. Make sure no other app is using it.'
            );
          }
          return;
        }
      }

      if (!mountedRef.current) {
        stopMediaStream(stream);
        return;
      }

      streamRef.current = stream;

      // Enable continuous autofocus & check hardware Torch/Flash support
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
        try {
          const caps = videoTrack.getCapabilities();
          if (caps && caps.torch) {
            setTorchSupported(true);
          }
          if (caps && Array.isArray(caps.focusMode) && caps.focusMode.includes('continuous')) {
            videoTrack.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {});
          }
        } catch {
          // Ignore unsupported constraints
        }
      }

      const video = videoRef.current;
      if (!video) {
        stopMediaStream(stream);
        return;
      }

      video.srcObject = stream;
      try {
        await video.play();
      } catch {
        // Ignore autoplay interruption
      }

      if (!mountedRef.current) return;
      setCameraReady(true);

      let lastScanTs = 0;
      let frameCounter = 0;

      const decodeWithJsQr = () => {
        const canvas = canvasRef.current;
        if (!canvas || video.videoWidth === 0 || video.videoHeight === 0) return null;

        // Alternate fast center-ROI crop (3/4 frames) with full-frame scan (1/4 frames)
        const useRoi = frameCounter % 4 !== 0;
        let sx = 0;
        let sy = 0;
        let sw = video.videoWidth;
        let sh = video.videoHeight;

        if (useRoi) {
          const side = Math.floor(Math.min(video.videoWidth, video.videoHeight) * 0.72);
          sx = Math.floor((video.videoWidth - side) / 2);
          sy = Math.floor((video.videoHeight - side) / 2);
          sw = side;
          sh = side;
        }

        const maxDim = useRoi ? 520 : 680;
        const scale = Math.min(1, maxDim / Math.max(sw, sh));
        const width = Math.max(1, Math.floor(sw * scale));
        const height = Math.max(1, Math.floor(sh * scale));

        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }

        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(video, sx, sy, sw, sh, 0, 0, width, height);
        const imageData = ctx.getImageData(0, 0, width, height);
        const decoded = jsQR(imageData.data, width, height, {
          inversionAttempts: 'attemptBoth',
        });
        return decoded?.data || null;
      };

      const tick = (timestamp) => {
        if (!mountedRef.current || scannedLockRef.current) return;

        if (
          !busyDetectRef.current &&
          timestamp - lastScanTs >= 85 &&
          video.readyState === video.HAVE_ENOUGH_DATA
        ) {
          lastScanTs = timestamp;
          frameCounter += 1;

          const runDetection = async () => {
            busyDetectRef.current = true;
            try {
              let rawData = null;

              if (detectorRef.current) {
                try {
                  const codes = await detectorRef.current.detect(video);
                  if (codes && codes.length > 0 && codes[0].rawValue) {
                    rawData = codes[0].rawValue;
                  }
                } catch {
                  detectorRef.current = null;
                }
              }

              // Fallback to jsQR if BarcodeDetector isn't available or didn't match on every 3rd frame
              if (!rawData && (!detectorRef.current || frameCounter % 3 === 0)) {
                rawData = decodeWithJsQr();
              }

              if (rawData && mountedRef.current && !scannedLockRef.current) {
                const matched = handleDecodedPayload(rawData, { withLockFeedback: true });
                if (!matched) {
                  setScanNotice('QR detected, but it is not a Sacé camera code.');
                }
              }
            } finally {
              busyDetectRef.current = false;
            }
          };

          runDetection();
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [handleDecodedPayload, stopScanner]
  );

  useEffect(() => {
    mountedRef.current = true;
    stopSession();
    startScanner('environment');

    return () => {
      mountedRef.current = false;
      stopScanner();
    };
  }, [stopSession, startScanner, stopScanner]);

  async function handleToggleTorch() {
    const track = streamRef.current?.getVideoTracks?.()[0];
    if (!track) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({ advanced: [{ torch: next }] });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  }

  function handleSwitchLens() {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    startScanner(next);
  }

  function handleManualSubmit(e) {
    e.preventDefault();
    setManualError('');
    const ok = handleDecodedPayload(manualInput, { withLockFeedback: false });
    if (!ok) {
      setManualError('Enter a valid Room Code (e.g. CAFE-7K4M-9X2P) or Sacé watch link.');
    }
  }

  const desktopPillClass = scanLocked
    ? 'live'
    : cameraError
    ? 'danger'
    : cameraReady
    ? 'live'
    : '';
  const desktopPillLabel = scanLocked
    ? 'QR Locked!'
    : cameraError
    ? 'Camera Blocked'
    : cameraReady
    ? 'Scanning QR'
    : 'Starting...';

  const mobilePillClass = scanLocked
    ? 'locked'
    : cameraError
    ? 'danger'
    : cameraReady
    ? 'live'
    : '';
  const mobilePillLabel = scanLocked
    ? 'QR Detected!'
    : cameraError
    ? 'Camera Blocked'
    : cameraReady
    ? 'Scanning QR'
    : 'Starting...';

  return (
    <div className="sace-page scan-page-root">
      {/* Desktop Header (hidden on full-bleed mobile) */}
      <div className="desktop-only-block">
        <BrandLogo
          rightSlot={
            <Link to="/" className="header-pill-btn">
              <ArrowLeft size={16} />
              <span>Back</span>
            </Link>
          }
        />
      </div>

      <main className="sace-stage-wrap scan-stage-wrap">
        <div className="sace-container">
          <section className="sace-card scanner-card" aria-label="QR Code Camera Scanner">
          {/* Desktop Card Header */}
          <div className="subpage-top-bar desktop-only-flex">
            <div>
              <h1 className="subpage-title">Scan QR to Watch</h1>
              <p className="subpage-subtitle">
                Point your camera at the cyan QR code on your laptop.
              </p>
            </div>

            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <span className={`status-pill ${desktopPillClass}`} role="status" aria-live="polite">
                <span className="status-dot" />
                <span>{desktopPillLabel}</span>
              </span>
              <button
                type="button"
                className="sace-btn sace-btn-secondary sace-btn-sm"
                onClick={handleSwitchLens}
              >
                <RefreshCcw size={14} />
                <span>Switch</span>
              </button>
            </div>
          </div>

          {/* Camera Viewport — Card-framed on Desktop, Full-Bleed 100dvh on Mobile */}
          <div className="scanner-viewport-shell">
            <div className="scanner-viewport">
              <video ref={videoRef} autoPlay playsInline muted />
              <canvas ref={canvasRef} style={{ display: 'none' }} />

              {/* Mobile Floating Top Bar */}
              <div className="mobile-scanner-topbar">
                <Link to="/" className="scanner-float-btn" aria-label="Back to home">
                  <ArrowLeft size={20} />
                </Link>

                <span className={`scanner-float-pill ${mobilePillClass}`} role="status" aria-live="polite">
                  <span className="status-dot" />
                  <span>{mobilePillLabel}</span>
                </span>

                <div className="scanner-topbar-spacer" aria-hidden="true" />
              </div>

              {/* 4-Corner Cyan Reticle Overlay */}
              {cameraReady && (
                <div className="scanner-reticle-layer">
                  <div className={`scanner-reticle ${scanLocked ? 'scanner-reticle--locked' : ''}`}>
                    <span className="reticle-corner reticle-corner--tl" />
                    <span className="reticle-corner reticle-corner--tr" />
                    <span className="reticle-corner reticle-corner--bl" />
                    <span className="reticle-corner reticle-corner--br" />
                    {!scanLocked ? (
                      <div className="scanner-laser" />
                    ) : (
                      <div className="scanner-lock-badge">
                        <Check size={34} strokeWidth={3} />
                      </div>
                    )}
                  </div>
                  <p className="scanner-reticle-hint">
                    {scanNotice || 'Point at the cyan QR code on your laptop'}
                  </p>
                </div>
              )}

              {/* Camera Error / Starting Overlay */}
              {!cameraReady && (
                <div className="viewport-overlay-msg">
                  <Camera size={34} color={cameraError ? '#fb7185' : '#4ce0e8'} />
                  <p style={{ margin: 0, maxWidth: 320 }}>
                    {cameraError || 'Opening camera scanner... please allow camera access.'}
                  </p>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                    {cameraError && (
                      <button
                        type="button"
                        className="sace-btn sace-btn-primary sace-btn-sm"
                        onClick={() => startScanner(facingMode)}
                      >
                        Try Again
                      </button>
                    )}
                    <button
                      type="button"
                      className="sace-btn sace-btn-secondary sace-btn-sm mobile-only-inline"
                      onClick={() => setManualSheetOpen(true)}
                    >
                      <Keyboard size={15} />
                      <span>Enter Code</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Mobile Floating Bottom Thumb Dock */}
              <div className="mobile-scanner-dock">
                {torchSupported && (
                  <button
                    type="button"
                    className={`scanner-dock-btn ${torchOn ? 'scanner-dock-btn--active' : ''}`}
                    onClick={handleToggleTorch}
                    aria-label={torchOn ? 'Turn off flashlight' : 'Turn on flashlight'}
                  >
                    {torchOn ? <FlashlightOff size={20} /> : <Flashlight size={20} />}
                    <span>{torchOn ? 'Flash On' : 'Flash'}</span>
                  </button>
                )}

                <button
                  type="button"
                  className="scanner-dock-btn"
                  onClick={handleSwitchLens}
                  aria-label="Switch camera"
                >
                  <RefreshCcw size={20} />
                  <span>Flip Cam</span>
                </button>

                <button
                  type="button"
                  className="scanner-dock-btn scanner-dock-btn--accent"
                  onClick={() => setManualSheetOpen(true)}
                  aria-label="Enter room code manually"
                >
                  <Keyboard size={20} />
                  <span>Enter Code</span>
                </button>
              </div>
            </div>
          </div>

          {scanNotice && <div className="inline-notice desktop-only-block">{scanNotice}</div>}

          {/* Desktop Inline Manual Room Input */}
          <div className="manual-code-section desktop-only-block">
            <p className="subpage-subtitle" style={{ marginTop: 0 }}>
              Or enter a Room Code / watch link manually:
            </p>
            <form className="manual-code-form" onSubmit={handleManualSubmit}>
              <input
                type="text"
                className="sace-input"
                placeholder="CAFE-7K4M-9X2P"
                value={manualInput}
                onChange={(e) => {
                  setManualInput(e.target.value);
                  if (manualError) setManualError('');
                }}
                aria-label="Room Code or URL"
              />
              <button type="submit" className="sace-btn sace-btn-primary sace-btn-sm">
                Watch Live
              </button>
            </form>
            {manualError && <div className="inline-notice danger">{manualError}</div>}
          </div>
        </section>
        </div>
      </main>

      <div className="desktop-only-block">
        <Footer />
      </div>

      {/* Mobile Slide-Up Bottom Sheet for Manual Room Code Entry */}
      {manualSheetOpen && (
        <div
          className="mobile-sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Enter Room Code"
          onClick={() => setManualSheetOpen(false)}
        >
          <div className="mobile-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-sheet-handle" aria-hidden="true" />
            <div className="mobile-sheet-header">
              <h2>Enter Room Code</h2>
              <button
                type="button"
                className="mobile-sheet-close"
                onClick={() => setManualSheetOpen(false)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>
            <p className="mobile-sheet-desc">
              Type the code shown on your laptop (e.g. <strong>CAFE-7K4M-9X2P</strong>) or paste the watch link.
            </p>
            <form className="mobile-sheet-form" onSubmit={handleManualSubmit}>
              <input
                type="text"
                className="sace-input"
                placeholder="CAFE-7K4M-9X2P"
                autoFocus
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                value={manualInput}
                onChange={(e) => {
                  setManualInput(e.target.value);
                  if (manualError) setManualError('');
                }}
                aria-label="Room Code or URL"
              />
              {manualError && <div className="inline-notice danger">{manualError}</div>}
              <button type="submit" className="sace-btn sace-btn-primary" style={{ width: '100%' }}>
                Watch Live Camera
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
