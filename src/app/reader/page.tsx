// ============================================================
// Lucid — Reader Page
// Loads a book from IndexedDB and renders the ReaderShell
// ============================================================

'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { getBook } from '@/lib/db';
import type { Book } from '@/types';
import styles from './page.module.css';

// Dynamic import ReaderShell to avoid SSR issues with react-pdf/react-pageflip
const ReaderShell = dynamic(
  () => import('@/components/reader/ReaderShell'),
  { ssr: false }
);

function ReaderContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const bookId = searchParams.get('bookId');

  const [book, setBook] = useState<Book | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!bookId) {
      setError('No book ID specified');
      setIsLoading(false);
      return;
    }

    const loadBook = async () => {
      try {
        const loadedBook = await getBook(bookId);
        if (!loadedBook) {
          setError('Book not found in your library');
        } else {
          setBook(loadedBook);
        }
      } catch (err) {
        console.error('Failed to load book:', err);
        setError('Failed to load book');
      } finally {
        setIsLoading(false);
      }
    };

    loadBook();
  }, [bookId]);

  if (isLoading) {
    return (
      <div className={styles.centerState}>
        <div className={styles.spinner} />
        <p className={styles.statusText}>Loading your book...</p>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className={styles.centerState}>
        <p className={styles.errorIcon}>📖</p>
        <p className={styles.errorText}>{error || 'Book not found'}</p>
        <button className={styles.backButton} onClick={() => router.push('/')}>
          ← Back to Library
        </button>
      </div>
    );
  }

  return <ReaderShell book={book} />;
}

export default function ReaderPage() {
  return (
    <Suspense
      fallback={
        <div className={styles.centerState}>
          <div className={styles.spinner} />
          <p className={styles.statusText}>Loading...</p>
        </div>
      }
    >
      <ReaderContent />
    </Suspense>
  );
}
