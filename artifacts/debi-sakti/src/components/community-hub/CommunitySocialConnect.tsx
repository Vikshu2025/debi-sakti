import { useState, type FormEvent } from "react";
import { Copy, ExternalLink, Plus, Share2, Trash2 } from "lucide-react";
import { Link } from "wouter";
import "./community-hub.css";
import "./community-social-connect.css";

const platforms = [
  "WhatsApp",
  "Facebook",
  "Instagram",
  "LinkedIn",
  "YouTube",
  "X/Twitter",
  "Telegram",
  "Other",
] as const;

type Platform = (typeof platforms)[number];
type Visibility = "public" | "private";
type SocialPreviewItem = {
  id: number;
  platform: Platform;
  otherName?: string;
  url: string;
  visibility: Visibility;
};

function validateSocialUrl(rawValue: string): string | null {
  const value = rawValue.trim();
  if (!value) return "Enter a full HTTPS address.";
  try {
    const parsed = new URL(value);
    const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
    if (parsed.protocol !== "https:") return "Use an HTTPS address.";
    if (parsed.username || parsed.password) return "Links containing a username or password are not accepted.";
    if (!hostname || !hostname.includes(".")) return "Use a public website address, not a local host.";
    if (
      hostname === "localhost"
      || hostname.endsWith(".localhost")
      || hostname.endsWith(".local")
      || hostname.endsWith(".internal")
      || hostname.endsWith(".test")
      || hostname.endsWith(".invalid")
      || hostname.endsWith(".example")
      || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname)
      || hostname.startsWith("[")
    ) return "Local, private, and IP-address hosts are not accepted.";
    return parsed.toString();
  } catch {
    return "Enter a complete HTTPS address, such as https://example.org/profile.";
  }
}

