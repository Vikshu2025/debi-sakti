import {
  SiFacebook,
  SiInstagram,
  SiTelegram,
  SiWhatsapp,
} from 'react-icons/si';
import { ArrowUpRight, Send, ShieldCheck } from 'lucide-react';
import { officialSocialAccounts } from '../official-social-accounts';
import type { OfficialSocialAccount } from '../official-social-accounts';

const accountIcons = {
  Instagram: SiInstagram,
  Facebook: SiFacebook,
  Telegram: SiTelegram,
  WhatsApp: SiWhatsapp,
};

const connectPageStyles = `
  .connect-page {
    --connect-ink: #421a2e;
    --connect-muted: #726267;
    --connect-line: #e7dbce;
    --connect-paper: #fffdf8;
    --connect-plum: #8d174c;
    color: #33282c;
    background:
      radial-gradient(ellipse at 92% 6%, rgba(176, 148, 99, .12), transparent 28rem),
      #faf7f0;
    min-height: 72vh;
    padding: clamp(32px, 6vw, 76px) 0 clamp(54px, 8vw, 100px);
  }
  .connect-wrap { width: min(1050px, calc(100% - 40px)); margin: 0 auto; }
  .connect-hero {
    position: relative;
    overflow: hidden;
    padding: clamp(28px, 6vw, 58px);
    border: 1px solid #e6d9c9;
    background: linear-gradient(115deg, #f2e9dc 0%, #fbf6ec 68%, #f3e8df 100%);
  }
  .connect-hero:after {
    content: "";
    position: absolute;
    width: 270px;
    height: 270px;
    right: -72px;
    top: -115px;
    border: 1px solid rgba(141, 23, 76, .17);
    border-radius: 50%;
    box-shadow: 0 0 0 25px rgba(141, 23, 76, .035), 0 0 0 52px rgba(141, 23, 76, .025);
    pointer-events: none;
  }
  .connect-kicker {
    display: inline-flex;
    gap: 9px;
    align-items: center;
    color: var(--connect-plum);
    font-size: var(--type-label);
    font-weight: var(--weight-extrabold);
    letter-spacing: var(--tracking-wide);
    text-transform: uppercase;
  }
  .connect-kicker:before { content: ""; width: 27px; height: 1px; background: #ac8e5a; }
  .connect-hero h1 {
    position: relative;
    z-index: 1;
    max-width: 700px;
    margin: 17px 0 13px;
    color: var(--connect-ink);
    font: var(--weight-medium) var(--type-page-title)/var(--leading-tight) var(--app-font-serif);
    letter-spacing: var(--tracking-tight);
  }
  .connect-hero > p {
    position: relative;
    z-index: 1;
    max-width: 590px;
    margin: 0;
    color: #63565a;
    font-size: var(--type-body);
    line-height: var(--leading-relaxed);
  }
  .connect-trust {
    display: flex;
    align-items: flex-start;
    gap: 11px;
    max-width: 610px;
    margin-top: 26px;
    padding-top: 18px;
    border-top: 1px solid rgba(128, 89, 81, .2);
    color: #6c5c60;
    font-size: var(--type-secondary);
    line-height: var(--leading-relaxed);
  }
  .connect-trust svg { flex: none; margin-top: 1px; color: #8d174c; }
  .connect-list-head {
    display: flex;
    align-items: end;
    justify-content: space-between;
    gap: 20px;
    margin: 43px 0 18px;
  }
  .connect-list-head h2 {
    margin: 7px 0 0;
    color: var(--connect-ink);
    font: var(--weight-medium) var(--type-section-heading)/var(--leading-heading) var(--app-font-serif);
    letter-spacing: var(--tracking-tight);
  }
  .connect-list-head p { margin: 0 0 3px; color: var(--connect-muted); font-size: var(--type-secondary); }
  .connect-account-list { display: grid; gap: 12px; }
  .connect-account {
    display: grid;
    grid-template-columns: 54px minmax(0, 1fr) auto;
    align-items: center;
    gap: 18px;
    padding: 20px 23px;
    border: 1px solid var(--connect-line);
    background: var(--connect-paper);
    transition: transform .2s ease, border-color .2s ease, box-shadow .2s ease;
    animation: connect-rise .45s both;
  }
  .connect-account:nth-child(2) { animation-delay: 45ms; }
  .connect-account:nth-child(3) { animation-delay: 90ms; }
  .connect-account:nth-child(4) { animation-delay: 135ms; }
  .connect-account:nth-child(5) { animation-delay: 180ms; }
  .connect-account:hover {
    transform: translateY(-2px);
    border-color: #cdb6ac;
    box-shadow: 0 9px 24px rgba(74, 36, 48, .06);
  }
  .connect-icon {
    width: 52px;
    height: 52px;
    display: grid;
    place-items: center;
    color: #7d2047;
    background: #f6e9e9;
    border: 1px solid #efdcdf;
    border-radius: 50%;
  }
  .connect-icon svg { width: 22px; height: 22px; }
  .connect-account[data-account-id="whatsapp-business"] .connect-icon {
    color: #48684d;
    background: #edf1e8;
    border-color: #dce6d7;
  }
  .connect-account[data-account-id^="telegram-"] .connect-icon {
    color: #477083;
    background: #e9f0f1;
    border-color: #d9e5e7;
  }
  .connect-account-copy { min-width: 0; }
  .connect-account-label {
    display: block;
    margin-bottom: 4px;
    color: #8b6b62;
    font-size: var(--type-caption);
    font-weight: var(--weight-extrabold);
    letter-spacing: var(--tracking-wide);
    text-transform: uppercase;
  }
  .connect-account h3 {
    margin: 0;
    color: var(--connect-ink);
    font: var(--weight-semibold) var(--type-subheading)/var(--leading-heading) var(--app-font-serif);
  }
  .connect-handle { margin: 3px 0 0; color: #78696b; font-size: var(--type-caption); overflow-wrap: anywhere; }
  .connect-description { margin: 8px 0 0; color: #6d6063; font-size: var(--type-secondary); line-height: var(--leading-body); }
  .connect-link {
    display: inline-flex;
    min-height: 43px;
    align-items: center;
    justify-content: center;
    gap: 9px;
    padding: 0 16px;
    border: 1px solid #9a4567;
    border-radius: 999px;
    color: #791540;
    background: #fffaf3;
    font-size: var(--type-button);
    font-weight: var(--weight-extrabold);
    white-space: nowrap;
    transition: color .18s ease, background .18s ease, transform .18s ease;
  }
  .connect-link:hover { color: #fff8ee; background: #791540; transform: translateY(-1px); }
  .connect-link:focus-visible { outline: 3px solid #b09463; outline-offset: 3px; }
  .connect-link svg { width: 15px; height: 15px; }
  .connect-footnote {
    margin-top: 25px;
    padding: 17px 20px;
    border-left: 2px solid #b09463;
    color: #66595c;
    background: #f3ece2;
    font-size: var(--type-caption);
    line-height: var(--leading-relaxed);
  }
  .connect-footnote strong { color: #4a303d; }
  @keyframes connect-rise {
    from { opacity: 0; transform: translateY(9px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @media (max-width: 680px) {
    .connect-wrap { width: min(100% - 28px, 540px); }
    .connect-page { padding-top: 22px; }
    .connect-hero { padding: 22px 19px; }
    .connect-hero:after { width: 190px; height: 190px; right: -105px; top: -88px; }
    .connect-hero h1 { margin: 12px 0 10px; font-size: var(--type-page-title); }
    .connect-trust { margin-top: 18px; padding-top: 14px; }
    .connect-list-head { align-items: start; flex-direction: column; gap: 8px; margin-top: 25px; }
    .connect-account { grid-template-columns: 45px minmax(0, 1fr); gap: 13px; padding: 17px 15px; }
    .connect-icon { width: 44px; height: 44px; }
    .connect-icon svg { width: 19px; height: 19px; }
    .connect-account h3 { font-size: var(--type-subheading); }
    .connect-link { grid-column: 2; justify-self: start; min-height: 40px; margin-top: 2px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .connect-account { animation: none; transition: none; }
    .connect-link { transition: none; }
  }
`;

