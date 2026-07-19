// ============================================================
// Lucid — IndexedDB Wrapper (using `idb`)
// ============================================================

import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { DB_NAME, DB_VERSION } from './constants';
import type { Book, BookMeta, AnnotationData, Stroke } from '@/types';

// ── Schema Definition ────────────────────────────────────────
interface LucidDB extends DBSchema {
  books: {
    key: string;
    value: Book;
    indexes: { 'by-date': number };
  };
  annotations: {
    key: string;
    value: AnnotationData;
    indexes: { 'by-book': string };
  };
}

// ── Database Singleton ───────────────────────────────────────
let dbPromise: Promise<IDBPDatabase<LucidDB>> | null = null;

function getDB(): Promise<IDBPDatabase<LucidDB>> {
  if (!dbPromise) {
    dbPromise = openDB<LucidDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        // Books store
        if (!db.objectStoreNames.contains('books')) {
          const bookStore = db.createObjectStore('books', { keyPath: 'id' });
          bookStore.createIndex('by-date', 'createdAt');
        }
        // Annotations store
        if (!db.objectStoreNames.contains('annotations')) {
          const annotStore = db.createObjectStore('annotations', { keyPath: 'id' });
          annotStore.createIndex('by-book', 'bookId');
        }
      },
    });
  }
  return dbPromise;
}

// ── Book Operations ──────────────────────────────────────────

/** Save a book (PDF blob + metadata) */
export async function saveBook(book: Book): Promise<void> {
  const db = await getDB();
  await db.put('books', book);
}

/** Get all books (metadata only, without blob for performance) */
export async function getBooks(): Promise<BookMeta[]> {
  const db = await getDB();
  const all = await db.getAll('books');
  // Sort newest first
  all.sort((a, b) => b.createdAt - a.createdAt);
  // Strip the blob for listing
  return all.map(({ fileBlob: _, ...meta }) => meta);
}

/** Get a single book by ID (including the blob) */
export async function getBook(id: string): Promise<Book | undefined> {
  const db = await getDB();
  return db.get('books', id);
}

/** Delete a book and all its annotations */
export async function deleteBook(id: string): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['books', 'annotations'], 'readwrite');
  
  // Delete the book
  await tx.objectStore('books').delete(id);

  // Delete all annotations for this book
  const annotStore = tx.objectStore('annotations');
  const annotIndex = annotStore.index('by-book');
  let cursor = await annotIndex.openCursor(IDBKeyRange.only(id));
  while (cursor) {
    await cursor.delete();
    cursor = await cursor.continue();
  }

  await tx.done;
}

// ── Annotation Operations ────────────────────────────────────

/** Build the composite key for an annotation record */
function annotationKey(bookId: string, pageNumber: number): string {
  return `${bookId}_${pageNumber}`;
}

/** Save strokes for a specific page of a book */
export async function saveAnnotations(
  bookId: string,
  pageNumber: number,
  strokes: Stroke[]
): Promise<void> {
  const db = await getDB();
  const id = annotationKey(bookId, pageNumber);
  const now = Date.now();

  const existing = await db.get('annotations', id);

  const record: AnnotationData = {
    id,
    bookId,
    pageNumber,
    strokes,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  await db.put('annotations', record);
}

/** Get strokes for a specific page of a book */
export async function getAnnotations(
  bookId: string,
  pageNumber: number
): Promise<Stroke[]> {
  const db = await getDB();
  const id = annotationKey(bookId, pageNumber);
  const record = await db.get('annotations', id);
  return record?.strokes ?? [];
}

/** Get all annotation records for a book */
export async function getAllBookAnnotations(
  bookId: string
): Promise<AnnotationData[]> {
  const db = await getDB();
  return db.getAllFromIndex('annotations', 'by-book', bookId);
}
