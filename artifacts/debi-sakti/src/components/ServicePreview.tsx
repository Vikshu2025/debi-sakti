import { Link } from 'wouter';
import { entities } from '../data';

export function ServicePreview({ slug }: { slug: string }) {
  const service = entities.services.find(item => item.href.endsWith(`/${slug}`));
  return <><div className="page-hero"><div className="wrap">
    <span className="eyebrow">Practice & Practitioner · service preview</span>
    <h1>{service?.name || 'Puja & Seva'}</h1>
    <p>Explore practice and service concepts. No practitioner is assigned and no ritual is performed through this preview.</p>
  </div></div><section className="section"><div className="wrap grid grid-2">
    <div className="story-card"><h2 className="serif">Requests & scheduling · coming soon</h2>
      <p>Availability, duration, location, experience, fees and practitioner verification require confirmation. Existing service descriptions and amounts are illustrative only.</p>
      <p>Secure accounts, authorization, consent, server validation and reviewed persistent storage are required before requests can open. Do not share personal intentions, health information or contact details here.</p>
      <button className="btn" disabled>REQUEST / BOOK · COMING SOON</button>
    </div><div className="story-card"><h2 className="serif">Consent and care</h2>
      <p>No unsafe, unlawful, coercive or non-consensual practices are supported, including Tantra Kriya. No guaranteed outcome, medical benefit or completed ritual is claimed.</p>
      <p>No booking reference, payment or confirmation is generated.</p>
      <Link className="btn btn-outline" href="/practice-practitioner">EXPLORE PRACTICE & PRACTITIONER</Link>
    </div>
  </div></section></>;
}
