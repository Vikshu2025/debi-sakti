import { useState } from 'react';
import './remedy-page.css';

const remedyTopics = ['Vedic', 'Tantrik', 'Jyotish'] as const;

export function RemedyPage() {
  const [selectedTopic, setSelectedTopic] = useState<(typeof remedyTopics)[number] | null>(null);

  return (
    <>
      <div className="page-hero">
        <div className="wrap">
          <div className="eyebrow">DEBI SAKTI · Remedy</div>
          <h1>Remedy</h1>
        </div>
      </div>
      <section className="section" aria-label="Remedy topics">
        <div className="wrap">
          <div className="remedy-topics">
            {remedyTopics.map((topic) => (
              <button
                className="card remedy-topic"
                type="button"
                key={topic}
                aria-pressed={selectedTopic === topic}
                onClick={() => setSelectedTopic(topic)}
              >
                {topic}
              </button>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
