// ============================================================
// Lucid — PDF Loader Hook
// ============================================================

'use client';

import { useState, useEffect } from 'react';

/**
 * Loads a PDF from a Blob and returns an object URL for react-pdf.
 */
export function usePdfLoader(fileBlob: Blob | null) {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!fileBlob) {
      setIsLoading(false);
      setError('No PDF file provided');
      return;
    }

    try {
      const url = URL.createObjectURL(fileBlob);
      setPdfUrl(url);
      setIsLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load PDF');
      setIsLoading(false);
    }

    // Cleanup object URL on unmount
    return () => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fileBlob]);

  return { pdfUrl, isLoading, error };
}
