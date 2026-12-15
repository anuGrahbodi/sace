import React from 'react';
import { useHistory } from 'react-router-dom';
import { useBroadcasterSession } from '../context/BroadcasterSessionContext';

export default function BrandLogo({ rightSlot = null }) {
  const history = useHistory();
  const { stopSession } = useBroadcasterSession();

  function handleBrandClick(e) {
    e.preventDefault();
    stopSession();
    history.push('/');
  }

  return (
    <header className="sace-header">
      <a
        href="/"
        className="sace-logo"
        onClick={handleBrandClick}
        aria-label="Sacé, Safe Café Camera Home"
      >
        <span className="logo-word-group">
          <span className="logo-cyan-box logo-sa-box">
            <span>Sa</span>
            <span className="logo-dot logo-dot-bottom" aria-hidden="true" />
          </span>
          <span className="logo-white-bold">cé,</span>
        </span>
        <span className="logo-word-group">
          <span className="logo-cyan-box logo-safe-box">
            <span className="logo-dot logo-dot-top" aria-hidden="true" />
            <span>Safe</span>
          </span>
          <span className="logo-white-regular">Café Camera</span>
        </span>
      </a>

      {rightSlot && <div className="sace-header-right">{rightSlot}</div>}
    </header>
  );
}
