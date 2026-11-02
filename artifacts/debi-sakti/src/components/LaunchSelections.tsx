import { Link } from 'wouter';
import { ArrowRight } from 'lucide-react';
import { moreDeityItems } from '../launch-menu';
import './launch-selections.css';

const deityBannerPath = '/visuals/deity-selection-banner-user.jpg';

export function DeitySelectionPage() {
  return (
    <>
      <section className="deity-selection-banner" aria-label="Deity banner">
        <h1 className="deity-selection-banner__heading">Deity</h1>
        <img
          src={deityBannerPath}
          alt="User-supplied Deity banner artwork."
          width={2096}
          height={1184}
          fetchPriority="high"
        />
      </section>
      <section className="section">
        <div className="wrap">
          <div className="launch-selection__grid">
            {moreDeityItems.map((deity) => (
              <article className="card launch-selection__card" key={deity.name}>
                <div className="card-body">
                  <h2>{deity.name}</h2>
                  {'pageA' in deity ? (
                    <div className="launch-selection__actions">
                      <Link className="btn btn-outline" href={deity.pageA} aria-label={`Open ${deity.name} Page A`}>{deity.name} · Page A</Link>
                      <Link className="btn-quiet" href={deity.pageB}>Know Your Deity <ArrowRight size={14} aria-hidden="true" /></Link>
                    </div>
                  ) : (
                    <>
                      <Link className="btn btn-outline" href={deity.information} aria-label={`Open ${deity.name} information`}>Open existing information</Link>
                      <p className="data-note">{deity.unavailableNote}</p>
                    </>
                  )}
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
