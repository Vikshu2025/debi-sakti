import { useEffect, useRef, useState } from 'react';
import { askAiSevak } from '@workspace/api-client-react';
import type { SevakAnswer } from '@workspace/api-client-react';
import { Link } from 'wouter';

const questions = [
  'Will I receive a recording of the Puja?',
  "What should I do if I don't know my Gotra?",
  'What should I do on the day of the Puja?',
  'What does DEBI SAKTI offer besides Puja Booking?',
  'Is online Puja equally powerful as in-person Puja?',
  'What will be done in this Puja?',
] as const;

const safeCitationKind = (url: string) => (
  /^https:\/\/[^\s]+$/i.test(url)
    ? 'external'
    : /^\/(?!\/)[^\s\\]*$/.test(url)
      ? 'internal'
      : null
);

export function DasMahavidyaFaq() {
  const [consented, setConsented] = useState(false);
  const [selectedQuestion, setSelectedQuestion] = useState<string | null>(null);
  const [answer, setAnswer] = useState<SevakAnswer | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const requestId = useRef(0);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => {
    requestId.current += 1;
    controller.current?.abort();
  }, []);

  const submitQuestion = async (question: string) => {
    if (!consented || loading) return;

    controller.current?.abort();
    controller.current = new AbortController();
    const currentRequest = ++requestId.current;
    setSelectedQuestion(question);
    setAnswer(null);
    setError('');
    setLoading(true);

    try {
      const result = await askAiSevak(
        { message: question, language: 'en', research: false, history: [] },
        { signal: AbortSignal.any([controller.current.signal, AbortSignal.timeout(35000)]) },
      );
      if (currentRequest === requestId.current) setAnswer(result);
    } catch {
      if (currentRequest === requestId.current) {
        setError('AI Sevak could not respond right now. Please try again.');
      }
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  };

  return (
    <section
      className="das-mahavidya-detail__text-area das-mahavidya-detail__text-area--future"
      aria-label="Frequently asked questions and Ask AI Sevak"
      data-testid="future-content-tile"
    >
      <div className="das-mahavidya-faq">
        <h2>FAQ / Ask AI Sevak</h2>
        <p className="das-mahavidya-faq__privacy">
          Select a question to ask AI Sevak. Questions are sent to the configured AI provider; do not share personal details.
        </p>
        <label className="das-mahavidya-faq__consent" htmlFor="das-mahavidya-faq-consent">
          <input
            id="das-mahavidya-faq-consent"
            type="checkbox"
            checked={consented}
            onChange={event => setConsented(event.target.checked)}
            data-testid="checkbox-faq-ai-consent"
          />
          <span>I agree to send my selected question to the configured AI provider.</span>
        </label>
        <ol className="das-mahavidya-faq__questions">
          {questions.map(question => (
            <li key={question}>
              <span>{question}</span>
              <button
                type="button"
                aria-label={`Select question: ${question}`}
                aria-pressed={selectedQuestion === question}
                disabled={!consented || loading}
                onClick={() => void submitQuestion(question)}
              >
                Select
              </button>
            </li>
          ))}
        </ol>
        {selectedQuestion && (
          <div className="das-mahavidya-faq__answer" aria-live="polite" data-testid="faq-answer-area">
            <h3>{selectedQuestion}</h3>
            {loading && (
              <p role="status" data-testid="faq-loading">AI Sevak is preparing an answer…</p>
            )}
            {!loading && answer && (
              <p data-testid="faq-answer">
                {answer.answer.split(/(\[[a-z][a-z0-9-]*\])/gi).map((part, index) => {
                  const citation = answer.citations.find(item => `[${item.id}]` === part);
                  const kind = citation ? safeCitationKind(citation.url) : null;
                  if (!citation || !kind) return part;
                  return kind === 'internal'
                    ? <Link key={`${citation.id}-${index}`} href={citation.url} title={citation.title}>{part}</Link>
                    : <a key={`${citation.id}-${index}`} href={citation.url} title={citation.title} target="_blank" rel="noopener noreferrer">{part}</a>;
                })}
              </p>
            )}
            {!loading && error && (
              <div role="alert">
                <p data-testid="faq-error">{error}</p>
                <button
                  className="das-mahavidya-faq__retry"
                  type="button"
                  onClick={() => void submitQuestion(selectedQuestion)}
                >
                  Try again
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
