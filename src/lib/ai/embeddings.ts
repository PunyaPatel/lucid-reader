// ============================================================
// Lucid — Gemini Embedding Wrapper
// Handles text → vector embedding via Google Generative AI
// ============================================================

import { GoogleGenerativeAI, TaskType } from '@google/generative-ai';

const MODEL_NAME = 'gemini-embedding-001';
const BATCH_SIZE = 100; // Gemini supports up to 100 texts per batch
const DIMENSIONS = 768; // Compact dimensions for cost-effective storage

let genAI: GoogleGenerativeAI | null = null;

function getClient(): GoogleGenerativeAI {
  if (!genAI) {
    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      throw new Error(
        'Missing GOOGLE_GENERATIVE_AI_API_KEY. Get one free at https://aistudio.google.com/apikey'
      );
    }
    genAI = new GoogleGenerativeAI(apiKey);
  }
  return genAI;
}

/**
 * Embed a single query string.
 * Uses RETRIEVAL_QUERY task type for optimal search performance.
 */
export async function embedQuery(text: string): Promise<number[]> {
  const client = getClient();
  const model = client.getGenerativeModel({ model: MODEL_NAME });

  const result = await model.embedContent({
    content: { parts: [{ text }], role: 'user' },
    taskType: TaskType.RETRIEVAL_QUERY,
  });

  return result.embedding.values;
}

/**
 * Embed multiple texts in batches.
 * Uses RETRIEVAL_DOCUMENT task type for optimal indexing.
 */
export async function embedTexts(texts: string[]): Promise<number[][]> {
  const client = getClient();
  const model = client.getGenerativeModel({ model: MODEL_NAME });

  const allEmbeddings: number[][] = [];

  // ── IMPORTANT: Free Tier Safeguard ───────────────────────
  // Gemini free tier strictly limits embedding to 100 requests per minute.
  // We limit to 100 chunks max to ensure the serverless function never crashes.
  const safeTexts = texts.slice(0, 100);

  // Process in batches to respect API limits
  for (let i = 0; i < safeTexts.length; i += BATCH_SIZE) {
    const batch = safeTexts.slice(i, i + BATCH_SIZE);

    const batchResponse = await model.batchEmbedContents({
      requests: batch.map((text) => ({
        content: { parts: [{ text }], role: 'user' },
        taskType: TaskType.RETRIEVAL_DOCUMENT,
      })),
    });

    for (const embedding of batchResponse.embeddings) {
      allEmbeddings.push(embedding.values);
    }
    
    // 500ms delay to avoid rate limit bursts on the free tier
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  return allEmbeddings;
}
