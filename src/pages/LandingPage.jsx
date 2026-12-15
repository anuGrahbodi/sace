import React, { useEffect } from 'react';
import { Link, useHistory } from 'react-router-dom';
import {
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
import { CafeDemoIllustration, LaptopFrame, PhoneFrame } from '../components/DeviceFrames';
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
      {/* Above the Fold (100dvh): 100% faithful to mockup-app/1.jpg on Desktop & Scanning-First on Mobile */}
      <div className="sace-page landing-page-root">
        <BrandLogo
          rightSlot={
            <Link to="/scan" className="header-pill-btn desktop-only-inline">
              <ScanLine size={16} />
              <span>Scan QR</span>
            </Link>
          }
        />

        <main className="sace-stage-wrap">
          {/* Desktop View (> 768px): 100% faithful to mockup-app/1.jpg */}
          <section
            className="sace-card landing-desktop-view"
            aria-label="Sacé Safe Café Camera Overview"
          >
            <div className="landing-top-row">
              <div className="devices-pair-wrap">
                <div className="devices-connector-arch" aria-hidden="true" />

                <LaptopFrame caption="ur laptop camera">
                  <CafeDemoIllustration />
                </LaptopFrame>

                <PhoneFrame caption="u on the toilet with ur phone">
                  <div className="phone-preview-window">
                    <CafeDemoIllustration />
                  </div>
                </PhoneFrame>
              </div>

              <p className="landing-copy">
                <strong>watch</strong> on ur <strong>phone</strong> to keep your{' '}
                <strong>laptop</strong> on the desk <strong>safe</strong> while u go the{' '}
                <strong>toilet</strong> or else for a <strong>moment</strong>
              </p>
            </div>

            <div className="landing-cta-wrap">
              <button
                type="button"
                className="sace-btn sace-btn-cyan start-cam-btn"
                onClick={() => history.push('/permission')}
              >
                <ChevronRight size={24} strokeWidth={3} />
                <span>Start Safe Camera</span>
              </button>
            </div>
          </section>

          {/* Mobile View (<= 768px): Scanning-First 1-screen hero in the thumb zone */}
          <section
            className="sace-card landing-mobile-view"
            aria-label="Scan Laptop QR Code"
          >
            <div className="mobile-hero-visual" aria-hidden="true">
              <div className="mobile-visual-tile mobile-visual-tile--qr">
                <QrCode size={34} strokeWidth={2.1} />
                <span>Laptop QR</span>
              </div>
              <ChevronRight size={22} className="mobile-visual-arrow" />
              <div className="mobile-visual-tile mobile-visual-tile--phone">
                <Smartphone size={34} strokeWidth={2.1} />
                <span>Watch Live</span>
              </div>
            </div>

            <div className="mobile-hero-copy">
              <h2 className="mobile-hero-title">Watch your laptop safely from afar</h2>
              <p className="mobile-hero-desc">
                Point your phone at the <strong>cyan QR code</strong> on your laptop to watch live
                while you step away.
              </p>
            </div>

            <div className="mobile-hero-actions">
              <button
                type="button"
                className="sace-btn sace-btn-cyan mobile-primary-scan-btn"
                onClick={() => history.push('/scan')}
              >
                <ScanLine size={22} strokeWidth={2.4} />
                <span>Scan Laptop QR</span>
              </button>

              <button
                type="button"
                className="mobile-secondary-cam-btn"
                onClick={() => history.push('/permission')}
              >
                <Camera size={16} />
                <span>Or use this phone as camera</span>
              </button>
            </div>
          </section>
        </main>

        <Footer />
      </div>

      {/* Below the Fold: Semantic SEO Guide, How It Works, Privacy, & FAQ */}
      <article className="seo-section-wrap" aria-label="About Sacé Safe Café Camera">
        <div className="seo-container">
          <header className="seo-intro">
            <span className="seo-eyebrow">FREE • ZERO INSTALL • PEER-TO-PEER</span>
            <h1 className="seo-h1">
              Safe Café Camera — Watch Your Laptop Safely From Your Phone
            </h1>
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
                <ShieldCheck size={22} color="#5ce1e6" />
                <h3>100% Peer-to-Peer WebRTC</h3>
                <p>
                  Video streams directly between your devices. Zero footage is recorded, stored, or
                  saved on external servers.
                </p>
              </div>
              <div className="seo-card">
                <MonitorOff size={22} color="#5ce1e6" />
                <h3>Discreet Blank Screen Mode</h3>
                <p>
                  Hides your open work behind a matte black display with Wake Lock enabled—press{' '}
                  <code>Esc</code> when you return.
                </p>
              </div>
              <div className="seo-card">
                <Wifi size={22} color="#5ce1e6" />
                <h3>Local LAN First, Mobile Ready</h3>
                <p>
                  Uses direct Local LAN over café Wi-Fi for ultra-low latency, and supports zoom,
                  audio, snapshots, and auto-reconnect on iOS and Android.
                </p>
              </div>
              <div className="seo-card">
                <Lock size={22} color="#5ce1e6" />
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
        </div>
      </article>
    </div>
  );
}
