import { ArrowUpRight, AtSign, BookOpen, UsersRound } from "lucide-react";
import {
  FaInstagram,
  FaLinkedinIn,
  FaLink,
  FaTelegramPlane,
  FaTwitter,
  FaWhatsapp,
  FaYoutube,
} from "react-icons/fa";
import "./community-profile-preview.css";

const previewCommunities = [
  { name: "Wisdom in Everyday Life", detail: "Reflection · Learning" },
  { name: "Seva & Shared Care", detail: "Service · Satsang" },
];

const previewPosts = [
  {
    category: "Reflection",
    copy: "A quiet moment of gratitude can change the way we meet the day.",
  },
  {
    category: "Service",
    copy: "Small acts of care are also a way of keeping devotion close.",
  },
];

const previewSocialLinks = [
  { platform: "WhatsApp", label: "@ananyasen", Icon: FaWhatsapp },
  { platform: "Facebook", label: "Ananya Sen", Icon: FaLink },
  { platform: "Instagram", label: "@ananya.reflects", Icon: FaInstagram },
  { platform: "LinkedIn", label: "Ananya Sen", Icon: FaLinkedinIn },
  { platform: "YouTube", label: "Ananya’s reflections", Icon: FaYoutube },
  { platform: "X/Twitter", label: "@ananya_sen", Icon: FaTwitter },
  { platform: "Telegram", label: "Ananya Sen", Icon: FaTelegramPlane },
  { platform: "Other", label: "Satsang website", Icon: FaLink },
];

export default function CommunityProfileIllustrativePreview() {
  return (
    <section
      className="community-profile-preview"
      aria-label="Illustrative Satsang profile sections"
      data-testid="community-profile-illustrative-preview"
    >
      <div className="community-profile-preview__sections">
        <section className="community-profile-preview__panel" aria-labelledby="community-profile-communities-title">
          <header className="community-profile-preview__section-head">
            <span className="community-profile-preview__section-mark"><UsersRound size={16} aria-hidden="true" /></span>
            <div>
              <span className="community-profile-preview__eyebrow">Illustrative preview</span>
              <h3 id="community-profile-communities-title">My Satsangs</h3>
            </div>
          </header>
          <ul className="community-profile-preview__community-list">
            {previewCommunities.map(community => (
              <li key={community.name}>
                <span className="community-profile-preview__community-mark" aria-hidden="true">{community.name.slice(0, 1)}</span>
                <span><strong>{community.name}</strong><small>{community.detail} · sample</small></span>
              </li>
            ))}
          </ul>
          <p className="community-profile-preview__fine-print">Example Satsangs only. No membership data is shown or implied.</p>
        </section>

        <section className="community-profile-preview__panel" aria-labelledby="community-profile-posts-title">
          <header className="community-profile-preview__section-head">
            <span className="community-profile-preview__section-mark"><BookOpen size={16} aria-hidden="true" /></span>
            <div>
              <span className="community-profile-preview__eyebrow">Sample posts · not published</span>
              <h3 id="community-profile-posts-title">My Posts / Contributions</h3>
            </div>
          </header>
          <div className="community-profile-preview__posts">
            {previewPosts.map(post => (
              <article className="community-profile-preview__post" key={post.copy}>
                <span>{post.category} · sample</span>
                <p>{post.copy}</p>
              </article>
            ))}
          </div>
          <p className="community-profile-preview__fine-print">These examples are not fetched from a feed, attributed to a member, or persisted.</p>
        </section>

        <section className="community-profile-preview__panel community-profile-preview__social" aria-labelledby="community-profile-social-title">
          <header className="community-profile-preview__section-head">
            <span className="community-profile-preview__section-mark"><AtSign size={16} aria-hidden="true" /></span>
            <div>
              <span className="community-profile-preview__eyebrow">Illustrative links · not saved</span>
              <h3 id="community-profile-social-title">Social Connect showcase</h3>
            </div>
          </header>
          <p className="community-profile-preview__social-intro">A visual example of how a link directory could appear. These are labels only, not active links or connected accounts.</p>
          <ul className="community-profile-preview__social-list">
            {previewSocialLinks.map(({ platform, label, Icon }) => (
              <li key={platform}>
                <span className="community-profile-preview__platform"><Icon size={15} aria-hidden="true" />{platform}</span>
                <span>{label}<ArrowUpRight size={13} aria-hidden="true" /></span>
              </li>
            ))}
          </ul>
          <p className="community-profile-preview__fine-print">Preview links are illustrative, not saved, and cannot be opened from this showcase.</p>
        </section>
      </div>
    </section>
  );
}
