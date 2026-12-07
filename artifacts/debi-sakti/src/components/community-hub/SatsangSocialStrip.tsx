import {
  SiFacebook,
  SiInstagram,
  SiTelegram,
  SiWhatsapp,
  SiYoutube,
} from "react-icons/si";
import { officialSocialAccounts } from "@/official-social-accounts";

const officialLinks = {
  whatsapp: officialSocialAccounts.find(account => account.id === "whatsapp-business")?.url,
  telegram: officialSocialAccounts.find(account => account.id === "telegram-channel")?.url,
  facebook: officialSocialAccounts.find(account => account.id === "facebook-page")?.url,
  instagram: officialSocialAccounts.find(account => account.id === "instagram")?.url,
} as const;

const socialItems = [
  { id: "whatsapp", label: "WhatsApp", href: officialLinks.whatsapp, Icon: SiWhatsapp },
  { id: "telegram", label: "Telegram", href: officialLinks.telegram, Icon: SiTelegram },
  { id: "facebook", label: "Facebook", href: officialLinks.facebook, Icon: SiFacebook },
  { id: "instagram", label: "Instagram", href: officialLinks.instagram, Icon: SiInstagram },
  { id: "youtube", label: "YouTube", href: null, Icon: SiYoutube },
] as const;

export default function SatsangSocialStrip() {
  return (
    <nav className="satsang-social-strip" aria-label="Official DEBI SAKTI social accounts" data-testid="satsang-social-strip">
      {socialItems.map(({ id, label, href, Icon }) => href ? (
        <a
          key={id}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open official DEBI SAKTI ${label} account`}
          title={label}
          data-testid={`link-satsang-official-${id}`}
        >
          <Icon aria-hidden="true" />
        </a>
      ) : (
        <span
          key={id}
          className="satsang-social-strip__unavailable"
          role="img"
          aria-label="YouTube official account link not provided"
          title="YouTube official link not configured"
          data-testid="satsang-official-youtube-unavailable"
        >
          <Icon aria-hidden="true" />
        </span>
      ))}
    </nav>
  );
}
