'use client';

import { useEffect, useState } from 'react';
import styles from './FocusOverlay.module.css';

export default function FocusOverlay() {
  const [mouseY, setMouseY] = useState(window.innerHeight / 2);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMouseY(e.clientY);
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const rulerHeight = 120; // Height of the focused line

  return (
    <div
      className={styles.focusOverlay}
      style={{
        maskImage: `linear-gradient(to bottom, 
          black 0%, 
          black ${mouseY - rulerHeight / 2}px, 
          transparent ${mouseY - rulerHeight / 2}px, 
          transparent ${mouseY + rulerHeight / 2}px, 
          black ${mouseY + rulerHeight / 2}px, 
          black 100%
        )`,
        WebkitMaskImage: `linear-gradient(to bottom, 
          black 0%, 
          black ${mouseY - rulerHeight / 2}px, 
          transparent ${mouseY - rulerHeight / 2}px, 
          transparent ${mouseY + rulerHeight / 2}px, 
          black ${mouseY + rulerHeight / 2}px, 
          black 100%
        )`
      }}
    />
  );
}
