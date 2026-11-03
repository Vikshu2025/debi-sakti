import { Link } from 'wouter';
import { adyaMaaInformationPath } from '../launch-menu';

export function AdyaMaaServicePage() {
  return (
    <>
      <div className="page-hero">
        <div className="wrap">
          <div className="eyebrow">DEBI SAKTI · Service</div>
          <h1>Adya Maa</h1>
          <p>Service details have not yet been configured for Adya Maa.</p>
        </div>
      </div>
      <section className="section">
        <div className="wrap">
          <div className="notice" role="status">
            No approved Adya Maa service, package, price or availability is configured. Booking is unavailable.
          </div>
          <p>
            <Link className="btn btn-outline" href={adyaMaaInformationPath}>Know Your Deity</Link>
          </p>
        </div>
      </section>
    </>
  );
}
