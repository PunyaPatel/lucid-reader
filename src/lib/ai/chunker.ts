// ============================================================
// Lucid — Text Chunker
// Splits PDF page text into overlapping chunks for RAG
// ============================================================

import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import type { TextChunk, PageText } from '@/types/ai';

// ── Configuration ────────────────────────────────────────────
const CHUNK_SIZE = 500;    // Characters per chunk
const CHUNK_OVERLAP = 100; // Overlap between consecutive chunks (20%)

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: CHUNK_SIZE,
  chunkOverlap: CHUNK_OVERLAP,
  separators: ['\n\n', '\n', '. ', ' ', ''], // Split on natural boundaries
});

/**
 * Split page-level text into overlapping chunks, preserving page metadata.
 *
 * @param pages - Array of { pageNumber, text } extracted from the PDF
 * @param bookId - The book's unique identifier
 * @returns Array of TextChunk with content + metadata
 */
export async function chunkPages(
  pages: PageText[],
  bookId: string
): Promise<TextChunk[]> {
  const allChunks: TextChunk[] = [];
  let globalChunkIndex = 0;

  for (const page of pages) {
    // Skip pages with no meaningful text
    const trimmed = page.text.trim();
    if (trimmed.length < 20) continue;

    const splits = await splitter.splitText(trimmed);

    for (const split of splits) {
      allChunks.push({
        content: split,
        metadata: {
          bookId,
          pageNumber: page.pageNumber,
          chunkIndex: globalChunkIndex++,
        },
      });
    }
  }

  return allChunks;
}
