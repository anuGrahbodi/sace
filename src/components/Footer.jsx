import React from 'react';

export default function Footer() {
  return (
    <div className="sace-footer-shell">
      <div className="sace-container">
        <footer className="sace-footer">
          <p>
            Watch from afar and leave your stuff safely · Made with <strong>love</strong> by caféman
            · Improve Sacé on{' '}
            <a
              href="https://github.com/anuGrahbodi/sace"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-link"
            >
              GitHub
            </a>
          </p>
        </footer>
      </div>
    </div>
  );
}
