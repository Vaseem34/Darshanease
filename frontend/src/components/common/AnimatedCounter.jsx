import React, { useEffect, useRef, useState } from 'react';

const AnimatedCounter = ({ target = 0, suffix = '', duration = 900 }) => {
  const [display, setDisplay] = useState(0);
  const startedRef = useRef(false);

  useEffect(() => {
    const numericTarget = Number(target) || 0;
    if (numericTarget === 0) {
      setDisplay(0);
      return undefined;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(numericTarget);
      return undefined;
    }

    startedRef.current = true;
    const startTime = performance.now();
    let rafId = null;

    const animate = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(eased * numericTarget));
      if (t < 1) {
        rafId = requestAnimationFrame(animate);
      }
    };

    rafId = requestAnimationFrame(animate);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [target, duration]);

  return (
    <span>
      {display}
      {suffix}
    </span>
  );
};

export default AnimatedCounter;
