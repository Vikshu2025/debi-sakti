import { Link } from 'wouter';
import { ArrowRight } from 'lucide-react';
import { deviTiles } from '../data';
import { moreDeityItems } from '../launch-menu';
import './launch-selections.css';

export function DeitySelectionPage() {
  return (
    <>
      <div className="page-hero">
        <div className="wrap">
          <div className="eyebrow">DEBI SAKTI · Deity</div>
          <h1>Choose a Deity</h1>
          <p>Open an existing deity entry. Page A and “Know Your Deity” are available where configured.</p>
        </div>
      </div>
      <section className="section">
        <div className="wrap">
          <div className="launch-selection__grid">
            {deviTiles.map((deity) => (
              <article className="card launch-selection__card" key={deity.href}>
                <div className="card-body">
                  <span className="eyebrow">{deity.type}</span>
                  <h2>{deity.name}</h2>
                  <p>{deity.subtitle}</p>
                  <Link className="btn-quiet" href={deity.href} aria-label={`Open ${deity.name}`}>
                    Explore existing entry <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export function MoreDeitiesPage() {
  return (
    <>
      <div className="page-hero">
        <div className="wrap">
          <div className="eyebrow">DEBI SAKTI · More</div>
          <h1>More Deities</h1>
          <p>Open the existing Page A or “Know Your Deity” page where available.</p>
        </div>
      </div>
      <section className="section">
        <div className="wrap launch-selection__grid launch-selection__grid--more">
          {moreDeityItems.map((deity) => (
            <article className="card launch-selection__card" key={deity.name}>
              <div className="card-body">
                <span className="eyebrow">Deity</span>
                <h2>{deity.name}</h2>
                {'pageA' in deity ? (
                  <div className="launch-selection__actions">
                    <Link className="btn btn-outline" href={deity.pageA}>{deity.name} · Page A</Link>
                    <Link className="btn-quiet" href={deity.pageB}>Know Your Deity</Link>
                  </div>
                ) : (
                  <>
                    <Link className="btn btn-outline" href={deity.information}>Open existing information</Link>
                    <p className="data-note">{deity.unavailableNote}</p>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
