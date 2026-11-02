import { useState } from 'react';
import './remedy-page.css';

const remedyTopics = ['Vedic', 'Tantrik', 'Jyotish'] as const;

export function RemedyPage() {
  const [selectedTopic, setSelectedTopic] = useState<(typeof remedyTopics)[number] | null>(null);

  return (
    <>
      <section className="remedy-banner" aria-label="Kriya / Remedy banner">
        <h1 className="remedy-banner__heading">Kriya / Remedy</h1>
        <img
          src="/visuals/kriya-remedy-banner-user.jpg"
          alt="User-supplied Kriya / Remedy banner artwork."
          width={2096}
          height={1184}
          fetchPriority="high"
        />
      </section>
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
