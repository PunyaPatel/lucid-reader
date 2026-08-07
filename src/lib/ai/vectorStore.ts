// ============================================================
// Lucid — In-Memory Vector Store
// Cosine-similarity search over embedded document chunks
// Zero-cost, no external DB required — re-indexes on book open
// ============================================================

import type { VectorDocument, SearchResult } from '@/types/ai';

/**
 * Cosine similarity between two vectors.
 * Returns a value between -1 and 1 (1 = identical direction).
 */
function cosineSimilarity(a: number[], b: number[]): number {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) return 0;
  return dotProduct / denominator;
}

// ── Global store (lives in server process memory) ────────────
// Map<bookId, VectorDocument[]>
const store = new Map<string, VectorDocument[]>();

/**
 * Add documents to the store for a given book.
 * Replaces any existing documents for that book.
 */
export function addDocuments(bookId: string, docs: VectorDocument[]): void {
  store.set(bookId, docs);
}

/**
 * Perform similarity search against a book's documents.
 * Returns top-K results sorted by descending cosine similarity.
 */
export function similaritySearch(
  bookId: string,
  queryEmbedding: number[],
  topK: number = 5
): SearchResult[] {
  const docs = store.get(bookId);
  if (!docs || docs.length === 0) return [];

  const scored: SearchResult[] = docs.map((doc) => ({
    document: doc,
    score: cosineSimilarity(queryEmbedding, doc.embedding),
  }));

  // Sort by similarity (highest first) and take top K
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}

/** Check if a book has already been indexed */
export function hasBook(bookId: string): boolean {
  return store.has(bookId) && (store.get(bookId)?.length ?? 0) > 0;
}

/** Remove all vectors for a specific book */
export function clearBook(bookId: string): void {
  store.delete(bookId);
}

/** Get the total number of chunks stored for a book */
export function getChunkCount(bookId: string): number {
  return store.get(bookId)?.length ?? 0;
}
