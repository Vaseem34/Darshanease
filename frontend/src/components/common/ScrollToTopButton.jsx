import React, { useEffect, useState } from 'react';
import { Button } from 'react-bootstrap';

const ScrollToTopButton = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 340);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <Button
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className="btn-maroon de-scroll-top-btn shadow-lg rounded-circle"
      aria-label="Scroll to top"
      title="Back to top"
    >
      <i className="bi bi-arrow-up fs-5" />
    </Button>
  );
};

export default ScrollToTopButton;
