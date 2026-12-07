import { Link } from 'wouter';
import { formatServiceDuration, formatServicePrice, serviceCatalog } from '../service-catalog';

export function ServicePreview({ slug }: { slug: string }) {
  const service = serviceCatalog.find(item => item.id === slug);
  if (!service) {
    return <div className="page-hero"><div className="wrap">
      <span className="eyebrow">Puja & Kriya · service preview</span>
      <h1>Service preview unavailable</h1>
      <p>This service is not in the approved demo catalogue.</p>
      <Link className="btn btn-outline" href="/puja-seva">Return to Puja & Kriya</Link>
    </div></div>;
  }
  const duration = formatServiceDuration(service);
  return <><div className="page-hero"><div className="wrap">
    <span className="eyebrow">Puja & Kriya · service preview</span>
    <h1>{service.name}</h1>
    <p>{service.description}. No Acharya is assigned and no ritual is performed through this preview.</p>
  </div></div><section className="section"><div className="wrap grid grid-2">
    <div className="story-card" data-testid="service-catalog-details"><h2 className="serif">Catalogue details · demo only</h2>
      <p><strong>Category:</strong> {service.category}</p>
      <p><strong>Price:</strong> {formatServicePrice(service)} · {service.price.status === 'illustrative-demo' ? 'illustrative/demo, not a confirmed live price' : 'unconfigured'}</p>
      <p><strong>Duration:</strong> {duration ? `${duration} · illustrative/demo, not confirmed` : 'Not configured'}</p>
      <p><strong>Bidhi choices:</strong> {service.bidhi.applies === null ? 'Applicability unconfigured; no approved options configured.' : service.bidhi.allowedOptions.join(', ') || 'No options configured.'}</p>
      <p><strong>Required Acharya specialisation:</strong> {service.requiredAcharyaSpecialisation || 'Not configured'}</p>
      <p><strong>Acharya eligibility:</strong> {service.acharyaEligibility.status}; no eligibility criteria or provider verification configured.</p>
      <p><strong>Availability:</strong> {service.availability.status}; no live availability configured.</p>
      <p><strong>Fulfilment:</strong> {service.fulfilment.status}; no fulfilment rules configured.</p>
      <p><strong>Lifecycle:</strong> {service.lifecycleStatus}; not a live service.</p>
      {service.name === 'Kriya' && <div data-testid="kriya-bidhi-choices">
        <h3>Kriya Bidhi choices</h3>
        <p>These owner-supplied choice labels are informational only. Details, availability, requests and booking are not configured.</p>
        <ul>{service.bidhi.allowedOptions.map(option => <li key={option}>{option} · not configured / not bookable</li>)}</ul>
      </div>}
    </div>
    <div className="story-card"><h2 className="serif">Requests & scheduling · coming soon</h2>
      <p>Availability, duration, location, experience, fees and practitioner verification require confirmation. Existing service descriptions and amounts are illustrative only.</p>
      <p>Secure accounts, authorization, consent, server validation and reviewed persistent storage are required before requests can open. Do not share personal intentions, health information or contact details here.</p>
      <button className="btn" disabled={!service.actions.requestEnabled || !service.actions.bookingEnabled}>REQUEST / BOOK · COMING SOON</button>
    </div><div className="story-card"><h2 className="serif">Consent and care</h2>
      <p>No unsafe, unlawful, coercive or non-consensual practices are supported, including Tantra Kriya. No guaranteed outcome, medical benefit or completed ritual is claimed.</p>
      <p>No booking reference, payment or confirmation is generated.</p>
      <Link className="btn btn-outline" href="/practice-practitioner">EXPLORE KRIYA & ACHARYA</Link>
    </div>
  </div></section></>;
}