function AccountCard({ account }: { account: OfficialSocialAccount }) {
  const Icon = accountIcons[account.platform];
  const contactAction = account.id === 'whatsapp-business';

  return (
    <article
      className="connect-account"
      data-account-id={account.id}
      data-testid={`card-account-${account.id}`}
    >
      <span className="connect-icon" aria-hidden="true">
        <Icon />
      </span>
      <div className="connect-account-copy">
        <span className="connect-account-label">{account.accountType}</span>
        <h3>{account.displayName}</h3>
        {account.username && <p className="connect-handle">{account.username}</p>}
        <p className="connect-description">{account.description}</p>
      </div>
      <a
        className="connect-link"
        href={account.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${account.actionLabel}: ${account.displayName}${account.username ? `, ${account.username}` : ''} (opens in a new tab)`}
        data-testid={`link-account-${account.id}`}
      >
        {contactAction ? <Send aria-hidden="true" /> : null}
        <span>{account.actionLabel}</span>
        <ArrowUpRight aria-hidden="true" />
      </a>
    </article>
  );
}

export default function ConnectWithDebiSaktiPage() {
  return (
    <div className="connect-page" data-testid="page-connect-with-debi-sakti">
      <style>{connectPageStyles}</style>
      <div className="connect-wrap">
        <header className="connect-hero" data-testid="panel-connect-intro">
          <span className="connect-kicker">Stay connected</span>
          <h1>Connect with DEBI SAKTI</h1>
          <p>
            Follow our official social accounts for devotional updates, cultural
            stories and ways to stay close to the DEBI SAKTI community.
          </p>
          <div className="connect-trust" data-testid="text-connect-account-note">
            <ShieldCheck size={17} aria-hidden="true" />
            <span>
              These are the account links shared by DEBI SAKTI. Each link opens
              the relevant platform in a new tab.
            </span>
          </div>
        </header>

        <section aria-labelledby="connect-accounts-title">
          <div className="connect-list-head">
            <div>
              <span className="connect-kicker">Our channels</span>
              <h2 id="connect-accounts-title">Choose how to connect</h2>
            </div>
            <p>{officialSocialAccounts.length} official account links</p>
          </div>
          <div className="connect-account-list" data-testid="list-official-accounts">
            {officialSocialAccounts.map(account => (
              <AccountCard key={account.id} account={account} />
            ))}
          </div>
        </section>

        <aside className="connect-footnote" data-testid="note-telegram-options">
          <strong>Telegram, two ways.</strong> The broadcast channel shares
          announcements; the interactive bot is a direct conversation. Choose
          the one that suits you.
        </aside>
      </div>
    </div>
  );
}
