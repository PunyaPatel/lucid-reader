// ============================================================
// Lucid — Constants & Color Palette
// ============================================================

import type { ToolType } from '@/types';

/** Classic neon highlighter colors — use with `multiply` blend mode */
export const HIGHLIGHTER_COLORS = [
  { name: 'Yellow',  hex: '#FFFF00' }, // Classic Neon Yellow
  { name: 'Green',   hex: '#39FF14' }, // Neon Green
  { name: 'Cyan',    hex: '#00FFFF' }, // Neon Cyan
  { name: 'Pink',    hex: '#FF1493' }, // Deep Pink
] as const;

/** Solid ink/pen colors */
export const INK_COLORS = [
  { name: 'Black', hex: '#2D2D2D' },
  { name: 'Blue',  hex: '#1B3A5C' },
  { name: 'Red',   hex: '#C0392B' },
] as const;

/** All tool types with display metadata */
export const TOOLS: { type: ToolType; label: string; icon: string }[] = [
  { type: 'cursor',      label: 'Select',      icon: '🖱' },
  { type: 'highlighter', label: 'Highlighter',  icon: '🖍' },
  { type: 'pen',         label: 'Pen',          icon: '✏️' },
  { type: 'eraser',      label: 'Eraser',       icon: '🧹' },
  { type: 'focus',       label: 'Focus Ruler',  icon: '📏' },
  { type: 'read',        label: 'Read Along',   icon: '🎤' },
];

/** Default line widths per tool */
export const DEFAULT_LINE_WIDTHS: Record<ToolType, number> = {
  cursor: 0,
  highlighter: 24,
  pen: 2,
  eraser: 20,
  focus: 0,
  read: 0,
};

/** UI timing */
export const IDLE_TIMEOUT_MS = 3000;

/** Debounce delay for saving annotations */
export const SAVE_DEBOUNCE_MS = 800;

/** IndexedDB database name */
export const DB_NAME = 'lucid-db';
export const DB_VERSION = 1;
