import React, { useEffect, useRef } from 'react';
import { Link, useHistory } from 'react-router-dom';
import { ArrowLeft, Camera, ShieldCheck } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import Footer from '../components/Footer';
import { useBroadcasterSession } from '../context/BroadcasterSessionContext';

export default function PermissionPage() {
  const history = useHistory();
  const { cameraStatus, cameraError, requestCameraAccess } = useBroadcasterSession();
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    let active = true;

    async function askPermission() {
      const ok = await requestCameraAccess();
      if (active && mountedRef.current && ok) {
        history.replace('/camera');
      }
    }

    askPermission();

    return () => {
      active = false;
      mountedRef.current = false;
    };
  }, [history, requestCameraAccess]);

  async function handleRetry() {
    const ok = await requestCameraAccess();
    if (mountedRef.current && ok) {
      history.replace('/camera');
    }
  }

  const isDenied = cameraStatus === 'denied';

  return (
    <div className="sace-page">
      <BrandLogo
        rightSlot={
          <Link to="/" className="header-pill-btn">
            <ArrowLeft size={16} />
            <span>Back</span>
          </Link>
        }
      />

      <main className="sace-stage-wrap">
        <div className="sace-container">
          <section className="sace-card permission-card" aria-label="Camera Permission">
            <div
              className={`permission-icon-ring ${isDenied ? 'permission-icon-ring--denied' : ''}`}
              aria-hidden="true"
            >
              <Camera size={28} strokeWidth={2.1} />
            </div>

            <h1 className="permission-title">
              {isDenied ? 'Camera access blocked' : 'Allow camera access'}
            </h1>

            <p className="permission-desc" role="status" aria-live="polite">
              {isDenied
                ? cameraError
                : 'Click Allow in your browser prompt to turn this device into a private live café camera.'}
            </p>

            <span className="permission-trust-pill">
              <ShieldCheck size={14} color="#34d399" />
              <span>100% peer-to-peer · Never recorded</span>
            </span>

            <div className="permission-actions">
              <button
                type="button"
                className="sace-btn sace-btn-primary sace-btn-sm"
                onClick={handleRetry}
              >
                {isDenied ? 'Try Again' : 'Prompt Again'}
              </button>
              <button
                type="button"
                className="sace-btn sace-btn-secondary sace-btn-sm"
                onClick={() => history.push('/')}
              >
                Back to Home
              </button>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
