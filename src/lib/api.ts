import localProperties from '../../properties.json';
import type { ApiPropertiesResponse, ChatResponse, PropertyRecord } from '../types';
import { answerQuestionLocally, buildDatasetSummary, createAiContext } from './analytics';

export async function loadProperties(): Promise<{ records: PropertyRecord[]; source: string }> {
  try {
    const response = await fetch('/api/properties');
    if (response.ok) {
      const payload = (await response.json()) as ApiPropertiesResponse;
      if (Array.isArray(payload.data) && payload.data.length > 0) {
        return {
          records: payload.data,
          source: payload.source || 'api'
        };
      }
    }
  } catch {
    // The app is intentionally usable without the API server.
  }

  return {
    records: localProperties as PropertyRecord[],
    source: 'direct JSON fallback'
  };
}

export async function askAssistant(question: string, records: PropertyRecord[]): Promise<ChatResponse> {
  const summary = buildDatasetSummary(records);
  const localAnswer = answerQuestionLocally(question, summary);

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ question })
    });

    if (response.ok) {
      return (await response.json()) as ChatResponse;
    }
  } catch {
    // Fall through to direct Gemini or local deterministic fallback.
  }

  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (isUsableApiKey(apiKey)) {
    try {
      return {
        answer: await askGeminiFromBrowser(question, createAiContext(summary), apiKey),
        source: 'gemini browser',
        dataSource: 'direct JSON fallback'
      };
    } catch {
      return {
        answer: localAnswer,
        source: 'local fallback',
        dataSource: 'direct JSON fallback'
      };
    }
  }

  return {
    answer: localAnswer,
    source: 'local fallback',
    dataSource: 'direct JSON fallback'
  };
}

function isUsableApiKey(apiKey: string | undefined): apiKey is string {
  return Boolean(apiKey && !/dummy|placeholder|replace|your_|test/i.test(apiKey));
}

async function askGeminiFromBrowser(question: string, context: string, apiKey: string): Promise<string> {
  const model = import.meta.env.VITE_GEMINI_MODEL || 'gemini-3.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const prompt = buildPrompt(question, context);

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey
    },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }]
        }
      ],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 512
      }
    })
  });

  if (!response.ok) {
    throw new Error(`Gemini request failed with ${response.status}`);
  }

  const payload = await response.json();
  const text = payload?.candidates?.[0]?.content?.parts
    ?.map((part: { text?: string }) => part.text ?? '')
    .join('')
    .trim();

  if (!text) {
    throw new Error('Gemini returned an empty answer');
  }

  return text;
}

function buildPrompt(question: string, context: string): string {
  return [
    'You are a property tax analytics assistant for the UPYOG multi-tenant platform.',
    'Answer strictly from the dataset context below. If the answer is not supported, say so.',
    'Keep the answer concise and include the relevant numeric values.',
    '',
    'Dataset context:',
    context,
    '',
    `Question: ${question}`
  ].join('\n');
}

