// ============================================================
// Lucid — AI Chat Panel
// Glassmorphic RAG-powered assistant for the reader view
// ============================================================

'use client';

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useChat } from '@ai-sdk/react';
import { TextStreamChatTransport } from 'ai';
import { motion, AnimatePresence } from 'motion/react';
import type { IngestionStatus } from '@/types/ai';
import styles from './AiChatPanel.module.css';

interface AiChatPanelProps {
  bookId: string;
  bookTitle: string;
  ingestionStatus: IngestionStatus;
  onNavigateToPage: (page: number) => void;
}

// ── Suggestion chips for empty state ─────────────────────────
const SUGGESTIONS = [
  'Summarize this book',
  'What are the key concepts?',
  'Explain the main argument',
  'List the chapters',
];

export default function AiChatPanel({
  bookId,
  bookTitle,
  ingestionStatus,
  onNavigateToPage,
}: AiChatPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Memoize the transport so it doesn't recreate on every render
  const transport = useMemo(
    () =>
      new TextStreamChatTransport({
        api: '/api/ai/chat',
        body: { bookId },
      }),
    [bookId]
  );

  const { messages, sendMessage, status } = useChat({ transport });

  const isLoading = status === 'streaming' || status === 'submitted';

  // ── Auto-scroll to latest message ──────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // ── Focus input when panel opens ───────────────────────────
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen]);

  // ── Send a message ─────────────────────────────────────────
  const handleSend = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isLoading) return;

      setInput('');
      await sendMessage({ text: trimmed });
    },
    [sendMessage, isLoading]
  );

  // ── Handle suggestion click ────────────────────────────────
  const handleSuggestion = useCallback(
    (suggestion: string) => {
      handleSend(suggestion);
    },
    [handleSend]
  );

  // ── Parse page citations from message text ─────────────────
  const parsePageCitations = (text: string): number[] => {
    const pagePattern = /Page\s+(\d+)/gi;
    const pages: number[] = [];
    let match;
    while ((match = pagePattern.exec(text)) !== null) {
      const page = parseInt(match[1], 10);
      if (!pages.includes(page)) {
        pages.push(page);
      }
    }
    return pages.sort((a, b) => a - b);
  };

  // ── Handle Enter key (submit) / Shift+Enter (newline) ─────
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(input);
    }
  };

  // ── Get text content from message parts ────────────────────
  const getMessageText = (msg: typeof messages[number]): string => {
    // Extract text from parts array
    if (msg.parts) {
      return msg.parts
        .filter((p): p is { type: 'text'; text: string } => p.type === 'text')
        .map((p) => p.text)
        .join('');
    }
    return '';
  };

  // ── Status badge ───────────────────────────────────────────
  const getStatusBadge = () => {
    switch (ingestionStatus.status) {
      case 'extracting':
      case 'chunking':
      case 'embedding':
        return (
          <span className={`${styles.statusBadge} ${styles.statusIndexing}`}>
            Indexing...
          </span>
        );
      case 'ready':
        return (
          <span className={`${styles.statusBadge} ${styles.statusReady}`}>
            Ready
          </span>
        );
      case 'error':
        return (
          <span className={`${styles.statusBadge} ${styles.statusError}`}>
            Error
          </span>
        );
      default:
        return null;
    }
  };

  const isReady = ingestionStatus.status === 'ready';
  const isIndexing = ['extracting', 'chunking', 'embedding'].includes(
    ingestionStatus.status
  );

  return (
    <div className={styles.panelWrapper}>
      <AnimatePresence mode="wait">
        {isOpen ? (
          <motion.div
            key="panel"
            className={styles.panel}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          >
            {/* ── Header ────────────────────────────────────── */}
            <div className={styles.header}>
              <div className={styles.headerLeft}>
                <div className={styles.headerIcon}>✦</div>
                <span className={styles.headerTitle}>Lucid AI</span>
                {getStatusBadge()}
              </div>
              <button
                className={styles.closeBtn}
                onClick={() => setIsOpen(false)}
                aria-label="Close AI panel"
                id="btn-close-ai"
              >
                ✕
              </button>
            </div>

            {/* ── Messages / Welcome ────────────────────────── */}
            {messages.length === 0 ? (
              <div className={styles.welcomeState}>
                <span className={styles.welcomeIcon}>✦</span>
                <h3 className={styles.welcomeTitle}>
                  Ask anything about this book
                </h3>
                <p className={styles.welcomeText}>
                  I&apos;ve read &quot;{bookTitle}&quot; and I&apos;m ready to help you understand it better.
                </p>
                {isReady && (
                  <div className={styles.suggestionsGrid}>
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        className={styles.suggestionChip}
                        onClick={() => handleSuggestion(s)}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
                {isIndexing && (
                  <p className={styles.welcomeText}>
                    Indexing your book… This takes a moment for the first time.
                  </p>
                )}
              </div>
            ) : (
              <div className={styles.messagesArea}>
                {messages.map((msg) => {
                  const text = getMessageText(msg);
                  if (!text) return null;

                  return (
                    <div
                      key={msg.id}
                      className={`${styles.message} ${
                        msg.role === 'user'
                          ? styles.messageUser
                          : styles.messageAssistant
                      }`}
                    >
                      <div
                        className={`${styles.messageBubble} ${
                          msg.role === 'user'
                            ? styles.bubbleUser
                            : styles.bubbleAssistant
                        }`}
                        dangerouslySetInnerHTML={{
                          __html: formatMessage(text),
                        }}
                      />
                      {/* Source page badges for assistant messages */}
                      {msg.role === 'assistant' && (() => {
                        const pages = parsePageCitations(text);
                        if (pages.length === 0) return null;
                        return (
                          <div className={styles.sourceBadges}>
                            {pages.map((p) => (
                              <button
                                key={p}
                                className={styles.sourceBadge}
                                onClick={() => onNavigateToPage(p)}
                                title={`Go to page ${p}`}
                              >
                                📄 Page {p}
                              </button>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                  );
                })}

                {/* Typing indicator */}
                {isLoading && (
                  <div className={styles.typingIndicator}>
                    <div className={styles.typingDot} />
                    <div className={styles.typingDot} />
                    <div className={styles.typingDot} />
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}

            {/* ── Input Area ────────────────────────────────── */}
            <div className={styles.inputArea}>
              <textarea
                ref={inputRef}
                className={styles.inputField}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  isReady
                    ? 'Ask about this book...'
                    : isIndexing
                    ? 'Indexing in progress...'
                    : 'Waiting for book...'
                }
                disabled={!isReady || isLoading}
                rows={1}
                id="ai-chat-input"
              />
              <button
                type="button"
                className={styles.sendBtn}
                disabled={!input.trim() || !isReady || isLoading}
                onClick={() => handleSend(input)}
                aria-label="Send message"
                id="btn-send-ai"
              >
                ↑
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.button
            key="toggle"
            className={`${styles.toggleBtn} ${isReady ? styles.toggleBtnReady : ''}`}
            onClick={() => setIsOpen(true)}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            title="Ask AI about this book"
            aria-label="Open AI Assistant"
            id="btn-open-ai"
          >
            ✦
            {isReady && <span className={styles.readyDot} />}
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Simple markdown → HTML formatter ─────────────────────────
function formatMessage(text: string): string {
  return text
    // Bold
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    // Inline code
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    // Line breaks → paragraphs
    .split('\n\n')
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return '';
      // Check for bullet lists
      if (trimmed.match(/^[-•*]\s/m)) {
        const items = trimmed
          .split('\n')
          .filter((l) => l.trim())
          .map((l) => `<li>${l.replace(/^[-•*]\s*/, '')}</li>`)
          .join('');
        return `<ul>${items}</ul>`;
      }
      // Check for numbered lists
      if (trimmed.match(/^\d+\.\s/m)) {
        const items = trimmed
          .split('\n')
          .filter((l) => l.trim())
          .map((l) => `<li>${l.replace(/^\d+\.\s*/, '')}</li>`)
          .join('');
        return `<ol>${items}</ol>`;
      }
      return `<p>${trimmed.replace(/\n/g, '<br/>')}</p>`;
    })
    .join('');
}
