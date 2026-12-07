import * as React from 'react';
import { Link } from 'wouter';
import { SiFacebook, SiInstagram, SiTelegram, SiWhatsapp } from 'react-icons/si';
import type { IconType } from 'react-icons';
import { officialSocialAccountsPath } from '../official-social-accounts';

const footerLogo = '/brand/debi-sakti-approved-master.jpg';

const socialPlatforms: { id: string; label: string; Icon: IconType }[] = [
  { id: 'instagram', label: 'Instagram', Icon: SiInstagram },
  { id: 'facebook', label: 'Facebook', Icon: SiFacebook },
  { id: 'telegram', label: 'Telegram', Icon: SiTelegram },
  { id: 'whatsapp', label: 'WhatsApp', Icon: SiWhatsapp },
];

const exploreLinks = [
  { label: 'Our approach', href: '/about' },
  { label: 'Help centre', href: '/help' },
  { label: 'Contact', href: '/contact' },
  { label: 'Services & availability', href: '/services' },
  { label: 'Connect with DEBI SAKTI', href: officialSocialAccountsPath },
  { label: 'Prototype admin', href: '/admin' },
] as const;

const legalLinks = [
  { label: 'Privacy Policy · draft', href: '/privacy-policy' },
  { label: 'Terms & Conditions · draft', href: '/terms-and-conditions' },
  { label: 'Refund & Cancellation · draft', href: '/refund-cancellation' },
  { label: 'Internal legal review · draft', href: '/legal-review-checklist' },
] as const;

function SocialPlatformLink({ id, label, Icon }: (typeof socialPlatforms)[number]) {
  const accessibleName = `Open DEBI SAKTI Connect for official ${label} details`;
  return (
    <Link
      className="global-footer__social-link"
      href={officialSocialAccountsPath}
      aria-label={accessibleName}
      title={accessibleName}
      data-testid={`footer-social-${id}`}
    >
      <Icon className="global-footer__social-icon" aria-hidden="true" focusable="false" />
    </Link>
  );
}

export default function GlobalFooter() {
  return (
    <footer className="footer" data-testid="global-footer">
      <div className="wrap">
        <div className="global-footer__main">
          <section className="global-footer__brand" aria-label="DEBI SAKTI">
            <img
              className="global-footer__logo"
              src={footerLogo}
              alt="DEBI SAKTI — The Divine Within"
              width="75"
            />
            <div className="global-footer__brand-copy">
              <p className="global-footer__tagline">One Shakti. Many Forms. A Living Connection.</p>
              <p className="global-footer__description">
                A digital cultural platform for discovering and preserving living traditions.
              </p>
            </div>
          </section>

          <nav className="global-footer__explore" aria-label="Footer information links">
            <h2>Explore</h2>
            <ul>
              {exploreLinks.map(link => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <section className="global-footer__social" aria-labelledby="global-footer-social-heading">
            <h2 id="global-footer-social-heading">Social &amp; Community</h2>
            <ul>
              {socialPlatforms.map(platform => (
                <li key={platform.id}>
                  <SocialPlatformLink {...platform} />
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="global-footer__bottom">
          <div className="global-footer__legal">
            <span>© 2026 DEBI SAKTI · Website preview</span>
            <span>Operated by Vikshu Foundation, a Section 8 company.</span>
            <span>Respecting many traditions, sources and Satsang experiences.</span>
          </div>
          <nav className="global-footer__legal-links" aria-label="Legal information">
            {legalLinks.map(link => (
              <Link key={link.href} href={link.href}>{link.label}</Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
