import { useEffect, useState } from "react";
import {
  Copy,
  Download,
  Facebook,
  Instagram,
  MessageCircle,
  Send,
  Share2,
  Sparkles,
} from "lucide-react";
import { useAdaptCommunitySocialCaption } from "@workspace/api-client-react";
import {
  buildSocialShareUrls,
  socialBridgePlatforms,
  type SocialBridgePlatform,
} from "./social-bridge";
import { createWatermarkedCommunityMedia, fetchAndWatermarkCommunityMedia } from "./satsang-media-watermark";
import "./social-bridge.css";

type AiPlatform = Extract<SocialBridgePlatform, "whatsapp" | "instagram" | "facebook" | "telegram">;

type Props = {
  title: string;
  caption: string;
  aiCaption?: string;
  shareUrl?: string | null;
  draft?: boolean;
  preferredPlatform?: string | null;
  mediaFile?: File | null;
  mediaUrl?: string | null;
  mediaFilename?: string | null;
  signedIn?: boolean;
  shareable?: boolean;
  allowAiAdapt?: boolean;
  compactChooser?: boolean;
  onApplyCaption?: (caption: string) => void;
};

const icons = {
  whatsapp: MessageCircle,
  instagram: Instagram,
  facebook: Facebook,
  telegram: Send,
} satisfies Record<SocialBridgePlatform, typeof MessageCircle>;

async function copyText(value: string) {
  if (!navigator.clipboard?.writeText) throw new Error("Clipboard access is unavailable.");
  await navigator.clipboard.writeText(value);
}

