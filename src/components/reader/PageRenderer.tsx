// ============================================================
// Lucid — Page Renderer
// Single PDF page with annotation canvas overlay (forwardRef)
// ============================================================

'use client';

import React, { forwardRef } from 'react';
import { Page } from 'react-pdf';
import AnnotationCanvas from './AnnotationCanvas';
import type { ToolType, Point, Stroke } from '@/types';
import styles from './PageRenderer.module.css';

interface PageRendererProps {
  pageNumber: number;
  width: number;
  height: number;
  strokes: Stroke[];
  activeTool: ToolType;
  activeColor: string;
  activeLineWidth: number;
  isDrawing: boolean;
  currentPoints: Point[];
  onStartStroke: (point: Point) => void;
  onContinueStroke: (point: Point) => void;
  onEndStroke: () => void;
}

const PageRenderer = forwardRef<HTMLDivElement, PageRendererProps>(
  function PageRenderer(
    {
      pageNumber,
      width,
      height,
      strokes,
      activeTool,
      activeColor,
      activeLineWidth,
      isDrawing,
      currentPoints,
      onStartStroke,
      onContinueStroke,
      onEndStroke,
    },
    ref
  ) {
    return (
      <div ref={ref} className={styles.page} data-page={pageNumber}>
        <Page
          pageNumber={pageNumber}
          width={width}
          renderTextLayer={false}
          renderAnnotationLayer={false}
        />
        <AnnotationCanvas
          width={Math.floor(width * 2)}
          height={Math.floor(height * 2)}
          strokes={strokes}
          activeTool={activeTool}
          activeColor={activeColor}
          activeLineWidth={activeLineWidth}
          isDrawing={isDrawing}
          currentPoints={currentPoints}
          onStartStroke={onStartStroke}
          onContinueStroke={onContinueStroke}
          onEndStroke={onEndStroke}
        />
      </div>
    );
  }
);

export default PageRenderer;
