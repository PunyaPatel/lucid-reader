// ============================================================
// Lucid — Reader Shell
// Orchestrator: brings together FlipBook, Toolbar, Sidebar, AI
// ============================================================

'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import dynamic from 'next/dynamic';
import { useIdleTimer } from '@/hooks/useIdleTimer';
import { useAnnotations } from '@/hooks/useAnnotations';
import { usePdfLoader } from '@/hooks/usePdfLoader';
import GlassToolbar from '@/components/ui/GlassToolbar';
import Sidebar from '@/components/ui/Sidebar';
import FocusOverlay from './FocusOverlay';
import { DEFAULT_LINE_WIDTHS, SAVE_DEBOUNCE_MS, IDLE_TIMEOUT_MS } from '@/lib/constants';
import { saveAnnotations, getAnnotations } from '@/lib/db';
import { useReadAlong } from '@/hooks/useReadAlong';
import { serializeStrokes } from '@/lib/annotations';
import type { Book, ToolType } from '@/types';
import type { IngestionStatus } from '@/types/ai';
import styles from './ReaderShell.module.css';

// Dynamic import FlipBook to avoid SSR
const FlipBook = dynamic(
  () => import('./FlipBook'),
  { ssr: false }
);

// Dynamic import AiChatPanel to avoid SSR (uses browser-only APIs)
const AiChatPanel = dynamic(
  () => import('@/components/ai/AiChatPanel'),
  { ssr: false }
);

interface ReaderShellProps {
  book: Book;
}

