export type SocialBridgePlatform = "whatsapp" | "instagram" | "facebook" | "telegram";

export const socialBridgePlatforms: ReadonlyArray<{
  id: SocialBridgePlatform;
  label: string;
}> = [
  { id: "whatsapp", label: "WhatsApp" },
  { id: "instagram", label: "Instagram" },
  { id: "facebook", label: "Facebook" },
  { id: "telegram", label: "Telegram" },
];

export function communityPostPermalink(origin: string, postId: string) {
  return new URL(`/community/posts/${encodeURIComponent(postId)}`, origin).toString();
}

export function buildSocialShareUrls(caption: string, shareUrl: string | null) {
  const text = caption.trim();
  const lines = [text, shareUrl].filter(Boolean).join("\n");
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(lines)}`;
  const telegramParams = new URLSearchParams({ text });
  if (shareUrl) telegramParams.set("url", shareUrl);
  const facebook = shareUrl
    ? `https://www.facebook.com/sharer/sharer.php?${new URLSearchParams({ u: shareUrl, quote: text })}`
    : null;

  return {
    whatsapp,
    telegram: `https://t.me/share/url?${telegramParams}`,
    facebook,
  };
}
