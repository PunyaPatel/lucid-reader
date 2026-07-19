// ============================================================
// Lucid — Library Page (Landing)
// Displays uploaded PDFs and the DropZone
// ============================================================

'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { getBooks, deleteBook } from '@/lib/db';
import type { BookMeta } from '@/types';
import styles from './page.module.css';

// ReactBits Components
import SplitText from '@/components/reactbits/SplitText';
import ShinyText from '@/components/reactbits/ShinyText';
import Magnet from '@/components/reactbits/Magnet';

const DropZone = dynamic(() => import('@/components/ui/DropZone'), { ssr: false });

export default function LibraryPage() {
  const [books, setBooks] = useState<BookMeta[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const router = useRouter();

  const loadBooks = useCallback(async () => {
    try {
      const allBooks = await getBooks();
      setBooks(allBooks);
    } catch (err) {
      console.error('Failed to load books:', err);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    loadBooks();
  }, [loadBooks]);

  const handleDelete = async (e: React.MouseEvent, bookId: string) => {
    e.stopPropagation();
    if (confirm('Remove this book from your library?')) {
      await deleteBook(bookId);
      loadBooks();
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (timestamp: number): string => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className={styles.library}>
      <main className={styles.mainContent}>
        {/* ── Header ──────────────────────────────────────── */}
        <header className={styles.header}>
          <div className={styles.brand}>
            <h1 className={styles.logo}>
              <span className={styles.logoAccent}>Lucid</span>
            </h1>
            <p className={styles.tagline}>
              <ShinyText text="Distraction-free reading, reimagined." speed={5} />
            </p>
          </div>
        </header>

        {/* ── Drop Zone ───────────────────────────────────── */}
        <motion.section
          className={styles.uploadSection}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <DropZone onBookAdded={loadBooks} />
        </motion.section>

        {/* ── Book Grid ───────────────────────────────────── */}
        {isLoaded && books.length > 0 && (
          <motion.section
            className={styles.gridSection}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <h2 className={styles.sectionTitle}>
              <SplitText 
                text="Your Library"
                className={styles.sectionTitle} 
                delay={40}
                animationFrom={{ opacity: 0, transform: 'translate3d(0,20px,0)' }}
                animationTo={{ opacity: 1, transform: 'translate3d(0,0,0)' }}
              />
            </h2>
            <div className={styles.bookGrid}>
              <AnimatePresence>
                {books.map((book, index) => (
                  <motion.div
                    key={book.id}
                    initial={{ opacity: 0, y: 20, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    style={{ height: '100%' }}
                  >
                    <Magnet padding={20} magnetStrength={10} disabled={false}>
                      <div
                        className={styles.bookCard}
                        onClick={() => router.push(`/reader?bookId=${book.id}`)}
                        id={`book-card-${book.id}`}
                      >
                        {/* Book Preview */}
                        <div className={styles.bookPreview}>
                          <div className={styles.bookIcon}>📖</div>
                          <span className={styles.pageCount}>{book.pageCount} pages</span>
                        </div>

                        {/* Book Info */}
                        <div className={styles.bookInfo}>
                          <h3 className={styles.bookTitle}>{book.title}</h3>
                          <div className={styles.bookMeta}>
                            <span>{formatFileSize(book.fileSize)}</span>
                            <span>•</span>
                            <span>{formatDate(book.createdAt)}</span>
                          </div>
                        </div>

                        {/* Delete Button */}
                        <button
                          className={styles.deleteBtn}
                          onClick={(e) => handleDelete(e, book.id)}
                          title="Remove from library"
                          aria-label="Remove from library"
                        >
                          ✕
                        </button>
                      </div>
                    </Magnet>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </motion.section>
        )}

        {/* ── Empty State ─────────────────────────────────── */}
        {isLoaded && books.length === 0 && (
          <motion.div
            className={styles.emptyState}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <p className={styles.emptyText}>Your library is empty</p>
            <p className={styles.emptySubtext}>
              Drop a PDF above to start reading
            </p>
          </motion.div>
        )}
      </main>

      {/* ── Footer ──────────────────────────────────────── */}
      <footer className={styles.footer}>
        <p>© {new Date().getFullYear()} Lucid Reader. Built for focused learning.</p>
      </footer>
    </div>
  );
}