export default function ReaderShell({ book }: ReaderShellProps) {
  const { pdfUrl, isLoading: pdfLoading, error: pdfError } = usePdfLoader(book.fileBlob);
  const { isIdle, wake } = useIdleTimer(IDLE_TIMEOUT_MS);
  const annotations = useAnnotations();

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(book.pageCount || 0);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // ── AI Ingestion State ─────────────────────────────────
  const [ingestionStatus, setIngestionStatus] = useState<IngestionStatus>({
    bookId: book.id,
    status: 'idle',
    totalChunks: 0,
    processedChunks: 0,
  });
  const ingestionTriggered = useRef(false);

  // ── View Mode ──────────────────────────────────────────
  const [viewMode, setViewMode] = useState<'single' | 'double'>('double');
  
  // ── Responsive View Mode ───────────────────────────────
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setViewMode('single');
      } else {
        setViewMode('double');
      }
    };
    
    // Initial check
    handleResize();
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleViewModeToggle = useCallback(() => {
    setViewMode(prev => prev === 'double' ? 'single' : 'double');
  }, []);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadedPagesRef = useRef<Set<number>>(new Set());
  const flipBookRef = useRef<any>(null);

  // ── Pinch to zoom ──────────────────────────────────────
  const [zoom, setZoom] = useState(1);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 0.5, y: 0.5 });
  const currentZoomRef = useRef(1);
  const initialPinchDist = useRef<number | null>(null);
  const initialZoom = useRef<number>(1);

  // ── Read Along ─────────────────────────────────────────
  const { startReading, stopReading, isReading, readSpeed, setReadSpeed } = useReadAlong(() => {
    // When natural reading finishes on a page, automatically flip to the next page
    if (flipBookRef.current) {
      flipBookRef.current.flipNext();
    }
  });
  
  // (Reading is now triggered synchronously in user interaction handlers to satisfy browser autoplay policies)
  const handleToolChange = useCallback((tool: ToolType) => {
    annotations.setActiveTool(tool);
    if (tool === 'read') {
      // Small timeout to allow state to settle, but we initialize a silent speech utterance synchronously
      // to unlock speech synthesis in the browser immediately.
      const unlockUtterance = new SpeechSynthesisUtterance('');
      window.speechSynthesis.speak(unlockUtterance);
      
      setTimeout(() => {
        startReading(currentPage, viewMode);
      }, 50);
    } else {
      stopReading();
    }
  }, [annotations, currentPage, viewMode, startReading, stopReading]);

  // (Removed the second useEffect that tracks currentPage since we merged it into the first one to avoid duplicate reads and handle the delay)
  
  // ── Pinch to zoom ──────────────────────────────────────
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey) {
        e.preventDefault();
        setZoomOrigin({
          x: e.clientX / window.innerWidth,
          y: e.clientY / window.innerHeight,
        });
        setZoom(prev => {
          const delta = -e.deltaY * 0.01;
          const next = Math.min(Math.max(0.5, prev + delta), 4);
          currentZoomRef.current = next;
          return next;
        });
      }
    };
    
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        initialPinchDist.current = Math.sqrt(dx * dx + dy * dy);
        initialZoom.current = currentZoomRef.current;

        const centerX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const centerY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        setZoomOrigin({
          x: centerX / window.innerWidth,
          y: centerY / window.innerHeight,
        });
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && initialPinchDist.current) {
        e.preventDefault();
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const scale = dist / initialPinchDist.current;
        const next = Math.min(Math.max(0.5, initialZoom.current * scale), 4);
        
        currentZoomRef.current = next;
        setZoom(next);
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        initialPinchDist.current = null;
      }
    };
    
    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('touchstart', handleTouchStart, { passive: false });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd);
    
    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, []);

  // ── AI: Trigger book ingestion on load ─────────────────
  useEffect(() => {
    if (ingestionTriggered.current || !book.fileBlob) return;
    ingestionTriggered.current = true;

    const ingestBook = async () => {
      try {
        setIngestionStatus((prev) => ({ ...prev, status: 'extracting' }));

        const res = await fetch(`/api/ai/ingest?bookId=${encodeURIComponent(book.id)}`, {
          method: 'POST',
          body: book.fileBlob,
          headers: {
            'Content-Type': book.fileBlob.type || 'application/pdf',
          },
        });

        const data = await res.json();

        if (res.ok) {
          setIngestionStatus({
            bookId: book.id,
            status: 'ready',
            totalChunks: data.totalChunks,
            processedChunks: data.totalChunks,
          });
        } else {
          setIngestionStatus((prev) => ({
            ...prev,
            status: 'error',
            error: data.error || 'Ingestion failed',
          }));
        }
      } catch (err) {
        console.error('[AI] Ingestion error:', err);
        setIngestionStatus((prev) => ({
          ...prev,
          status: 'error',
          error: 'Network error during ingestion',
        }));
      }
    };

    ingestBook();
  }, [book.id, book.fileBlob, book.fileName]);

  // ── AI: Navigate to page from citation click ───────────
  const handleAiNavigateToPage = useCallback((page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      // Flip the book to the cited page
      if (flipBookRef.current) {
        // FlipBook expects page index adjustments handled internally
        flipBookRef.current.flipToPage?.(page) ?? setCurrentPage(page);
      }
    }
  }, [totalPages]);

  // ── Load annotations for current page ──────────────────
  useEffect(() => {
    if (loadedPagesRef.current.has(currentPage)) return;

    const loadPageAnnotations = async () => {
      try {
        const strokes = await getAnnotations(book.id, currentPage);
        if (strokes.length > 0) {
          annotations.setStrokesForPage(currentPage, strokes);
        }
        loadedPagesRef.current.add(currentPage);
      } catch (err) {
        console.error('Failed to load annotations:', err);
      }
    };

    loadPageAnnotations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, book.id]);

  // ── Save annotations (debounced) ───────────────────────
  const debouncedSave = useCallback((pageNum: number) => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = setTimeout(async () => {
      try {
        const strokes = annotations.getStrokesForPage(pageNum);
        const serialized = serializeStrokes(strokes);
        await saveAnnotations(book.id, pageNum, serialized);
      } catch (err) {
        console.error('Failed to save annotations:', err);
      }
    }, SAVE_DEBOUNCE_MS);
  }, [annotations, book.id]);

  // ── Drawing lifecycle wrappers ─────────────────────────
  const handleStartStroke = useCallback((page: number, point: any) => {
    annotations.startStroke(page, point);
    wake();
  }, [annotations, wake]);

  const handleContinueStroke = useCallback((page: number, point: any) => {
    annotations.continueStroke(page, point);
  }, [annotations]);

  const handleEndStroke = useCallback((page: number) => {
    const stroke = annotations.endStroke(page);
    if (stroke) {
      debouncedSave(page);
    }
  }, [annotations, debouncedSave]);

  // ── Page change handler ────────────────────────────────
  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page);
    if (annotations.activeTool === 'read') {
      setTimeout(() => {
        startReading(page, viewMode);
      }, 50);
    }
  }, [annotations.activeTool, viewMode, startReading]);

  const handleDocumentLoad = useCallback((numPages: number) => {
    setTotalPages(numPages);
  }, []);

  // ── Undo / Redo with save ──────────────────────────────
  const handleUndo = useCallback(() => {
    annotations.undo(currentPage);
    debouncedSave(currentPage);
  }, [annotations, currentPage, debouncedSave]);

  const handleRedo = useCallback(() => {
    annotations.redo(currentPage);
    debouncedSave(currentPage);
  }, [annotations, currentPage, debouncedSave]);

  // ── Keyboard shortcuts ─────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      }

      // Arrow keys for page navigation
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        flipBookRef.current?.flipNext();
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        flipBookRef.current?.flipPrev();
      }

      // Tool shortcuts (only if no modifier keys are pressed)
      if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        const key = e.key.toLowerCase();
        if (key === 's' || key === 'v' || key === 'c') handleToolChange('cursor');
        if (key === 'h') handleToolChange('highlighter');
        if (key === 'p') handleToolChange('pen');
        if (key === 'e') handleToolChange('eraser');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentPage, totalPages, handleUndo, handleRedo, handlePageChange]);

  // ── Render ─────────────────────────────────────────────
  if (pdfLoading) {
    return (
      <div className={styles.shell}>
        <div className={styles.loadingState}>
          <div className={styles.spinner} />
          <p>Loading your book...</p>
        </div>
      </div>
    );
  }

  if (pdfError || !pdfUrl) {
    return (
      <div className={styles.shell}>
        <div className={styles.errorState}>
          <p>Failed to load PDF</p>
          <p className={styles.errorDetail}>{pdfError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.shell} id="reader-shell">
      {/* ── Sidebar Toggle ──────────────────────────────── */}
      <motion.button
        className={styles.sidebarToggle}
        onClick={() => { setSidebarOpen(true); wake(); }}
        initial={{ opacity: 0 }}
        animate={{ opacity: isIdle ? 0 : 1 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        transition={{ duration: 0.2 }}
        title="Open sidebar"
        aria-label="Open sidebar"
        id="btn-toggle-sidebar"
      >
        ☰
      </motion.button>

      {/* ── Back to Library ─────────────────────────────── */}
      <motion.a
        href="/"
        className={styles.backBtn}
        initial={{ opacity: 0 }}
        animate={{ opacity: isIdle ? 0 : 0.7 }}
        whileHover={{ opacity: 1, scale: 1.05 }}
        transition={{ duration: 0.2 }}
        title="Back to library"
        id="btn-back-library"
      >
        ← Library
      </motion.a>

      {/* ── Book Title ──────────────────────────────────── */}
      <motion.div
        className={styles.bookTitle}
        initial={{ opacity: 0 }}
        animate={{ opacity: isIdle ? 0 : 0.6 }}
        transition={{ duration: 0.3 }}
      >
        {book.title}
      </motion.div>

      {/* ── Focus Overlay ───────────────────────────────── */}
      <AnimatePresence>
        {annotations.activeTool === 'focus' && <FocusOverlay />}
      </AnimatePresence>

      {/* ── FlipBook ────────────────────────────────────── */}
      <motion.div
        style={{ scale: zoom, originX: zoomOrigin.x, originY: zoomOrigin.y }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className={styles.flipBookWrapper}
      >
        <FlipBook
          ref={flipBookRef}
          pdfUrl={pdfUrl}
          activeTool={annotations.activeTool}
          activeColor={annotations.activeColor}
          isDrawing={annotations.isDrawing}
          drawingPageNum={annotations.drawingPageNum}
          eraserSize={annotations.eraserSize}
          currentPoints={annotations.getCurrentPoints()}
          getStrokesForPage={annotations.getStrokesForPage}
          onStartStroke={handleStartStroke}
          onContinueStroke={handleContinueStroke}
          onEndStroke={handleEndStroke}
          onPageChange={handlePageChange}
          onDocumentLoad={handleDocumentLoad}
          currentPage={currentPage}
          viewMode={viewMode}
        />
      </motion.div>

      {/* ── Glass Toolbar ───────────────────────────────── */}
      <GlassToolbar
        isVisible={!isIdle}
        activeTool={annotations.activeTool}
        activeColor={annotations.activeColor}
        currentPage={currentPage}
        totalPages={totalPages}
        onToolChange={handleToolChange}
        onColorChange={annotations.setActiveColor}
        onPageChange={handlePageChange}
        onNextPage={() => flipBookRef.current?.flipNext()}
        onPrevPage={() => flipBookRef.current?.flipPrev()}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onWake={wake}
        viewMode={viewMode}
        onViewModeToggle={handleViewModeToggle}
        readSpeed={readSpeed}
        onReadSpeedChange={setReadSpeed}
        eraserSize={annotations.eraserSize}
        onEraserSizeChange={annotations.setEraserSize}
      />

      {/* ── Sidebar ─────────────────────────────────────── */}
      <Sidebar
        isVisible={sidebarOpen}
        totalPages={totalPages}
        currentPage={currentPage}
        onPageSelect={handlePageChange}
        onClose={() => setSidebarOpen(false)}
      />

      {/* ── AI Chat Panel ────────────────────────────────── */}
      <AiChatPanel
        bookId={book.id}
        bookTitle={book.title}
        ingestionStatus={ingestionStatus}
        onNavigateToPage={handleAiNavigateToPage}
      />
    </div>
  );
}