export default function SocialBridgeActions({
  title,
  caption,
  aiCaption,
  shareUrl = null,
  draft = false,
  preferredPlatform = null,
  mediaFile = null,
  mediaUrl = null,
  mediaFilename = null,
  signedIn = false,
  shareable = true,
  allowAiAdapt = false,
  compactChooser = false,
  onApplyCaption,
}: Props) {
  const [status, setStatus] = useState("");
  const [statusIsError, setStatusIsError] = useState(false);
  const [targetPlatform, setTargetPlatform] = useState<AiPlatform>("instagram");
  const [reviewCaption, setReviewCaption] = useState("");
  const [brandedMediaFile, setBrandedMediaFile] = useState<File | null>(null);
  const [mediaPreparing, setMediaPreparing] = useState(false);
  const [mediaError, setMediaError] = useState("");
  const adaptCaption = useAdaptCommunitySocialCaption();
  const shareUrls = buildSocialShareUrls(caption, shareUrl);
  const ready = caption.trim().length > 0;
  const readyForAi = (aiCaption ?? caption).trim().length > 0;
  const hasMedia = !!mediaFile || !!mediaUrl;
  const mediaReady = !hasMedia || !!brandedMediaFile;
  const orderedPlatforms = [...socialBridgePlatforms].sort((left, right) => {
    if (left.id === preferredPlatform) return -1;
    if (right.id === preferredPlatform) return 1;
    return 0;
  });

  const reportStatus = (message: string, isError = false) => {
    setStatus(message);
    setStatusIsError(isError);
  };

  useEffect(() => {
    let active = true;
    setBrandedMediaFile(null);
    setMediaError("");
    if (!mediaFile && !mediaUrl) {
      setMediaPreparing(false);
      return () => { active = false; };
    }

    setMediaPreparing(true);
    reportStatus("Preparing a branded media copy…");
    const preparation = mediaFile
      ? createWatermarkedCommunityMedia(mediaFile, mediaFile.name)
      : fetchAndWatermarkCommunityMedia(mediaUrl!, mediaFilename || "satsang-media");

    void preparation.then(file => {
      if (!active) return;
      setBrandedMediaFile(file);
      setMediaPreparing(false);
      reportStatus("Branded media is ready for supported share and download actions.");
    }).catch(error => {
      if (!active) return;
      const message = error instanceof Error ? error.message : "The branded media copy could not be prepared.";
      setMediaError(message);
      setMediaPreparing(false);
      reportStatus(message, true);
    });

    return () => { active = false; };
  }, [mediaFile, mediaFilename, mediaUrl]);

  const downloadMedia = () => {
    if (!brandedMediaFile) return;
    const objectUrl = URL.createObjectURL(brandedMediaFile);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = brandedMediaFile.name || "satsang-media-debi-sakti";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    reportStatus("Media download started. The file remains local until you choose where to share it.");
  };

  const openInstagram = async () => {
    if (!ready) return;
    if (hasMedia && !brandedMediaFile) {
      reportStatus(mediaError || "Wait for the branded media copy to finish before sharing.", true);
      return;
    }
    const files = brandedMediaFile ? [brandedMediaFile] : [];
    if (files.length && navigator.share && navigator.canShare?.({ files })) {
      try {
        await navigator.share({ title, text: caption, files });
        reportStatus("Device share sheet closed. Choose Instagram if available; DEBI SAKTI cannot confirm whether anything was sent.");
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          reportStatus("Device share sheet cancelled. DEBI SAKTI cannot confirm whether anything was sent.");
          return;
        }
        reportStatus("This device could not share the media directly. Download it and add it in Instagram.", true);
      }
    }
    window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer");
    if (brandedMediaFile) downloadMedia();
    try {
      await copyText(caption);
      reportStatus("Caption copied and Instagram opened. Instagram web does not support direct publishing; add the media and review the caption there.");
    } catch {
      reportStatus("Instagram opened, but the caption could not be copied. Instagram web does not support direct publishing.", true);
    }
  };

  const openDeviceShare = async () => {
    if (!ready) return;
    if (hasMedia && !brandedMediaFile) {
      reportStatus(mediaError || "Wait for the branded media copy to finish before sharing.", true);
      return;
    }
    if (!navigator.share) {
      reportStatus("This browser does not support the device share sheet. Use a platform button or copy the caption.", true);
      return;
    }
    try {
      const files = brandedMediaFile && navigator.canShare?.({ files: [brandedMediaFile] }) ? [brandedMediaFile] : undefined;
      await navigator.share({ title, text: caption, ...(shareUrl ? { url: shareUrl } : {}), ...(files ? { files } : {}) });
      reportStatus(hasMedia && !files
        ? "This browser could not attach media to the share. Use the watermarked download to add it manually."
        : "Device share sheet closed. DEBI SAKTI cannot confirm whether anything was sent.");
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        reportStatus("Device share sheet cancelled. DEBI SAKTI cannot confirm whether anything was sent.");
      } else {
        reportStatus("The device share sheet could not be opened. Nothing was sent by DEBI SAKTI.", true);
      }
    }
  };

  const adaptForPlatform = () => {
    if (!ready || !signedIn) return;
    reportStatus("");
    adaptCaption.mutate({
      data: { platform: targetPlatform, caption: (aiCaption ?? caption).trim() },
    }, {
      onSuccess: result => {
        setReviewCaption(result.caption);
        reportStatus("AI Sevak prepared a draft. Review it below before using or sharing it.");
      },
      onError: () => reportStatus("AI Sevak could not adapt this caption. Your draft was not saved or shared.", true),
    });
  };

  if (!shareable) {
    return (
      <section className="satsang-social-bridge satsang-social-bridge--private" aria-label="Share options">
        <p role="note">This post is in a private or unapproved Satsang. External sharing is unavailable to protect its visibility.</p>
      </section>
    );
  }

  return (
    <section className="satsang-social-bridge" aria-label="Share and connect actions" data-testid="satsang-social-bridge">
      <div className="satsang-social-bridge__actions" role="group" aria-label="Choose a sharing destination">
        {orderedPlatforms.map(platform => {
          const Icon = icons[platform.id];
          const href = platform.id === "whatsapp"
            ? shareUrls.whatsapp
            : platform.id === "telegram"
              ? shareUrls.telegram
              : platform.id === "facebook"
                ? shareUrls.facebook
                : null;
          if (platform.id === "instagram") {
            return (
              <button key={platform.id} type="button" disabled={!ready || !mediaReady} onClick={() => void openInstagram()} data-testid="button-social-share-instagram">
                <Icon size={16} aria-hidden="true" /><span>Instagram</span>
              </button>
            );
          }
          if (platform.id === "facebook" && !href) {
            return (
              <button key={platform.id} type="button" disabled={!ready} onClick={() => {
                const runtimeUrl = typeof window !== "undefined" ? `${window.location.origin}/community` : null;
                const runtimeShareUrl = buildSocialShareUrls(caption, runtimeUrl).facebook;
                if (!runtimeShareUrl) return;
                window.open(runtimeShareUrl, "_blank", "noopener,noreferrer");
                reportStatus("Opening the Facebook share composer. Sending or receipt is not tracked by DEBI SAKTI.");
              }} data-testid="button-social-share-facebook">
                <Icon size={16} aria-hidden="true" /><span>Facebook</span>
              </button>
            );
          }
          if (!href) return null;
          return (
            <a
              key={platform.id}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${platform.label} share composer`}
              onClick={() => reportStatus(
                hasMedia
                  ? `Opening the ${platform.label} share composer with the post link and text. Use More where your device supports sharing the branded media file.`
                  : `Opening the ${platform.label} share composer. Sending or receipt is not tracked by DEBI SAKTI.`,
              )}
              data-testid={`link-social-share-${platform.id}`}
            >
              <Icon size={16} aria-hidden="true" /><span>{platform.label}</span>
              {preferredPlatform === platform.id && <small>Preferred</small>}
            </a>
          );
        })}
        {!compactChooser && <button type="button" disabled={!shareUrl || draft} title={!shareUrl || draft ? "A Satsang post link is available after your post is saved." : undefined} onClick={() => {
          if (!shareUrl || draft) return;
          void copyText(shareUrl).then(
            () => reportStatus("Satsang link copied."),
            () => reportStatus("Could not copy the link. Check browser permissions and try again.", true),
          );
        }} data-testid="button-social-copy-link">
          <Copy size={16} aria-hidden="true" /><span>Copy link</span>
        </button>}
        <button type="button" disabled={!ready} onClick={() => {
          void copyText(caption).then(
            () => reportStatus("Caption copied. Nothing was published."),
            () => reportStatus("Could not copy the caption. Check browser permissions and try again.", true),
          );
        }} data-testid="button-social-copy-caption">
          <Copy size={16} aria-hidden="true" /><span>Copy caption</span>
        </button>
        {!compactChooser && <button type="button" disabled={!brandedMediaFile} title={!hasMedia ? "No downloadable media is attached to this content." : mediaPreparing ? "Preparing branded media…" : mediaError || undefined} onClick={downloadMedia} data-testid="button-social-download-media">
          <Download size={16} aria-hidden="true" /><span>Download media</span>
        </button>}
        <button type="button" disabled={!ready || (hasMedia && !mediaReady)} onClick={() => void openDeviceShare()} data-testid="button-social-more">
          <Share2 size={16} aria-hidden="true" /><span>More</span>
        </button>
      </div>
      {preferredPlatform && <small className="satsang-social-bridge__preference">Your preferred destination is listed first; it is a personal link preference, not an account connection.</small>}
      {draft && <small className="satsang-social-bridge__hint">This is an unsaved draft. External share actions may include the Satsang home page, not a link to this draft. Save the post before copying its permalink.</small>}
      {!shareUrl && !draft && <small className="satsang-social-bridge__hint">This content does not have a Satsang link yet.</small>}
      {allowAiAdapt && (
        <div className="satsang-social-bridge__ai">
          <label htmlFor="satsang-caption-platform"><Sparkles size={16} aria-hidden="true" /> Adapt with AI Sevak
            <select id="satsang-caption-platform" value={targetPlatform} onChange={event => setTargetPlatform(event.target.value as AiPlatform)} data-testid="select-ai-caption-platform">
              {socialBridgePlatforms.map(platform => <option key={platform.id} value={platform.id}>{platform.label}</option>)}
            </select>
          </label>
          <button type="button" disabled={!readyForAi || !signedIn || adaptCaption.isPending} onClick={adaptForPlatform} data-testid="button-ai-adapt-caption">
            {adaptCaption.isPending ? "Preparing draft…" : "Prepare caption"}
          </button>
          <small>Only this caption and platform choice are sent to the configured AI provider. Review the result before applying; it is not saved or shared automatically.</small>
          {reviewCaption && (
            <div className="satsang-social-bridge__review">
              <label htmlFor="satsang-ai-caption-review">Review and edit the AI draft
                <textarea id="satsang-ai-caption-review" maxLength={1200} rows={4} value={reviewCaption} onChange={event => setReviewCaption(event.target.value)} data-testid="textarea-ai-caption-review" />
              </label>
              <button type="button" disabled={!reviewCaption.trim()} onClick={() => {
                onApplyCaption?.(reviewCaption.trim());
                setReviewCaption("");
                reportStatus("Reviewed caption inserted into your editable Satsang draft. Share it only when ready.");
              }} data-testid="button-ai-apply-caption">Use reviewed caption in draft</button>
            </div>
          )}
        </div>
      )}
      <p className={`satsang-social-bridge__status${statusIsError ? " is-error" : ""}`} role={statusIsError ? "alert" : "status"} aria-live="polite" data-testid="status-social-bridge">
        {status}
      </p>
    </section>
  );
}
