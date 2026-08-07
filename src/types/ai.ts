// ============================================================
// Lucid — AI / RAG TypeScript Types
// ============================================================

/** A single chunk of text with its embedding vector */
export interface VectorDocument {
  id: string;
  bookId: string;
  pageNumber: number;
  chunkIndex: number;
  content: string;
  embedding: number[];
}

/** Search result from the vector store */
export interface SearchResult {
  document: VectorDocument;
  score: number;
}

/** Status of the ingestion pipeline for a book */
export interface IngestionStatus {
  bookId: string;
  status: 'idle' | 'extracting' | 'chunking' | 'embedding' | 'ready' | 'error';
  totalChunks: number;
  processedChunks: number;
  error?: string;
}

/** A chunk produced by the text splitter, before embedding */
export interface TextChunk {
  content: string;
  metadata: {
    bookId: string;
    pageNumber: number;
    chunkIndex: number;
  };
}

/** Page-level extracted text from the PDF */
export interface PageText {
  pageNumber: number;
  text: string;
}
