// ============================================================
// Lucid — Retractable Sidebar
// Bookmarks, thumbnails & TOC slide-out panel
// ============================================================

'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import styles from './Sidebar.module.css';

type Tab = 'thumbnails' | 'bookmarks';

interface SidebarProps {
  isVisible: boolean;
  totalPages: number;
  currentPage: number;
  onPageSelect: (page: number) => void;
  onClose: () => void;
}

export default function Sidebar({
  isVisible,
  totalPages,
  currentPage,
  onPageSelect,
  onClose,
}: SidebarProps) {
  const [activeTab, setActiveTab] = useState<Tab>('thumbnails');

  const handlePageClick = (page: number) => {
    onPageSelect(page);
    // Auto-retract after selection
    setTimeout(onClose, 300);
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <>
          {/* Backdrop */}
          <motion.div
            className={styles.backdrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Panel */}
          <motion.aside
            className={styles.sidebar}
            initial={{ x: -320, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -320, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 350, damping: 30 }}
            id="sidebar-panel"
          >
            {/* Header */}
            <div className={styles.header}>
              <div className={styles.tabs}>
                <button
                  className={`${styles.tab} ${activeTab === 'thumbnails' ? styles.activeTab : ''}`}
                  onClick={() => setActiveTab('thumbnails')}
                  id="tab-thumbnails"
                >
                  Pages
                </button>
                <button
                  className={`${styles.tab} ${activeTab === 'bookmarks' ? styles.activeTab : ''}`}
                  onClick={() => setActiveTab('bookmarks')}
                  id="tab-bookmarks"
                >
                  Bookmarks
                </button>
              </div>
              <motion.button
                className={styles.closeBtn}
                onClick={onClose}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                aria-label="Close sidebar"
                id="btn-close-sidebar"
              >
                ✕
              </motion.button>
            </div>

            {/* Content */}
            <div className={styles.content}>
              {activeTab === 'thumbnails' && (
                <div className={styles.pageGrid}>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <motion.button
                      key={page}
                      className={`${styles.pageCard} ${page === currentPage ? styles.activePage : ''}`}
                      onClick={() => handlePageClick(page)}
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.96 }}
                      id={`page-thumb-${page}`}
                    >
                      <div className={styles.pagePreview}>
                        <span className={styles.pageNum}>{page}</span>
                      </div>
                    </motion.button>
                  ))}
                </div>
              )}

              {activeTab === 'bookmarks' && (
                <div className={styles.emptyState}>
                  <p className={styles.emptyIcon}>🔖</p>
                  <p className={styles.emptyText}>No bookmarks yet</p>
                  <p className={styles.emptySubtext}>
                    Bookmark feature coming soon
                  </p>
                </div>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
