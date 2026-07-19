// ============================================================
// Lucid — Idle Timer Hook
// Auto-hides UI after a period of inactivity
// ============================================================

'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { IDLE_TIMEOUT_MS } from '@/lib/constants';

/**
 * Tracks user activity (mouse, keyboard, touch) and reports
 * whether the user is "idle" (no interaction for `timeoutMs`).
 */
export function useIdleTimer(timeoutMs: number = IDLE_TIMEOUT_MS) {
  const [isIdle, setIsIdle] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resetTimer = useCallback(() => {
    setIsIdle(false);

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    timerRef.current = setTimeout(() => {
      setIsIdle(true);
    }, timeoutMs);
  }, [timeoutMs]);

  useEffect(() => {
    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'wheel'];

    // Start the timer on mount
    resetTimer();

    for (const event of events) {
      window.addEventListener(event, resetTimer, { passive: true });
    }

    return () => {
      for (const event of events) {
        window.removeEventListener(event, resetTimer);
      }
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [resetTimer]);

  /** Force UI to show (e.g., when interacting with toolbar) */
  const wake = useCallback(() => {
    setIsIdle(false);
    resetTimer();
  }, [resetTimer]);

  return { isIdle, wake };
}
