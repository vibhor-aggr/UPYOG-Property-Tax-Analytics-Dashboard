import { answerQuestionLocally, buildDatasetSummary, createAiContext } from '../src/lib/analytics';
import type { ChatResponse, PropertyRecord } from '../src/types';

export async function answerWithAi(question: string, records: PropertyRecord[], dataSource: string): Promise<ChatResponse> {
  const summary = buildDatasetSummary(records);
  const localAnswer = answerQuestionLocally(question, summary);
  const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;

  if (!isUsableApiKey(apiKey)) {
    return {
      answer: localAnswer,
      source: 'local fallback',
      dataSource
    };
  }

  try {
    return {
      answer: await askGemini(question, createAiContext(summary), apiKey),
      source: 'gemini',
      dataSource
    };
  } catch {
    return {
      answer: localAnswer,
      source: 'local fallback',
      dataSource
    };
  }
}

function isUsableApiKey(apiKey: string | undefined): apiKey is string {
  return Boolean(apiKey && !/dummy|placeholder|replace|your_|test/i.test(apiKey));
}

async function askGemini(question: string, context: string, apiKey: string): Promise<string> {
  const model = process.env.GEMINI_MODEL || process.env.VITE_GEMINI_MODEL || 'gemini-3.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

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
          parts: [
            {
              text: [
                'You are a property tax analytics assistant for the UPYOG multi-tenant platform.',
                'Answer strictly from the dataset context below. If the answer is not supported, say so.',
                'Keep the answer concise and include the relevant numeric values.',
                '',
                'Dataset context:',
                context,
                '',
                `Question: ${question}`
              ].join('\n')
            }
          ]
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

