// ============================================================
// Lucid — FlipBook Component
// react-pageflip + react-pdf integration with 3D page turning
// ============================================================

'use client';

import React, { useRef, useCallback, useState, useEffect, useMemo, forwardRef, useImperativeHandle } from 'react';
import dynamic from 'next/dynamic';
import { Document, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import type { ToolType, Point, Stroke } from '@/types';
import { DEFAULT_LINE_WIDTHS } from '@/lib/constants';
import styles from './FlipBook.module.css';

// Configure PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;

// Dynamic import of HTMLFlipBook to avoid SSR issues
const HTMLFlipBook = dynamic(
  () => import('react-pageflip').then((mod) => mod.default),
  { ssr: false }
);

// ── Inner Page (forwardRef for react-pageflip) ───────────
const FlipPage = React.forwardRef<HTMLDivElement, {
  pageNumber: number;
  width: number;
  height: number;
  strokes: Stroke[];
  activeTool: ToolType;
  activeColor: string;
  isDrawing: boolean;
  currentPoints: Point[];
  activePageNum: number;
  viewMode: 'single' | 'double';
  eraserSize: number;
  onStartStroke: (point: Point) => void;
  onContinueStroke: (point: Point) => void;
  onEndStroke: () => void;
}>(function FlipPage(props, ref) {
  // Import Page from react-pdf inline to avoid SSR
  const { Page } = require('react-pdf');
  const AnnotationCanvas = require('./AnnotationCanvas').default;

  const isActivePage = props.viewMode === 'double'
    ? (props.pageNumber === props.activePageNum || props.pageNumber === props.activePageNum + 1)
    : props.pageNumber === props.activePageNum;

  return (
    <div ref={ref} className={styles.flipPage} data-page={props.pageNumber}>
      <Page
        pageNumber={props.pageNumber}
        width={props.width}
        renderTextLayer={true}
        renderAnnotationLayer={false}
      />
      <AnnotationCanvas
        width={Math.floor(props.width * 2)}
        height={Math.floor(props.height * 2)}
        strokes={props.strokes}
        activeTool={isActivePage ? props.activeTool : 'cursor'}
        activeColor={props.activeColor}
        activeLineWidth={props.activeTool === 'eraser' ? props.eraserSize : DEFAULT_LINE_WIDTHS[props.activeTool]}
        isDrawing={isActivePage ? props.isDrawing : false}
        currentPoints={isActivePage ? props.currentPoints : []}
        onStartStroke={props.onStartStroke}
        onContinueStroke={props.onContinueStroke}
        onEndStroke={props.onEndStroke}
      />
    </div>
  );
});

// ── Main FlipBook Component ──────────────────────────────
interface FlipBookProps {
  pdfUrl: string;
  activeTool: ToolType;
  activeColor: string;
  isDrawing: boolean;
  drawingPageNum: number | null;
  eraserSize: number;
  currentPoints: Point[];
  currentPage: number;
  viewMode?: 'single' | 'double';
  getStrokesForPage: (page: number) => Stroke[];
  onStartStroke: (page: number, point: Point) => void;
  onContinueStroke: (page: number, point: Point) => void;
  onEndStroke: (page: number) => void;
  onPageChange: (page: number) => void;
  onDocumentLoad: (pages: number) => void;
}

export interface FlipBookHandle {
  flipNext: () => void;
  flipPrev: () => void;
}

const FlipBook = forwardRef<FlipBookHandle, FlipBookProps>(function FlipBook({
  pdfUrl,
  activeTool,
  activeColor,
  isDrawing,
  drawingPageNum,
  eraserSize,
  currentPoints,
  currentPage,
  viewMode = 'double',
  getStrokesForPage,
  onStartStroke,
  onContinueStroke,
  onEndStroke,
  onPageChange,
  onDocumentLoad,
}, ref) {
  const containerRef = useRef<HTMLDivElement>(null);
  const flipBookRef = useRef<any>(null);
  
  useImperativeHandle(ref, () => ({
    flipNext: () => {
      if (flipBookRef.current?.pageFlip) {
        flipBookRef.current.pageFlip().flipNext();
      }
    },
    flipPrev: () => {
      if (flipBookRef.current?.pageFlip) {
        flipBookRef.current.pageFlip().flipPrev();
      }
    }
  }));

  const [numPages, setNumPages] = useState(0);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });

  // ── Responsive Sizing ──────────────────────────────────
  useEffect(() => {
    const updateSize = () => {
      if (!containerRef.current) return;
      
      const parent = containerRef.current.parentElement;
      if (!parent) return;

      const padding = window.innerWidth < 768 ? 16 : 64;
      const availableWidth = parent.clientWidth - padding * 2;
      const availableHeight = parent.clientHeight - padding * 2;

      // Single mode wants 1 page width, double wants 2.
      const bookAspectRatio = viewMode === 'single' ? 1 / 1.3 : 2 / 1.3;

      let width = availableWidth;
      let height = width / bookAspectRatio;

      if (height > availableHeight) {
        height = availableHeight;
        width = height * bookAspectRatio;
      }

      const pageWidth = viewMode === 'single' ? Math.floor(width) : Math.floor(width / 2);
      setContainerSize({ width: pageWidth, height: Math.floor(height) });
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [viewMode]);

  // ── Load handler ───────────────────────────────────────
  const onLoadSuccess = useCallback(({ numPages: n }: { numPages: number }) => {
    setNumPages(n);
    onDocumentLoad(n);
  }, [onDocumentLoad]);

  // ── Flip handler ───────────────────────────────────────
  const onFlip = useCallback((e: any) => {
    onPageChange(e.data + 1); // pageflip is 0-indexed
  }, [onPageChange]);

  // ── Programmatic page turn ─────────────────────────────
  useEffect(() => {
    if (flipBookRef.current) {
      const flipbook = flipBookRef.current;
      if (flipbook.pageFlip) {
        // Wrap in setTimeout to ensure pageflip is fully initialized after remount
        setTimeout(() => {
          if (!flipbook.pageFlip) return;
          const currentFlipPage = flipbook.pageFlip().getCurrentPageIndex();
          const targetPage = currentPage - 1; // 0-indexed
          if (currentFlipPage !== targetPage) {
            flipbook.pageFlip().turnToPage(targetPage);
          }
        }, 50);
      }
    }
  }, [currentPage, viewMode, containerSize]);

  // ── Build pages array ──────────────────────────────────
  const pages = useMemo(() => {
    if (numPages === 0 || containerSize.width === 0) return [];

    return Array.from({ length: numPages }, (_, i) => {
      const pageNum = i + 1;
      return (
        <FlipPage
          key={pageNum}
          pageNumber={pageNum}
          width={containerSize.width}
          height={containerSize.height}
          strokes={getStrokesForPage(pageNum)}
          activeTool={activeTool}
          activeColor={activeColor}
          isDrawing={isDrawing && drawingPageNum === pageNum}
          currentPoints={drawingPageNum === pageNum ? currentPoints : []}
          activePageNum={currentPage}
          viewMode={viewMode || 'double'}
          eraserSize={eraserSize}
          onStartStroke={(pt) => onStartStroke(pageNum, pt)}
          onContinueStroke={(pt) => onContinueStroke(pageNum, pt)}
          onEndStroke={() => onEndStroke(pageNum)}
        />
      );
    });
  }, [
    numPages, containerSize, getStrokesForPage, activeTool,
    activeColor, isDrawing, drawingPageNum, currentPoints, currentPage, viewMode, eraserSize,
    onStartStroke, onContinueStroke, onEndStroke,
  ]);

  if (typeof window === 'undefined') return null;
  const HTMLFlipBook = require('react-pageflip').default;

  const bookWidth = viewMode === 'single' ? containerSize.width : containerSize.width * 2;

  return (
    <div 
      ref={containerRef} 
      className={`${styles.container} ${activeTool === 'read' ? styles.isReadingMode : ''}`} 
      style={{ maxWidth: bookWidth }}
    >
      <Document
        file={pdfUrl}
        onLoadSuccess={onLoadSuccess}
        loading={<div className={styles.loading}>Loading book...</div>}
        error={<div className={styles.error}>Failed to load PDF</div>}
      >
        {pages.length > 0 && (
          <HTMLFlipBook
            key={`${viewMode}-${containerSize.width}`}
            width={containerSize.width}
            height={containerSize.height}
            size="fixed"
            minWidth={containerSize.width}
            maxWidth={containerSize.width}
            minHeight={containerSize.height}
            maxHeight={containerSize.height}
            showCover={true}
            mobileScrollSupport={activeTool === 'cursor' || activeTool === 'read'}
            className={styles.flipbook}
            ref={flipBookRef}
            onFlip={onFlip}
            usePortrait={viewMode === 'single'}
            useMouseEvents={activeTool !== 'read'}
          >
            {pages}
          </HTMLFlipBook>
        )}
      </Document>
    </div>
  );
});

export default FlipBook;
