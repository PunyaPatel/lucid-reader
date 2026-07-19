// ============================================================
// Lucid — Annotation Stroke Serialization Utilities
// ============================================================

import type { Stroke, ToolType } from '@/types';

/**
 * Replays an array of strokes onto a canvas 2D context.
 * Correctly handles highlighter (multiply blend) vs ink (source-over).
 */
export function replayStrokes(
  ctx: CanvasRenderingContext2D,
  strokes: Stroke[],
  scale: number = 1
): void {
  for (const stroke of strokes) {
    if (stroke.points.length < 2) continue;

    ctx.save();

    // Set blend mode based on tool
    if (stroke.tool === 'highlighter') {
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.5;
    } else if (stroke.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = 1;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }

    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.lineWidth * scale;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(stroke.points[0].x * scale, stroke.points[0].y * scale);

    // Use quadratic curves for smoothness
    for (let i = 1; i < stroke.points.length - 1; i++) {
      const midX = (stroke.points[i].x + stroke.points[i + 1].x) / 2;
      const midY = (stroke.points[i].y + stroke.points[i + 1].y) / 2;
      ctx.quadraticCurveTo(
        stroke.points[i].x * scale,
        stroke.points[i].y * scale,
        midX * scale,
        midY * scale
      );
    }

    // Draw to the last point
    const last = stroke.points[stroke.points.length - 1];
    ctx.lineTo(last.x * scale, last.y * scale);
    ctx.stroke();

    ctx.restore();
  }
}

/**
 * Serializes strokes to a JSON-safe format.
 * (Currently a pass-through since our types are already JSON-safe,
 *  but exists as a hook for future compression/optimization.)
 */
export function serializeStrokes(strokes: Stroke[]): Stroke[] {
  return strokes.map(stroke => ({
    ...stroke,
    // Trim precision to save space
    points: stroke.points.map(p => ({
      x: Math.round(p.x * 100) / 100,
      y: Math.round(p.y * 100) / 100,
      ...(p.pressure !== undefined ? { pressure: Math.round(p.pressure * 100) / 100 } : {}),
    })),
  }));
}

/**
 * Generates a unique stroke ID.
 */
export function generateStrokeId(): string {
  return `s_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Checks if a tool is a drawing tool (not cursor).
 */
export function isDrawingTool(tool: ToolType): boolean {
  return tool !== 'cursor';
}
