import React from 'react';

export function WifiGlyph({ size = 22 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="device-wifi-icon"
    >
      <path
        d="M2.5 8.8C7.7 4.2 16.3 4.2 21.5 8.8"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M5.8 12.6C9.3 9.4 14.7 9.4 18.2 12.6"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M9.2 16.3C10.8 14.8 13.2 14.8 14.8 16.3"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="12" cy="19.5" r="1.6" fill="currentColor" />
    </svg>
  );
}

export function LaptopFrame({ children, caption }) {
  return (
    <div className="device-block laptop-block">
      <div className="laptop-shell">
        <div className="laptop-top-bar">
          <span className="laptop-cam-dot" aria-hidden="true" />
          <div className="laptop-wifi-wrap">
            <WifiGlyph size={20} />
          </div>
        </div>
        <div className="laptop-screen">{children}</div>
      </div>
      {caption && <p className="device-caption">{caption}</p>}
    </div>
  );
}

export function PhoneFrame({ children, caption, variant = 'preview', className = '' }) {
  return (
    <div className={`device-block phone-block ${className}`.trim()}>
      <div className={`phone-shell phone-shell--${variant}`}>
        <div className="phone-top-bar">
          <WifiGlyph size={18} />
        </div>
        <div className="phone-body">{children}</div>
        <div className="phone-bottom-bar">
          <span className="phone-home-dot" aria-hidden="true" />
        </div>
      </div>
      {caption && <p className="device-caption">{caption}</p>}
    </div>
  );
}

export function PhoneLiveMockup({ children }) {
  return (
    <div className="phone-live-mockup">
      <div className="phone-live-topbar" aria-hidden="true">
        <span className="phone-live-badge">
          <span className="phone-live-badge-dot" />
          LIVE
        </span>
        <span className="phone-live-p2p">P2P</span>
      </div>
      <div className="phone-preview-window">{children}</div>
      <div className="phone-live-bottombar" aria-hidden="true">
        <span className="phone-mini-ctrl" />
        <span className="phone-mini-ctrl" />
        <span className="phone-mini-ctrl phone-mini-ctrl--end" />
      </div>
    </div>
  );
}

/**
 * Clean 100% offline webcam-POV cafe illustration matching the friendly vibe of mockup-app/1.jpg
 */
