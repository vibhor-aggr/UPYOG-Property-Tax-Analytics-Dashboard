import { FormEvent, useState } from 'react';
import { askAssistant } from '../lib/api';
import type { PropertyRecord } from '../types';

type ChatMessage = {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  meta?: string;
};

type AssistantPanelProps = {
  records: PropertyRecord[];
  dataSource: string;
};

const sampleQuestions = [
  'Which city has the highest total collection?',
  'How many properties are rejected in Mumbai?',
  'What percentage of Delhi properties are approved?',
  'Which city has the most pending properties?',
  'Compare total registrations between Pune and Jaipur.'
];

export function AssistantPanel({ records, dataSource }: AssistantPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      role: 'assistant',
      text: 'Ask a question about registrations, approvals, rejections, pending records, or collections across the 10 cities.',
      meta: 'ready'
    }
  ]);
  const [question, setQuestion] = useState('');
  const [isSending, setIsSending] = useState(false);

  async function submitQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || isSending) {
      return;
    }

    setMessages((current) => [
      ...current,
      {
        id: Date.now(),
        role: 'user',
        text: trimmed
      }
    ]);
    setQuestion('');
    setIsSending(true);

    try {
      const response = await askAssistant(trimmed, records);
      setMessages((current) => [
        ...current,
        {
          id: Date.now() + 1,
          role: 'assistant',
          text: response.answer,
          meta: `${response.source} · data: ${response.dataSource || dataSource}`
        }
      ]);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="panel chat-panel">
      <div className="panel-heading">
        <div>
          <h2>AI Data Assistant</h2>
          <p>Gemini-backed when configured, deterministic fallback otherwise</p>
        </div>
      </div>

      <div className="sample-row">
        {sampleQuestions.map((sample) => (
          <button key={sample} type="button" onClick={() => setQuestion(sample)}>
            {sample}
          </button>
        ))}
      </div>

      <div className="messages" aria-live="polite">
        {messages.map((message) => (
          <div key={message.id} className={`message ${message.role}`}>
            <p>{message.text}</p>
            {message.meta ? <span>{message.meta}</span> : null}
          </div>
        ))}
        {isSending ? (
          <div className="message assistant">
            <p>Analyzing the dataset...</p>
            <span>working</span>
          </div>
        ) : null}
      </div>

      <form className="chat-form" onSubmit={submitQuestion}>
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask about Mumbai rejections, Delhi approval rate, top collection..."
          aria-label="Question for AI assistant"
        />
        <button type="submit" disabled={isSending || !question.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}
