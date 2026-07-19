// ============================================================
// Lucid — Glassmorphic Floating Toolbar
// Pill-shaped, translucent, auto-hiding toolbar
// ============================================================

'use client';

import { useState } from 'react';
import { motion, AnimatePresence, useDragControls } from 'motion/react';
import type { ToolType } from '@/types';
import { TOOLS } from '@/lib/constants';
import ColorPalette from './ColorPalette';
import styles from './GlassToolbar.module.css';

interface GlassToolbarProps {
  isVisible: boolean;
  activeTool: ToolType;
  activeColor: string;
  currentPage: number;
  totalPages: number;
  viewMode?: 'single' | 'double';
  onToolChange: (tool: ToolType) => void;
  onColorChange: (color: string) => void;
  onPageChange: (page: number) => void;
  onNextPage?: () => void;
  onPrevPage?: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onWake: () => void;
  onViewModeToggle?: () => void;
  readSpeed?: number;
  onReadSpeedChange?: (speed: number) => void;
  eraserSize?: number;
  onEraserSizeChange?: (size: number) => void;
}

export default function GlassToolbar({
  isVisible,
  activeTool,
  activeColor,
  currentPage,
  totalPages,
  viewMode = 'double',
  onToolChange,
  onColorChange,
  onPageChange,
  onNextPage,
  onPrevPage,
  onUndo,
  onRedo,
  onWake,
  onViewModeToggle,
  readSpeed = 0.9,
  onReadSpeedChange,
  eraserSize = 20,
  onEraserSizeChange,
}: GlassToolbarProps) {
  const dragControls = useDragControls();
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <AnimatePresence>
      {isVisible && (
        <div className={`${styles.toolbarWrapper} ${isCollapsed ? styles.collapsed : ''}`}>
          <motion.div
            layout
            className={styles.toolbar}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
            onMouseEnter={onWake}
            drag={!isCollapsed} // Disable drag when collapsed
            dragControls={dragControls}
            dragListener={false}
            dragMomentum={false}
            onPointerDown={(e) => e.stopPropagation()}
            id="glass-toolbar"
            style={isCollapsed ? { x: 0, y: 0 } : undefined} // Reset position
          >
            {isCollapsed ? (
              <motion.button
                key="expandBtn"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className={styles.toolBtn}
                onClick={() => setIsCollapsed(false)}
                title="Expand toolbar"
                aria-label="Expand toolbar"
              >
                <span className={styles.toolIcon}>↖️</span>
              </motion.button>
            ) : (
              <>
                {/* ── Drag Handle ─────────────────────────────── */}
                <div 
                  className={styles.dragHandle} 
                  title="Drag toolbar"
                  onPointerDown={(e) => dragControls.start(e)}
                  style={{ touchAction: 'none' }}
                >
                  ⋮⋮
                </div>

          {/* ── Tool Buttons ──────────────────────────── */}
          <div className={styles.group}>
            {TOOLS.map((tool) => (
              <motion.button
                key={tool.type}
                className={`${styles.toolBtn} ${activeTool === tool.type ? styles.active : ''}`}
                onClick={() => onToolChange(tool.type)}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                title={`${tool.label} (Shortcut: ${tool.label.charAt(0).toLowerCase()})`}
                aria-label={tool.label}
                id={`tool-${tool.type}`}
              >
                <span className={styles.toolIcon}>{tool.icon}</span>
              </motion.button>
            ))}
          </div>

          {/* ── Divider ───────────────────────────────── */}
          <div className={styles.divider} />

          {/* ── Color Palette ─────────────────────────── */}
          <ColorPalette
            activeTool={activeTool}
            activeColor={activeColor}
            onColorChange={onColorChange}
          />

          {/* ── Divider ───────────────────────────────── */}
          <div className={styles.divider} />

          {/* ── Undo/Redo ─────────────────────────────── */}
          <div className={styles.group}>
            <motion.button
              className={styles.toolBtn}
              onClick={onUndo}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              title="Undo"
              aria-label="Undo"
              id="btn-undo"
            >
              <span className={styles.toolIcon}>↩</span>
            </motion.button>
            <motion.button
              className={styles.toolBtn}
              onClick={onRedo}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              title="Redo"
              aria-label="Redo"
              id="btn-redo"
            >
              <span className={styles.toolIcon}>↪</span>
            </motion.button>
          </div>

          {/* ── Divider ───────────────────────────────── */}
          <div className={styles.divider} />

          {/* ── View Mode Toggle ──────────────────────── */}
          <div className={styles.group}>
            <motion.button
              className={`${styles.toolBtn} ${viewMode === 'single' ? styles.active : ''}`}
              onClick={onViewModeToggle}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              title={`Switch to ${viewMode === 'single' ? 'Double' : 'Single'} Page View`}
              aria-label="Toggle View Mode"
            >
              <span className={styles.toolIcon}>
                {viewMode === 'single' ? '📄' : '📖'}
              </span>
            </motion.button>
          </div>

          {/* ── Divider ───────────────────────────────── */}
          <div className={styles.divider} />

          {/* ── Read Speed Slider ─────────────────────── */}
          <AnimatePresence>
            {activeTool === 'eraser' && onEraserSizeChange && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                className={styles.group}
                style={{ overflow: 'hidden' }}
              >
                <span className={styles.speedLabel}>{eraserSize}px</span>
                <input
                  type="range"
                  min="2"
                  max="100"
                  step="1"
                  value={eraserSize}
                  onChange={(e) => onEraserSizeChange(parseInt(e.target.value, 10))}
                  className={styles.speedSlider}
                  title="Eraser Size"
                  aria-label="Eraser Size"
                />
                <div className={styles.divider} />
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {activeTool === 'read' && onReadSpeedChange && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                className={styles.group}
                style={{ overflow: 'hidden' }}
              >
                <span className={styles.speedLabel}>{readSpeed?.toFixed(1)}x</span>
                <input
                  type="range"
                  min="0.5"
                  max="2.0"
                  step="0.1"
                  value={readSpeed}
                  onChange={(e) => onReadSpeedChange(parseFloat(e.target.value))}
                  className={styles.speedSlider}
                  title="Reading Speed"
                  aria-label="Reading Speed"
                />
                <div className={styles.divider} />
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Page Navigation ───────────────────────── */}
          <div className={styles.group}>
            <motion.button
              className={styles.toolBtn}
              onClick={onPrevPage}
              disabled={currentPage <= 1}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              title="Previous page"
              aria-label="Previous page"
              id="btn-prev-page"
            >
              <span className={styles.toolIcon}>‹</span>
            </motion.button>
            <span className={styles.pageIndicator} id="page-indicator">
              {currentPage} / {totalPages}
            </span>
            <motion.button
              className={styles.toolBtn}
              onClick={onNextPage}
              disabled={currentPage >= totalPages}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              title="Next page"
              aria-label="Next page"
              id="btn-next-page"
            >
              <span className={styles.toolIcon}>›</span>
            </motion.button>
          </div>

          {/* ── Retract Button ────────────────────────────── */}
          <div className={styles.divider} />
          <motion.button
            className={styles.toolBtn}
            onClick={() => setIsCollapsed(true)}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            title="Retract toolbar"
            aria-label="Retract toolbar"
          >
            <span className={styles.toolIcon}>↘️</span>
          </motion.button>
        </>
      )}
    </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
