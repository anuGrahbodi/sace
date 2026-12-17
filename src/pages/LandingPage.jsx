import React, { useEffect } from 'react';
import { Link, useHistory } from 'react-router-dom';
import {
  ArrowDown,
  Camera,
  ChevronRight,
  Lock,
  MonitorOff,
  QrCode,
  ScanLine,
  ShieldCheck,
  Smartphone,
  Wifi,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import Footer from '../components/Footer';
import {
  CafeDemoIllustration,
  LaptopFrame,
  PhoneFrame,
  PhoneLiveMockup,
} from '../components/DeviceFrames';
import { useBroadcasterSession } from '../context/BroadcasterSessionContext';

const FAQ_ITEMS = [
  {
    q: 'Does Sacé record or store my webcam video?',
    a: 'No. Live video and audio flow directly peer-to-peer between your laptop and phone via WebRTC. Nothing is ever recorded, saved, or relayed through a video storage server.',
  },
  {
    q: 'Do I need to install an app on my iPhone or Android phone?',
    a: 'No installation or sign-up is needed. Just scan the QR code with your native phone camera or open sace.site/scan in Safari (iOS) or Chrome (Android).',
  },
  {
    q: 'How does Blank Screen mode keep my laptop discreet?',
    a: 'Once connected, clicking Open blank screen turns your display matte black and uses Screen Wake Lock so your laptop looks dark on the café table while broadcasting smoothly in the background. Press Esc (or double-tap) to exit.',
  },
  {
    q: 'Can strangers guess my room link and watch my camera?',
    a: 'Each session creates a random cryptographic room ID with over 850 billion combinations, private watch pages are marked noindex, and clicking Disconnect immediately kicks viewers and generates a brand-new QR code.',
  },
  {
    q: 'Does it work on café Wi-Fi and when my phone switches to 4G/5G?',
    a: 'Yes. On the same Wi-Fi, WebRTC automatically chooses the fastest direct Local LAN path with near-zero latency. If your phone leaves Wi-Fi range onto 4G/5G, Sacé automatically attempts to reconnect.',
  },
];

export default function LandingPage() {
  const history = useHistory();
  const { stopSession } = useBroadcasterSession();

  useEffect(() => {
    stopSession();
  }, [stopSession]);

  return (
    <div className="landing-scroll-shell">
      {/* Above the Fold (100dvh Zero-Scroll Architecture on 100% Zoom) */}
      <div className="sace-page landing-page-root">
        <BrandLogo
          keepTaglineOnMobile
          rightSlot={
            <Link to="/scan" className="header-pill-btn desktop-only-inline">
              <QrCode size={16} />
              <span>Scan QR (Mobile)</span>
            </Link>
          }
        />

        <main className="sace-stage-wrap">
          <div className="sace-container">
            {/* Unified Device-Aware Hero: Desktop 2-Col Camera-First / Mobile 1-Col Scanning-First */}
            <section
              className="sace-card landing-hero-card"
              aria-label="Sacé Safe Café Camera Overview"
            >
              <div className="landing-hero-grid">
                {/* Desktop & Tablet Visual (>= 768px) */}
                <div className="devices-pair-wrap desktop-only-flex">
                  <div className="devices-connector-arch" aria-hidden="true" />

                  <LaptopFrame caption="1. Laptop (Camera)">
                    <CafeDemoIllustration />
                  </LaptopFrame>

                  <PhoneFrame caption="2. Phone (Live View)">
                    <PhoneLiveMockup>
                      <CafeDemoIllustration />
                    </PhoneLiveMockup>
                  </PhoneFrame>
                </div>

                {/* Mobile Visual (< 768px) */}
                <div className="mobile-hero-visual mobile-only-flex" aria-hidden="true">
                  <div className="mobile-visual-tile mobile-visual-tile--qr">
                    <QrCode size={32} strokeWidth={2.1} />
                    <span>Laptop QR</span>
                  </div>
                  <ChevronRight size={20} className="mobile-visual-arrow" />
                  <div className="mobile-visual-tile mobile-visual-tile--phone">
                    <Smartphone size={32} strokeWidth={2.1} />
                    <span>Live View</span>
                  </div>
                </div>

                {/* Shared Hero Copy (Single visible H1 across all viewports) */}
                <div className="landing-copy-col">
                  <h1 className="landing-headline">Keep an eye on your laptop.</h1>
                  <p className="landing-lead">
                    Monitor your desk live from your phone whenever you step away for a quick break.
                  </p>

                  {/* Desktop & Tablet Primary CTA */}
                  <div className="landing-cta-group desktop-only-flex">
                    <button
                      type="button"
                      className="sace-btn sace-btn-primary start-cam-btn"
                      onClick={() => history.push('/permission')}
                    >
                      <Camera size={18} strokeWidth={2.2} />
                      <span>Start Safe Camera</span>
                    </button>
                    <p className="landing-trust-note">
                      100% peer-to-peer · Zero recording · Free
                    </p>
                  </div>

                  {/* Mobile Device-Aware Primary CTA (Scan QR First) */}
                  <div className="mobile-hero-actions mobile-only-flex">
                    <button
                      type="button"
                      className="sace-btn sace-btn-primary mobile-primary-scan-btn"
                      onClick={() => history.push('/scan')}
                    >
                      <ScanLine size={20} strokeWidth={2.3} />
                      <span>Scan QR to Watch</span>
                    </button>

                    <button
                      type="button"
                      className="mobile-secondary-cam-btn"
                      onClick={() => history.push('/permission')}
                    >
                      <Camera size={16} />
                      <span>Use this phone as camera</span>
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </main>

        <div className="landing-fold-bar">
          <div className="sace-container landing-fold-inner">
            <p className="landing-fold-meta">
              Watch from afar and leave your stuff safely · Free &amp; open-source
            </p>
            <a href="#how-it-works" className="landing-scroll-cue">
              <span>How it works</span>
              <ArrowDown size={14} />
            </a>
          </div>
        </div>
      </div>

      {/* Below the Fold: Semantic SEO Guide, How It Works, Privacy, FAQ & Closing CTA */}
      <article id="how-it-works" className="seo-section-wrap" aria-label="About Sacé Safe Café Camera">
        <div className="sace-container seo-container">
          <header className="seo-intro">
            <span className="seo-eyebrow">FREE · ZERO INSTALL · PEER-TO-PEER</span>
            <h2 className="seo-h1">
              Safe Café Camera — Watch Your Laptop Safely From Your Phone
            </h2>
            <p className="seo-lead">
              Working from a café, library, or coworking space and need a quick restroom or coffee
              break? <strong>Sacé</strong> turns your laptop webcam into a private live security
              camera you can monitor directly from your phone via an instant QR code.
            </p>
          </header>

          <section className="seo-block" aria-labelledby="how-it-works-heading">
            <h2 id="how-it-works-heading" className="seo-h2">
              How Safe Café Camera Works in 3 Steps
            </h2>
            <div className="seo-steps-grid">
              <div className="seo-card">
                <span className="seo-step-num">01</span>
                <h3>Start Safe Camera on Your Laptop</h3>
                <p>
                  Open <strong>sace.site</strong> on your laptop, click{' '}
                  <strong>Start Safe Camera</strong>, and grant webcam access to generate a unique
                  private QR code.
                </p>
              </div>
              <div className="seo-card">
                <span className="seo-step-num">02</span>
                <h3>Scan the QR Code with Your Phone</h3>
                <p>
                  Scan the cyan QR code with your phone&apos;s camera or our{' '}
                  <Link to="/scan" className="seo-inline-link">
                    built-in QR scanner
                  </Link>
                  . Your live laptop view starts immediately—no app install or login needed.
                </p>
              </div>
              <div className="seo-card">
                <span className="seo-step-num">03</span>
                <h3>Turn On Blank Screen &amp; Step Away</h3>
                <p>
                  Tap <strong>Open blank screen</strong> so your laptop looks dark and asleep on the
                  desk while keeping live peer-to-peer monitoring active on your phone.
                </p>
              </div>
            </div>
          </section>

          <section className="seo-block" aria-labelledby="why-sace-heading">
            <h2 id="why-sace-heading" className="seo-h2">
              Built for Café Privacy &amp; Instant Peace of Mind
            </h2>
            <div className="seo-features-grid">
              <div className="seo-card">
                <ShieldCheck size={22} color="#4ce0e8" />
                <h3>100% Peer-to-Peer WebRTC</h3>
                <p>
                  Video streams directly between your devices. Zero footage is recorded, stored, or
                  saved on external servers.
                </p>
              </div>
              <div className="seo-card">
                <MonitorOff size={22} color="#4ce0e8" />
                <h3>Discreet Blank Screen Mode</h3>
                <p>
                  Hides your open work behind a matte black display with Wake Lock enabled—press{' '}
                  <code>Esc</code> when you return.
                </p>
              </div>
              <div className="seo-card">
                <Wifi size={22} color="#4ce0e8" />
                <h3>Local LAN First, Mobile Ready</h3>
                <p>
                  Uses direct Local LAN over café Wi-Fi for ultra-low latency, and supports zoom,
                  audio, snapshots, and auto-reconnect on iOS and Android.
                </p>
              </div>
              <div className="seo-card">
                <Lock size={22} color="#4ce0e8" />
                <h3>Private Cryptographic Rooms</h3>
                <p>
                  Every QR session uses a fresh random room ID that expires the moment you click{' '}
                  <strong>Disconnect</strong>.
                </p>
              </div>
            </div>
          </section>

          <section className="seo-block" aria-labelledby="faq-heading">
            <h2 id="faq-heading" className="seo-h2">
              Frequently Asked Questions
            </h2>
            <div className="seo-faq-list">
              {FAQ_ITEMS.map((item) => (
                <details key={item.q} className="seo-faq-item">
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </section>

          <section className="seo-closing-cta" aria-label="Get started with Sacé">
            <div className="seo-closing-copy">
              <h2>Ready to step away safely?</h2>
              <p>Turn your laptop webcam into a private café monitor in seconds—free, zero install.</p>
            </div>
            <div className="seo-closing-actions">
              <button
                type="button"
                className="sace-btn sace-btn-primary"
                onClick={() => history.push('/permission')}
              >
                <Camera size={18} strokeWidth={2.2} />
                <span>Start Safe Camera</span>
              </button>
              <Link to="/scan" className="sace-btn sace-btn-secondary">
                <QrCode size={16} />
                <span>Scan QR</span>
              </Link>
            </div>
          </section>
        </div>
      </article>

      <Footer />
    </div>
  );
}
