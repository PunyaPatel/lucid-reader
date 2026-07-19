// ============================================================
// Lucid — Shared TypeScript Types
// ============================================================

/** Annotation tool types */
export type ToolType = 'cursor' | 'highlighter' | 'pen' | 'eraser' | 'focus' | 'read';

/** A single recorded point in a stroke */
export interface Point {
  x: number;
  y: number;
  pressure?: number;
}

/** A single drawn stroke */
export interface Stroke {
  id: string;
  tool: ToolType;
  color: string;
  lineWidth: number;
  points: Point[];
  timestamp: number;
}

/** Per-page annotation data */
export interface AnnotationData {
  id: string;           // composite: `${bookId}_${pageNumber}`
  bookId: string;
  pageNumber: number;
  strokes: Stroke[];
  createdAt: number;
  updatedAt: number;
}

/** A stored book record */
export interface Book {
  id: string;
  title: string;
  fileName: string;
  fileBlob: Blob;
  fileSize: number;
  pageCount: number;
  createdAt: number;
  updatedAt: number;
}

/** Book metadata without the blob (for listing) */
export type BookMeta = Omit<Book, 'fileBlob'>;

/** Active annotation state */
export interface AnnotationState {
  activeTool: ToolType;
  activeColor: string;
  activeLineWidth: number;
  isDrawing: boolean;
  currentStroke: Point[];
  strokeHistory: Stroke[];
  undoStack: Stroke[];
}
