import React, { useEffect, useState } from 'react';

const SplashLoader = () => {
  const [phase, setPhase] = useState(() => {
    if (typeof window === 'undefined') return 'done';
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'done';
    return 'visible';
  });

  useEffect(() => {
    if (phase === 'done') return undefined;
    const fadeTimer = setTimeout(() => setPhase('fading'), 1050);
    const doneTimer = setTimeout(() => setPhase('done'), 1550);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [phase]);

  if (phase === 'done') return null;

  return (
    <div
      className={`de-splash-overlay ${phase === 'fading' ? 'de-splash-fadeout' : ''}`}
      role="status"
      aria-label="Loading DarshanEase"
    >
      <div className="de-splash-content text-center">
        <div className="de-mandala-wrapper mx-auto mb-3">
          <svg viewBox="0 0 120 120" className="de-mandala-outer">
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke="rgba(255, 213, 128, 0.55)"
              strokeWidth="2"
              strokeDasharray="8 6"
            />
            <polygon
              points="60,8 73,43 110,43 80,66 91,102 60,80 29,102 40,66 10,43 47,43"
              fill="none"
              stroke="#f57c00"
              strokeWidth="1.8"
            />
          </svg>
          <svg viewBox="0 0 120 120" className="de-mandala-inner">
            <circle
              cx="60"
              cy="60"
              r="34"
              fill="none"
              stroke="#ffd580"
              strokeWidth="2"
              strokeDasharray="4 5"
            />
          </svg>
          <div className="de-mandala-core">
            <i className="bi bi-brightness-high-fill" />
          </div>
        </div>

        <h1 className="font-display fw-bold text-light mb-1 de-splash-title">DarshanEase</h1>
        <p className="small text-warning mb-3 opacity-90">
          Preparing Sacred Temples &amp; Darshan Passes...
        </p>

        <div className="de-splash-bar mx-auto">
          <div className="de-splash-bar-fill" />
        </div>
      </div>
    </div>
  );
};

export default SplashLoader;
