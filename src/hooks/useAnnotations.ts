// ============================================================
// Lucid — Annotation State Hook
// State machine for drawing tools, colors, and stroke recording
// ============================================================

'use client';

import { useState, useCallback, useRef } from 'react';
import type { ToolType, Stroke, Point } from '@/types';
import { DEFAULT_LINE_WIDTHS, HIGHLIGHTER_COLORS, INK_COLORS } from '@/lib/constants';
import { generateStrokeId } from '@/lib/annotations';

export function useAnnotations() {
  const [activeTool, setActiveTool] = useState<ToolType>('cursor');
  const [activeColor, setActiveColor] = useState<string>(HIGHLIGHTER_COLORS[0].hex);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawingPageNum, setDrawingPageNum] = useState<number | null>(null);
  const [eraserSize, setEraserSize] = useState<number>(DEFAULT_LINE_WIDTHS.eraser);
  
  // Per-page stroke histories: Map<pageNumber, Stroke[]>
  const [pageStrokes, setPageStrokes] = useState<Map<number, Stroke[]>>(new Map());
  const [undoStack, setUndoStack] = useState<Map<number, Stroke[]>>(new Map());
  
  // Current in-progress stroke points
  const currentPointsRef = useRef<Point[]>([]);

  /** Get strokes for a specific page */
  const getStrokesForPage = useCallback((pageNumber: number): Stroke[] => {
    return pageStrokes.get(pageNumber) ?? [];
  }, [pageStrokes]);

  /** Set strokes for a specific page (used when loading from DB) */
  const setStrokesForPage = useCallback((pageNumber: number, strokes: Stroke[]) => {
    setPageStrokes(prev => {
      const next = new Map(prev);
      next.set(pageNumber, strokes);
      return next;
    });
  }, []);

  /** Switch tool and auto-select an appropriate default color */
  const switchTool = useCallback((tool: ToolType) => {
    setActiveTool(tool);
    if (tool === 'highlighter') {
      setActiveColor(HIGHLIGHTER_COLORS[0].hex);
    } else if (tool === 'pen') {
      setActiveColor(INK_COLORS[0].hex);
    }
  }, []);

  /** Start a new stroke */
  const startStroke = useCallback((pageNumber: number, point: Point) => {
    if (activeTool === 'cursor') return;
    setIsDrawing(true);
    setDrawingPageNum(pageNumber);
    currentPointsRef.current = [point];
  }, [activeTool]);

  /** Continue the current stroke */
  const continueStroke = useCallback((pageNumber: number, point: Point) => {
    if (!isDrawing || drawingPageNum !== pageNumber) return;
    currentPointsRef.current.push(point);
  }, [isDrawing, drawingPageNum]);

  /** End the current stroke and commit it */
  const endStroke = useCallback((pageNumber: number): Stroke | null => {
    if (!isDrawing || drawingPageNum !== pageNumber || currentPointsRef.current.length < 2) {
      setIsDrawing(false);
      setDrawingPageNum(null);
      currentPointsRef.current = [];
      return null;
    }

    const stroke: Stroke = {
      id: generateStrokeId(),
      tool: activeTool,
      color: activeColor,
      lineWidth: activeTool === 'eraser' ? eraserSize : DEFAULT_LINE_WIDTHS[activeTool],
      points: [...currentPointsRef.current],
      timestamp: Date.now(),
    };

    setPageStrokes(prev => {
      const next = new Map(prev);
      const existing = next.get(pageNumber) ?? [];
      next.set(pageNumber, [...existing, stroke]);
      return next;
    });

    // Clear redo stack on new stroke
    setUndoStack(prev => {
      const next = new Map(prev);
      next.set(pageNumber, []);
      return next;
    });

    setIsDrawing(false);
    currentPointsRef.current = [];

    return stroke;
  }, [isDrawing, drawingPageNum, activeTool, activeColor, eraserSize]);

  /** Undo the last stroke on a page */
  const undo = useCallback((pageNumber: number) => {
    setPageStrokes(prev => {
      const next = new Map(prev);
      const strokes = [...(next.get(pageNumber) ?? [])];
      if (strokes.length === 0) return prev;

      const removed = strokes.pop()!;
      next.set(pageNumber, strokes);

      // Push to undo stack
      setUndoStack(uPrev => {
        const uNext = new Map(uPrev);
        const stack = uNext.get(pageNumber) ?? [];
        uNext.set(pageNumber, [...stack, removed]);
        return uNext;
      });

      return next;
    });
  }, []);

  /** Redo the last undone stroke on a page */
  const redo = useCallback((pageNumber: number) => {
    setUndoStack(prev => {
      const next = new Map(prev);
      const stack = [...(next.get(pageNumber) ?? [])];
      if (stack.length === 0) return prev;

      const restored = stack.pop()!;
      next.set(pageNumber, stack);

      // Push back to strokes
      setPageStrokes(sPrev => {
        const sNext = new Map(sPrev);
        const strokes = sNext.get(pageNumber) ?? [];
        sNext.set(pageNumber, [...strokes, restored]);
        return sNext;
      });

      return next;
    });
  }, []);

  /** Get current in-progress points (for live rendering) */
  const getCurrentPoints = useCallback((): Point[] => {
    return currentPointsRef.current;
  }, []);

  return {
    // State
    activeTool,
    activeColor,
    isDrawing,
    drawingPageNum,
    eraserSize,

    // Getters
    getStrokesForPage,
    getCurrentPoints,

    // Setters
    setActiveTool: switchTool,
    setActiveColor,
    setEraserSize,
    setStrokesForPage,

    // Drawing lifecycle
    startStroke,
    continueStroke,
    endStroke,

    // History
    undo,
    redo,
  };
}