export default function CommunitySocialConnect({ signedIn }: { signedIn: boolean }) {
  const [platform, setPlatform] = useState<Platform>("WhatsApp");
  const [otherName, setOtherName] = useState("");
  const [url, setUrl] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("private");
  const [items, setItems] = useState<SocialPreviewItem[]>([]);
  const [status, setStatus] = useState("");
  const [statusIsError, setStatusIsError] = useState(false);

  const addPreviewItem = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const safeUrl = validateSocialUrl(url);
    if (!safeUrl) {
      setStatus("Please check the URL. Only public HTTPS website addresses can be entered.");
      setStatusIsError(true);
      return;
    }
    if (platform === "Other" && !otherName.trim()) {
      setStatus("Enter the service name for this Other link.");
      setStatusIsError(true);
      return;
    }
    const item: SocialPreviewItem = {
      id: Date.now() + Math.random(),
      platform,
      ...(platform === "Other" ? { otherName: otherName.trim() } : {}),
      url: safeUrl,
      visibility,
    };
    setItems(current => [item, ...current]);
    setUrl("");
    setOtherName("");
    setStatus("Added to this preview only. This item is not saved or shared.");
    setStatusIsError(false);
  };

  const removeItem = (id: number) => {
    setItems(current => current.filter(item => item.id !== id));
    setStatus("Removed from this preview. Nothing was changed on your profile.");
    setStatusIsError(false);
  };

  const copyLink = async (item: SocialPreviewItem) => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard access is unavailable.");
      await navigator.clipboard.writeText(item.url);
      setStatus("Link copied at your request. It remains a preview item and was not posted anywhere.");
      setStatusIsError(false);
    } catch {
      setStatus("Could not copy the link. Check browser clipboard permissions and try again.");
      setStatusIsError(true);
    }
  };

  const shareLink = async (item: SocialPreviewItem) => {
    if (!navigator.share) {
      setStatus("This browser does not support the system share sheet. Copy the link instead.");
      setStatusIsError(true);
      return;
    }
    try {
      await navigator.share({ title: `${item.platform} link`, url: item.url });
      setStatus("Your browser handled the share request. DEBI SAKTI did not post this link.");
      setStatusIsError(false);
    } catch (shareError) {
      if (shareError instanceof Error && shareError.name === "AbortError") {
        setStatus("Share cancelled. Nothing was posted.");
        setStatusIsError(false);
      } else {
        setStatus("The browser could not open its share sheet. Nothing was posted.");
        setStatusIsError(true);
      }
    }
  };

  return (
    <section className="community-social" aria-labelledby="community-social-title" data-testid="community-social-connect">
      <div className="community-social__notice" role="note" data-testid="notice-social-preview-only">
        <span className="community-social__notice-mark" aria-hidden="true">P</span>
        <div>
          <strong>Social Connect · preview only · not saved</strong>
          <p>Social links are not part of the persistent Satsang profile yet. Entries stay in this component’s memory and disappear when you leave or refresh. They are never represented as saved or shared.</p>
        </div>
      </div>

      <header className="community-social__intro">
        <span className="community-hub__eyebrow">Your links · separate from Satsang profile</span>
        <h2 id="community-social-title">Social Connect</h2>
        <p>Add a public-facing link for people who want to follow your work beyond Satsang. Each link has a separate visibility preview; these settings are not active or saved yet and do not change your persistent profile visibility, Puja details, address, or payment information.</p>
      </header>

      <div className="community-social__layout">
        <section className="community-social__column community-social__column--links" aria-labelledby="community-social-list-title">
          <header className="community-social__column-head">
            <span className="community-social__count">Preview items · {items.length}</span>
            <h3 id="community-social-list-title">Your social links</h3>
            <p>Each entry is clearly marked as preview-only. Public/private here is independent for every link.</p>
          </header>
          {items.length ? (
            <div className="community-social__entry-list">
              {items.map(item => (
                <article className="community-social__entry" key={item.id} data-testid={`card-social-preview-${item.id}`}>
                  <div className="community-social__entry-top">
                    <div className="community-social__entry-title">
                      <strong>{item.platform === "Other" ? item.otherName : item.platform}</strong>
                      <a className="community-social__entry-url" href={item.url} target="_blank" rel="noopener noreferrer" data-testid={`link-social-preview-${item.id}`}>
                        {item.url}<ExternalLink size={12} aria-label="opens in a new tab" />
                      </a>
                    </div>
                    <span className={`community-social__visibility-tag${item.visibility === "private" ? " community-social__visibility-tag--private" : ""}`}>
                      {item.visibility} preview
                    </span>
                  </div>
                  <span className="community-social__item-preview">Preview only · not saved</span>
                  <div className="community-social__entry-actions">
                    <button type="button" className="community-social__action" onClick={() => void copyLink(item)} data-testid={`button-copy-social-${item.id}`}>
                      <Copy size={13} aria-hidden="true" /> Copy link
                    </button>
                    <button type="button" className="community-social__action" onClick={() => void shareLink(item)} data-testid={`button-share-social-${item.id}`}>
                      <Share2 size={13} aria-hidden="true" /> Share from browser
                    </button>
                    <button type="button" className="community-social__action community-social__action--remove" onClick={() => removeItem(item.id)} aria-label={`Remove ${item.platform === "Other" ? item.otherName : item.platform} preview link`} data-testid={`button-remove-social-${item.id}`}>
                      <Trash2 size={13} aria-hidden="true" /> Remove
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="community-social__empty" data-testid="empty-social-preview-links">
              <strong>No preview links yet</strong>
              Add a link to see how an independent visibility setting appears. It will not be saved.
            </div>
          )}
        </section>

        <section className="community-social__column community-social__column--form" aria-labelledby="community-social-add-title">
          <header className="community-social__column-head">
            <span className="community-hub__eyebrow">Memory only</span>
            <h3 id="community-social-add-title">Add a link</h3>
            <p>Use a complete HTTPS address. No connection to the platform is made.</p>
          </header>
          {signedIn ? <form className="community-social__form" onSubmit={addPreviewItem} noValidate>
            <label className="community-social__field-label" htmlFor="social-platform">Platform
              <select id="social-platform" className="community-social__field" value={platform} onChange={event => setPlatform(event.target.value as Platform)} data-testid="select-social-platform">
                {platforms.map(option => <option key={option} value={option}>{option}</option>)}
              </select>
            </label>
            {platform === "Other" && (
              <label className="community-social__field-label" htmlFor="social-other-name">Service name
                <input id="social-other-name" className="community-social__field" value={otherName} onChange={event => setOtherName(event.target.value)} maxLength={60} placeholder="Name this service" data-testid="input-social-other-name" />
              </label>
            )}
            <label className="community-social__field-label" htmlFor="social-url">HTTPS link
              <input id="social-url" className="community-social__field" type="url" inputMode="url" autoComplete="url" maxLength={2000} value={url} onChange={event => setUrl(event.target.value)} placeholder="https://…" aria-describedby="social-url-help" data-testid="input-social-url" />
            </label>
            <small id="social-url-help" className="community-social__privacy-note" style={{ border: 0, margin: 0, padding: 0 }}>Public website addresses only. Local and private hosts, IP addresses, and URLs with embedded credentials are rejected.</small>
            <fieldset className="community-social__visibility">
              <legend>Preview visibility for this link</legend>
              <label><input type="radio" name="social-visibility" value="public" checked={visibility === "public"} onChange={() => setVisibility("public")} data-testid="radio-social-visibility-public" /> Public (preview)</label>
              <label><input type="radio" name="social-visibility" value="private" checked={visibility === "private"} onChange={() => setVisibility("private")} data-testid="radio-social-visibility-private" /> Private (preview)</label>
            </fieldset>
            <button className="community-social__submit" type="submit" data-testid="button-add-social-preview">
              <Plus size={15} aria-hidden="true" /> Add to preview
            </button>
          </form> : (
            <div className="community-social__signin">
              <p>Sign in with your verified DEBI SAKTI account to preview your own links. Social Connect changes are not saved in this milestone.</p>
              <Link className="community-social__submit" href="/sign-in" data-testid="link-social-sign-in">Sign in</Link>
            </div>
          )}
          <p className={`community-social__status${statusIsError ? " community-social__status--error" : ""}`} role={statusIsError ? "alert" : "status"} aria-live="polite" data-testid="status-social-preview">
            {status}
          </p>
        </section>

        <aside className="community-social__column community-social__column--guide" aria-labelledby="community-social-guide-title">
          <header className="community-social__column-head">
            <span className="community-hub__eyebrow">A clear boundary</span>
            <h3 id="community-social-guide-title">What this preview does</h3>
            <p>Social Connect is an independent preview, not a profile setting or integration.</p>
          </header>
          <ol className="community-social__guide-list">
            <li><span>01</span><span><strong>Nothing persists.</strong> Links exist only in component memory and are cleared on refresh or navigation.</span></li>
            <li><span>02</span><span><strong>Visibility is link-specific.</strong> Choosing public or private here does not alter your Satsang profile visibility.</span></li>
            <li><span>03</span><span><strong>Share is your choice.</strong> Browser copy/share tools run only after you request them; no link is posted to a platform.</span></li>
          </ol>
          <p className="community-social__privacy-note">Puja information, saved addresses, and payment details remain separate from these preview links.</p>
        </aside>
      </div>
    </section>
  );
}
