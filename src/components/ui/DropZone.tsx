// ============================================================
// Lucid — Drag & Drop Upload Zone
// Frosted-glass PDF upload component
// ============================================================

'use client';

import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'motion/react';
import { pdfjs } from 'react-pdf';
import { saveBook } from '@/lib/db';
import type { Book } from '@/types';
import styles from './DropZone.module.css';

interface DropZoneProps {
  onBookAdded: () => void;
}

export default function DropZone({ onBookAdded }: DropZoneProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setIsUploading(true);
    setUploadMessage(`Processing "${file.name}"...`);

    try {
      // Set up worker
      pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;

      const book: Book = {
        id: `book_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        title: file.name.replace(/\.pdf$/i, ''),
        fileName: file.name,
        fileBlob: file,
        fileSize: file.size,
        pageCount: pdf.numPages,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      await saveBook(book);
      setUploadMessage(`"${book.title}" added successfully!`);

      setTimeout(() => {
        setUploadMessage(null);
        onBookAdded();
      }, 1500);
    } catch (err) {
      console.error('Upload failed:', err);
      setUploadMessage('Failed to process PDF. Please try again.');
      setTimeout(() => setUploadMessage(null), 3000);
    } finally {
      setIsUploading(false);
    }
  }, [onBookAdded]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    multiple: false,
    disabled: isUploading,
  });

  const rootProps = getRootProps();

  return (
    <motion.div
      className={`${styles.dropzone} ${isDragActive ? styles.active : ''} ${isUploading ? styles.uploading : ''}`}
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      id="dropzone-upload"
      onClick={rootProps.onClick}
      onKeyDown={rootProps.onKeyDown}
      onFocus={rootProps.onFocus}
      onBlur={rootProps.onBlur}
      onDragEnter={rootProps.onDragEnter}
      onDragOver={rootProps.onDragOver}
      onDragLeave={rootProps.onDragLeave}
      onDrop={rootProps.onDrop}
      role={rootProps.role}
      tabIndex={rootProps.tabIndex}
    >
      <input {...getInputProps()} id="dropzone-input" />
      
      <AnimatePresence mode="wait">
        {uploadMessage ? (
          <motion.div
            key="message"
            className={styles.message}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            {isUploading && <div className={styles.spinner} />}
            <p>{uploadMessage}</p>
          </motion.div>
        ) : (
          <motion.div
            key="prompt"
            className={styles.prompt}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            <div className={styles.icon}>
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M24 32V16M24 16L18 22M24 16L30 22" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M8 32V36C8 38.2091 9.79086 40 12 40H36C38.2091 40 40 38.2091 40 36V32" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <p className={styles.title}>
              {isDragActive ? 'Drop your PDF here' : 'Drag & drop a PDF'}
            </p>
            <p className={styles.subtitle}>or click to browse your files</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
