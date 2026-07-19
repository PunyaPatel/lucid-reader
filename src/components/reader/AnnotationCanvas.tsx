// ============================================================
// Lucid — Annotation Canvas
// Transparent HTML5 canvas overlay for drawing on PDF pages
// ============================================================

'use client';

import { useRef, useEffect, useCallback } from 'react';
import type { ToolType, Point, Stroke } from '@/types';
import { replayStrokes } from '@/lib/annotations';
import styles from './AnnotationCanvas.module.css';

interface AnnotationCanvasProps {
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

export default function AnnotationCanvas({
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
}: AnnotationCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);

  // ── Coordinate conversion ──────────────────────────────
  const getPoint = useCallback((e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
      pressure: e.pressure,
    };
  }, []);

  // ── Redraw saved strokes ───────────────────────────────
  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    replayStrokes(ctx, strokes);
  }, [strokes]);

  // ── Draw the in-progress stroke (live feedback) ────────
  const drawCurrentStroke = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || currentPoints.length < 2) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Redraw existing strokes first, then draw the active one
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    replayStrokes(ctx, strokes);

    ctx.save();

    if (activeTool === 'highlighter') {
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.4;
    } else if (activeTool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = 1;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }

    ctx.strokeStyle = activeColor;
    ctx.lineWidth = activeLineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(currentPoints[0].x, currentPoints[0].y);

    for (let i = 1; i < currentPoints.length - 1; i++) {
      const midX = (currentPoints[i].x + currentPoints[i + 1].x) / 2;
      const midY = (currentPoints[i].y + currentPoints[i + 1].y) / 2;
      ctx.quadraticCurveTo(currentPoints[i].x, currentPoints[i].y, midX, midY);
    }

    const last = currentPoints[currentPoints.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
    ctx.restore();
  }, [currentPoints, strokes, activeTool, activeColor, activeLineWidth]);

  // ── Redraw when strokes change ─────────────────────────
  useEffect(() => {
    redraw();
  }, [redraw]);

  // ── Animation loop for live drawing ────────────────────
  useEffect(() => {
    if (isDrawing) {
      const loop = () => {
        drawCurrentStroke();
        animFrameRef.current = requestAnimationFrame(loop);
      };
      animFrameRef.current = requestAnimationFrame(loop);
    } else {
      cancelAnimationFrame(animFrameRef.current);
      redraw();
    }

    return () => cancelAnimationFrame(animFrameRef.current);
  }, [isDrawing, drawCurrentStroke, redraw]);

  // ── Pointer handlers ───────────────────────────────────
  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeTool === 'cursor') return;
    e.preventDefault();
    e.stopPropagation();
    (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
    onStartStroke(getPoint(e));
  }, [activeTool, getPoint, onStartStroke]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    e.preventDefault();
    e.stopPropagation();
    onContinueStroke(getPoint(e));
  }, [isDrawing, getPoint, onContinueStroke]);

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      (e.target as HTMLCanvasElement).releasePointerCapture(e.pointerId);
    } catch (err) {}
    onEndStroke();
  }, [isDrawing, onEndStroke]);

  return (
    <canvas
      ref={canvasRef}
      className={styles.canvas}
      width={width}
      height={height}
      style={{
        cursor: activeTool === 'cursor' ? 'default' : 'crosshair',
        pointerEvents: activeTool === 'cursor' ? 'none' : 'auto',
        mixBlendMode: 'multiply'
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onPointerCancel={handlePointerUp}
    />
  );
}