export function CafeDemoIllustration() {
  return (
    <svg
      viewBox="0 0 420 262"
      xmlns="http://www.w3.org/2000/svg"
      className="cafe-demo-svg"
      role="img"
      aria-label="Laptop webcam view at a cozy cafe"
    >
      <defs>
        <linearGradient id="warmInterior" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6c523d" />
          <stop offset="55%" stopColor="#4c3c2f" />
          <stop offset="100%" stopColor="#352a22" />
        </linearGradient>
        <linearGradient id="curtainLeft" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#c99768" />
          <stop offset="100%" stopColor="#a7754b" />
        </linearGradient>
        <linearGradient id="daylightWindow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f5f0e2" />
          <stop offset="100%" stopColor="#d8d4c5" />
        </linearGradient>
      </defs>

      {/* Cozy warm cafe room background */}
      <rect width="420" height="262" fill="url(#warmInterior)" />

      {/* Warm curtain & soft sunlight on left */}
      <path d="M0 0 L76 0 L62 262 L0 262 Z" fill="url(#curtainLeft)" opacity="0.88" />
      <path d="M18 0 Q34 125 22 262" stroke="#e4b78b" strokeWidth="10" fill="none" opacity="0.35" />
      <path d="M46 0 Q58 130 48 262" stroke="#7d5333" strokeWidth="8" fill="none" opacity="0.32" />

      {/* Bright cafe window on right */}
      <rect x="334" y="0" width="86" height="190" fill="url(#daylightWindow)" opacity="0.9" />
      <line x1="378" y1="0" x2="378" y2="190" stroke="#7a6856" strokeWidth="4" />
      <line x1="334" y1="92" x2="420" y2="92" stroke="#7a6856" strokeWidth="4" />

      {/* Soft indoor plants near window */}
      <g fill="#4f7c4a" opacity="0.92">
        <ellipse cx="384" cy="156" rx="22" ry="11" transform="rotate(-22 384 156)" />
        <ellipse cx="404" cy="144" rx="18" ry="10" transform="rotate(18 404 144)" />
        <ellipse cx="372" cy="138" rx="15" ry="9" transform="rotate(-40 372 138)" />
        <ellipse cx="394" cy="126" rx="16" ry="8" transform="rotate(-10 394 126)" />
      </g>

      {/* Subtle framed wall art in background */}
      <rect x="108" y="34" width="66" height="48" rx="4" fill="#3a2e25" stroke="#806751" strokeWidth="3" />
      <circle cx="132" cy="56" r="10" fill="#4ce0e8" opacity="0.45" />
      <path d="M116 74 L138 56 L154 68 L166 58 L168 74 Z" fill="#a88464" opacity="0.55" />

      {/* Person 1 (left — smiling towards webcam) */}
      <g>
        {/* Shoulders / casual polo */}
        <path d="M62 262 C70 206, 108 184, 152 184 C194 184, 224 206, 234 262 Z" fill="#c7c4be" />
        <path d="M126 186 L152 214 L178 186" fill="#a8a49e" />
        {/* Neck */}
        <rect x="139" y="156" width="26" height="34" rx="10" fill="#dfad8c" />
        {/* Face */}
        <ellipse cx="152" cy="124" rx="34" ry="42" fill="#eab999" />
        {/* Hair */}
        <path
          d="M117 116 C116 78, 146 66, 174 74 C188 80, 190 98, 186 116 C181 96, 168 89, 149 90 C132 91, 122 102, 117 116 Z"
          fill="#4a372a"
        />
        {/* Eyes & friendly smile */}
        <circle cx="140" cy="122" r="3.4" fill="#2c211b" />
        <circle cx="164" cy="122" r="3.4" fill="#2c211b" />
        <path d="M138 140 Q152 153 167 140" stroke="#ffffff" strokeWidth="4.2" fill="none" strokeLinecap="round" />
        <path d="M138 140 Q152 153 167 140" stroke="#7d4f3d" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </g>

      {/* Person 2 (right — smiling & waving at the laptop webcam) */}
      <g>
        {/* Curly hair backdrop */}
        <circle cx="272" cy="118" r="44" fill="#2b211c" />
        <circle cx="244" cy="144" r="24" fill="#2b211c" />
        <circle cx="300" cy="148" r="26" fill="#2b211c" />
        {/* Shoulders / warm sweater */}
        <path d="M210 262 C218 210, 242 192, 276 192 C308 192, 336 212, 344 262 Z" fill="#8f7865" />
        <path d="M254 192 L276 228 L298 192 Z" fill="#b89f8b" />
        {/* Neck */}
        <rect x="264" y="164" width="22" height="32" rx="9" fill="#d9a17d" />
        {/* Face */}
        <ellipse cx="274" cy="134" rx="29" ry="36" fill="#e4ad89" />
        {/* Hair fringe */}
        <path
          d="M244 128 C246 98, 268 90, 294 98 C302 106, 304 120, 302 132 C294 114, 282 108, 266 110 C254 112, 248 119, 244 128 Z"
          fill="#2b211c"
        />
        {/* Eyes & smile */}
        <circle cx="263" cy="133" r="3" fill="#261c17" />
        <circle cx="284" cy="133" r="3" fill="#261c17" />
        <path d="M261 148 Q273 160 286 148" stroke="#ffffff" strokeWidth="4" fill="none" strokeLinecap="round" />
        {/* Waving hand */}
        <g transform="translate(314, 152) rotate(12)">
          <rect x="6" y="22" width="24" height="30" rx="11" fill="#e4ad89" />
          <rect x="3" y="4" width="6" height="24" rx="3" fill="#e4ad89" />
          <rect x="11" y="0" width="6" height="26" rx="3" fill="#e4ad89" />
          <rect x="19" y="2" width="6" height="25" rx="3" fill="#e4ad89" />
          <rect x="27" y="8" width="5.5" height="21" rx="3" fill="#e4ad89" />
        </g>
      </g>

      {/* Subtle steaming coffee cup bottom corner */}
      <g transform="translate(32, 218)">
        <rect x="0" y="6" width="28" height="28" rx="5" fill="#f3efe8" />
        <path d="M28 11 C36 11, 36 25, 28 25" stroke="#f3efe8" strokeWidth="3.5" fill="none" />
        <path d="M9 0 C9 -6, 13 -6, 13 -12" stroke="#ffffff" strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.6" />
        <path d="M18 1 C18 -5, 22 -5, 22 -10" stroke="#ffffff" strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.5" />
      </g>
    </svg>
  );
}

/**
 * Clean high-contrast Emerald check icon matching Design System v1.0.0 (--status-live #34D399)
 */
export function ConnectedCheckIcon() {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="connected-check-svg"
      aria-hidden="true"
    >
      <circle cx="60" cy="60" r="46" stroke="#34d399" strokeWidth="5.5" fill="rgba(52, 211, 153, 0.12)" />
      <path
        d="M39 61 L53 75 L82 46"
        stroke="#34d399"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
