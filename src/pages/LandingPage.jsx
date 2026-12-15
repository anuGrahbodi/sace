import React, { useEffect } from 'react';
import { Link, useHistory } from 'react-router-dom';
import { Camera, ChevronRight, QrCode, ScanLine, Smartphone } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import Footer from '../components/Footer';
import { CafeDemoIllustration, LaptopFrame, PhoneFrame } from '../components/DeviceFrames';
import { useBroadcasterSession } from '../context/BroadcasterSessionContext';

export default function LandingPage() {
  const history = useHistory();
  const { stopSession } = useBroadcasterSession();

  useEffect(() => {
    stopSession();
  }, [stopSession]);

  return (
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
            <h1 className="mobile-hero-title">Watch your laptop safely from afar</h1>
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
  );
}
