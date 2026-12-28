import React, { useEffect, useState } from 'react';
import { SonaraLogo } from '../components/SonaraLogo';
import { APP_TAGLINE } from '../config/version';

interface SplashScreenProps {
  onDone: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onDone }) => {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const t1 = window.setTimeout(() => setExiting(true), 1450);
    const t2 = window.setTimeout(() => onDone(), 1920);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [onDone]);

  const handleSkip = () => {
    setExiting(true);
    window.setTimeout(() => onDone(), 300);
  };

  return (
    <div
      className={`splash-screen ${exiting ? 'exiting' : ''}`}
      onClick={handleSkip}
      role="button"
      tabIndex={0}
      aria-label="Enter SONARA"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') handleSkip();
      }}
    >
      <img src="/assets/splash-hero.webp" alt="" className="splash-bg" />
      <div className="splash-scrim" />
      <div className="splash-content">
        <SonaraLogo size={136} animated />
        <div className="splash-tagline" style={{ marginTop: 6 }}>{APP_TAGLINE}</div>
      </div>
      <button type="button" className="splash-cta" onClick={handleSkip}>
        Tap to listen
      </button>
    </div>
  );
};
