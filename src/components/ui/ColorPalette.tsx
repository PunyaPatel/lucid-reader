// ============================================================
// Lucid — Color Palette Selector
// Fixed 7-color annotation palette
// ============================================================

'use client';

import { motion } from 'motion/react';
import type { ToolType } from '@/types';
import { HIGHLIGHTER_COLORS, INK_COLORS } from '@/lib/constants';
import styles from './ColorPalette.module.css';

interface ColorPaletteProps {
  activeTool: ToolType;
  activeColor: string;
  onColorChange: (color: string) => void;
}

export default function ColorPalette({ activeTool, activeColor, onColorChange }: ColorPaletteProps) {
  const colors = activeTool === 'highlighter' ? HIGHLIGHTER_COLORS : INK_COLORS;

  if (activeTool === 'cursor' || activeTool === 'eraser') return null;

  return (
    <div className={styles.palette} id="color-palette">
      {colors.map((color) => (
        <motion.button
          key={color.hex}
          className={`${styles.swatch} ${activeColor === color.hex ? styles.active : ''}`}
          style={{
            backgroundColor: color.hex,
            boxShadow: activeTool === 'highlighter'
              ? `0 0 8px ${color.hex}40`
              : `0 2px 6px rgba(0,0,0,0.3)`,
          }}
          onClick={() => onColorChange(color.hex)}
          whileHover={{ scale: 1.2 }}
          whileTap={{ scale: 0.9 }}
          title={color.name}
          aria-label={`Select ${color.name} color`}
          id={`color-swatch-${color.name.toLowerCase()}`}
        >
          {activeColor === color.hex && (
            <motion.div
              className={styles.ring}
              layoutId="color-ring"
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            />
          )}
        </motion.button>
      ))}
    </div>
  );
}
