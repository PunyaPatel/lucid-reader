// ============================================================
// Lucid — PDF Ingestion API Route
// POST: Receives PDF, extracts text, chunks, embeds, stores
// ============================================================

import { NextRequest } from 'next/server';
import { PDFParse } from 'pdf-parse';
import { chunkPages } from '@/lib/ai/chunker';
import { embedTexts } from '@/lib/ai/embeddings';
import { addDocuments, hasBook, getChunkCount } from '@/lib/ai/vectorStore';
import type { VectorDocument, PageText } from '@/types/ai';

export const maxDuration = 60; // Allow up to 60s for large PDFs

export async function POST(request: NextRequest) {
  try {
    const bookId = request.nextUrl.searchParams.get('bookId');

    if (!bookId) {
      return Response.json(
        { error: 'Missing required field: bookId in query params' },
        { status: 400 }
      );
    }

    // ── Check if already indexed ───────────────────────────
    if (hasBook(bookId)) {
      return Response.json({
        status: 'already_indexed',
        totalChunks: getChunkCount(bookId),
      });
    }

    // ── Extract text from PDF ──────────────────────────────
    const arrayBuffer = await request.arrayBuffer();
    const data = new Uint8Array(arrayBuffer);

    const parser = new PDFParse({ data });
    const textResult = await parser.getText();

    // Build page-level text array
    const pages: PageText[] = textResult.pages
      .filter((p) => p.text.trim().length > 0)
      .map((p) => ({
        pageNumber: p.num,
        text: p.text,
      }));

    // Clean up the parser
    await parser.destroy();

    if (pages.length === 0) {
      return Response.json(
        { error: 'No text content found in PDF. The PDF may be scanned/image-based.' },
        { status: 422 }
      );
    }

    // ── Chunk the extracted text ───────────────────────────
    const chunks = await chunkPages(pages, bookId);

    if (chunks.length === 0) {
      return Response.json(
        { error: 'No meaningful text chunks could be created from this PDF.' },
        { status: 422 }
      );
    }

    // ── Generate embeddings ────────────────────────────────
    const texts = chunks.map((c) => c.content);
    const embeddings = await embedTexts(texts);

    // ── Build vector documents ─────────────────────────────
    const vectorDocs: VectorDocument[] = chunks.map((chunk, i) => ({
      id: `${bookId}_p${chunk.metadata.pageNumber}_c${chunk.metadata.chunkIndex}`,
      bookId: chunk.metadata.bookId,
      pageNumber: chunk.metadata.pageNumber,
      chunkIndex: chunk.metadata.chunkIndex,
      content: chunk.content,
      embedding: embeddings[i],
    }));

    // ── Store in vector store ──────────────────────────────
    addDocuments(bookId, vectorDocs);

    return Response.json({
      status: 'indexed',
      totalChunks: vectorDocs.length,
      totalPages: pages.length,
    });
  } catch (error) {
    console.error('[Ingest] Error:', error);
    return Response.json(
      { error: error instanceof Error ? error.message : 'Ingestion failed' },
      { status: 500 }
    );
  }
}
