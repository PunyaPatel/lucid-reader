// ============================================================
// Lucid — AI Chat API Route
// POST: RAG-powered Q&A over the currently opened book
// ============================================================

import { google } from '@ai-sdk/google';
import { streamText } from 'ai';
import { embedQuery } from '@/lib/ai/embeddings';
import { similaritySearch, hasBook } from '@/lib/ai/vectorStore';

export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    const { messages, bookId } = await request.json();

    if (!bookId) {
      return Response.json(
        { error: 'Missing bookId' },
        { status: 400 }
      );
    }

    if (!messages || messages.length === 0) {
      return Response.json(
        { error: 'No messages provided' },
        { status: 400 }
      );
    }

    // ── Check if book is indexed ───────────────────────────
    if (!hasBook(bookId)) {
      return Response.json(
        { error: 'Book has not been indexed yet. Please wait for ingestion to complete.' },
        { status: 404 }
      );
    }

    // ── Get the latest user message ────────────────────────
    const lastUserMessage = messages
      .filter((m: any) => m.role === 'user')
      .pop();

    if (!lastUserMessage) {
      return Response.json(
        { error: 'No user message found' },
        { status: 400 }
      );
    }

    // ── Embed the query and retrieve context ───────────────
    const queryEmbedding = await embedQuery(lastUserMessage.content);
    const results = similaritySearch(bookId, queryEmbedding, 6);

    // ── Build context string with page citations ───────────
    const contextChunks = results.map((r, i) => {
      return `[Source: Page ${r.document.pageNumber}]\n${r.document.content}`;
    });

    const contextString = contextChunks.join('\n\n---\n\n');

    // ── Deduplicate and sort cited pages ───────────────────
    const citedPages = [...new Set(results.map((r) => r.document.pageNumber))].sort(
      (a, b) => a - b
    );

    // ── Build the system prompt ────────────────────────────
    const systemPrompt = `You are **Lucid AI**, a knowledgeable and helpful reading assistant embedded inside a PDF reader application called Lucid. Your purpose is to help the reader deeply understand the book they are currently reading.

## Your Behavior
- Answer questions **only** based on the provided book context below. If the context doesn't contain enough information to answer, say so honestly — do not make things up.
- Be concise but thorough. Use bullet points and clear formatting when helpful.
- When referencing information, mention the page number naturally (e.g., "As discussed on page 42...").
- If the user asks something unrelated to the book, gently redirect them back to the book content.
- Maintain a warm, encouraging tone — like a knowledgeable study partner.

## Book Context (Retrieved Passages)
The following passages are the most relevant sections from the book for the user's question:

${contextString}

## Referenced Pages
The information above comes from pages: ${citedPages.join(', ')}.

## Response Format
- Always end your response with a "📖 Sources" section listing the page numbers you referenced, formatted as: \`📖 Sources: Page X, Page Y\`
- Keep responses focused and under 500 words unless the user asks for a detailed explanation.`;

    // ── Stream the response ────────────────────────────────
    const result = streamText({
      model: google('gemini-2.5-flash'),
      system: systemPrompt,
      messages,
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error('[Chat] Error:', error);
    return Response.json(
      { error: error instanceof Error ? error.message : 'Chat request failed' },
      { status: 500 }
    );
  }
}
