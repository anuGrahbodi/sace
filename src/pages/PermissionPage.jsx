import React, { useEffect, useRef } from 'react';
import { useHistory } from 'react-router-dom';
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

  return (
    <div className="permission-page">
      <div className="permission-top-bar" aria-hidden="true" />

      <main className="permission-center">
        <div className="permission-prompt-row" role="status" aria-live="polite">
          <span className="permission-triangle" aria-hidden="true" />
          <span>Grant camera access</span>
          <span className="permission-triangle" aria-hidden="true" />
        </div>

        {cameraStatus === 'denied' && (
          <div className="permission-error-box">
            <p style={{ margin: 0 }}>{cameraError}</p>
            <div className="permission-actions">
              <button
                type="button"
                className="sace-btn sace-btn-primary sace-btn-sm"
                onClick={handleRetry}
              >
                Try Again
              </button>
              <button
                type="button"
                className="sace-btn sace-btn-secondary sace-btn-sm"
                onClick={() => history.push('/')}
              >
                Back
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
