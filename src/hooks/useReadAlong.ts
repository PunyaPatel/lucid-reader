import { useState, useCallback, useEffect, useRef } from 'react';

export function useReadAlong(onPageEnd?: () => void) {
  const [isReading, setIsReading] = useState(false);
  const [readSpeed, setReadSpeed] = useState(0.9);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const currentSpansRef = useRef<HTMLElement[]>([]);
  const clickListenersRef = useRef<Array<{span: HTMLElement, listener: () => void}>>([]);
  const isCancelledRef = useRef<boolean>(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      synthRef.current = window.speechSynthesis;
    }
    return () => {
      if (synthRef.current) {
        synthRef.current.cancel();
      }
    };
  }, []);

  const stopReading = useCallback(() => {
    isCancelledRef.current = true;
    if (synthRef.current) {
      synthRef.current.cancel();
    }
    setIsReading(false);
    // Clear all highlights and listeners
    currentSpansRef.current.forEach(span => {
      span.classList.remove('reading-highlight');
    });
    
    clickListenersRef.current.forEach(({listener}) => {
      listener();
    });
    
    currentSpansRef.current = [];
    clickListenersRef.current = [];
  }, []);

  const startReading = useCallback((currentPage: number, viewMode: 'single' | 'double', startCharIndex: number = 0) => {
    if (!synthRef.current) return;
    
    stopReading(); // Ensure any previous reading is stopped

    // 1. Gather all text spans on the currently visible pages
    const selectors = viewMode === 'single'
      ? `[data-page="${currentPage}"] .react-pdf__Page__textContent`
      : `[data-page="${currentPage}"] .react-pdf__Page__textContent, [data-page="${currentPage + 1}"] .react-pdf__Page__textContent`;
      
    const textLayers = document.querySelectorAll(selectors);
    if (textLayers.length === 0) return;

    const allSpans: HTMLElement[] = [];
    let fullText = '';
    const spanCharIndices: { span: HTMLElement; startIndex: number; endIndex: number }[] = [];

    textLayers.forEach(layer => {
      const spans = layer.querySelectorAll('span');
      spans.forEach(span => {
        const text = span.textContent || '';
        if (text.trim() === '') return;
        
        allSpans.push(span as HTMLElement);
        
        const startIndex = fullText.length;
        fullText += text + ' ';
        const endIndex = fullText.length - 1; // excluding the space

        spanCharIndices.push({ span: span as HTMLElement, startIndex, endIndex });
      });
    });

    currentSpansRef.current = allSpans;

    if (fullText.trim() === '') return;

    // Attach click listeners for skipping
    clickListenersRef.current = spanCharIndices.map((info) => {
      const listener = (e: Event) => {
        e.stopPropagation();
        e.preventDefault();
        // Restart reading from this span's start index
        startReading(currentPage, viewMode, info.startIndex);
      };
      
      // react-pageflip uses mousedown/pointerdown to trigger flips, so we must stop those too
      const stopProp = (e: Event) => {
        e.stopPropagation();
      };
      
      info.span.addEventListener('click', listener);
      info.span.addEventListener('pointerdown', stopProp);
      info.span.addEventListener('mousedown', stopProp);
      
      return { 
        span: info.span, 
        listener: () => {
          info.span.removeEventListener('click', listener);
          info.span.removeEventListener('pointerdown', stopProp);
          info.span.removeEventListener('mousedown', stopProp);
        } 
      };
    });

    // 2. Setup Speech Synthesis Utterance
    const textToSpeak = fullText.substring(startCharIndex);
    if (!textToSpeak.trim()) return;
    
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    // Use a fresh ref value for speed so it's always current
    utterance.rate = readSpeed;

    let currentSpanIndex = -1;

    utterance.onboundary = (event) => {
      if (event.name !== 'word') return;
      
      const charIndex = event.charIndex + startCharIndex;

      // Find the span that contains this charIndex
      const matchingSpanIndex = spanCharIndices.findIndex(
        (info) => charIndex >= info.startIndex && charIndex <= info.endIndex
      );

      if (matchingSpanIndex !== -1) {
        // Remove highlight from previous span
        if (currentSpanIndex >= 0 && currentSpanIndex < allSpans.length) {
          allSpans[currentSpanIndex].classList.remove('reading-highlight');
        }
        
        // Highlight new span
        currentSpanIndex = matchingSpanIndex;
        allSpans[currentSpanIndex].classList.add('reading-highlight');
      }
    };

    utterance.onend = () => {
      setIsReading(false);
      // Clear final highlight
      if (currentSpanIndex >= 0 && currentSpanIndex < allSpans.length) {
        allSpans[currentSpanIndex].classList.remove('reading-highlight');
      }
      
      if (!isCancelledRef.current && onPageEnd) {
        // Natural end of page, trigger flip
        onPageEnd();
      }
    };

    utterance.onerror = (e) => {
      console.error('Speech synthesis error:', e);
      stopReading();
    };

    isCancelledRef.current = false;
    setIsReading(true);
    synthRef.current.speak(utterance);

  }, [stopReading, readSpeed, onPageEnd]);

  const toggleReading = useCallback((currentPage: number, viewMode: 'single' | 'double') => {
    if (isReading) {
      stopReading();
    } else {
      startReading(currentPage, viewMode);
    }
  }, [isReading, startReading, stopReading]);

  return {
    isReading,
    readSpeed,
    setReadSpeed,
    toggleReading,
    startReading,
    stopReading
  };
}
