import React from 'react';
import { useHistory } from 'react-router-dom';
import { useBroadcasterSession } from '../context/BroadcasterSessionContext';

export default function BrandLogo({ rightSlot = null, keepTaglineOnMobile = false }) {
  const history = useHistory();
  const { stopSession } = useBroadcasterSession();

  function handleBrandClick(e) {
    e.preventDefault();
    stopSession();
    history.push('/');
  }

  return (
    <div className="sace-header-shell">
      <div className="sace-container">
        <header
          className={`sace-header ${rightSlot && !keepTaglineOnMobile ? 'sace-header--has-right' : ''}`}
        >
          <a
            href="/"
            className="sace-logo"
            onClick={handleBrandClick}
            aria-label="Sacé — Safe Café Camera Home"
          >
            <span className="logo-wordmark">
              <span className="logo-sa-badge">Sa</span>
              <span className="logo-ce-text">cé</span>
            </span>
            <span className="logo-divider" aria-hidden="true">
              |
            </span>
            <span className="logo-tagline">Safe Café Camera</span>
          </a>

          {rightSlot && <div className="sace-header-right">{rightSlot}</div>}
        </header>
      </div>
    </div>
  );
}
