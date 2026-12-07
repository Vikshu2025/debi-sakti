import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { usePlatformIdentity, usePlatformUserId } from "./clerk-ui-context";
import ProfileCoverPhoto from "./ProfileCoverPhoto";
import {
  appendSocialLink,
  clearCommunicationDraft as resetCommunicationDraft,
  clearProfessionalDraft as resetProfessionalDraft,
  createEmptyPrivateProfileDraft,
  removeSocialLink,
  type PrivateProfileDraft,
} from "./private-profile-draft";
import "./unified-profile.css";

type SatsangProfile = {
  id: string;
  displayName: string;
  bio: string;
  visibility: "public" | "private";
  satsangDisplayName?: string;
  useSatsangDisplayName?: boolean;
  createdAt: string;
  updatedAt: string;
};

export type SatsangProfileFormState = {
  useSatsangDisplayName: boolean;
  satsangDisplayName: string;
};

export function getSatsangProfileFormState(
  profile: Pick<SatsangProfile, "displayName" | "satsangDisplayName" | "useSatsangDisplayName"> | null,
  profileName: string | null | undefined,
): SatsangProfileFormState {
  if (!profile) return { useSatsangDisplayName: false, satsangDisplayName: "" };
  if (profile.useSatsangDisplayName !== undefined) {
    return {
      useSatsangDisplayName: profile.useSatsangDisplayName,
      satsangDisplayName: profile.useSatsangDisplayName
        ? profile.satsangDisplayName ?? profile.displayName
        : "",
    };
  }
  const customName = profile.satsangDisplayName ?? (
    profile.useSatsangDisplayName ? profile.displayName : ""
  );
  const customNameIsDistinct = Boolean(customName.trim())
    && customName.trim() !== (profileName ?? "").trim();
  return {
    useSatsangDisplayName: customNameIsDistinct,
    satsangDisplayName: customNameIsDistinct ? customName : "",
  };
}

async function requestProfile(signal?: AbortSignal): Promise<SatsangProfile | null> {
  const response = await fetch("/api/community/profile", {
    method: "GET",
    credentials: "same-origin",
    cache: "no-store",
    signal,
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof body.message === "string" ? body.message : "Your profile could not be loaded.";
    throw new Error(message);
  }
  return body.profile ?? null;
}

export default function UnifiedProfilePage() {
  const platformUserId = usePlatformUserId();
  const { identity, status: identityStatus, error: identityError, saveProfileName } = usePlatformIdentity();
  const [profileName, setProfileName] = useState(identity?.profileName ?? "");
  const [profile, setProfile] = useState<SatsangProfile | null>(null);
  const [useSatsangDisplayName, setUseSatsangDisplayName] = useState(false);
  const [satsangDisplayName, setSatsangDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [visibility, setVisibility] = useState<"public" | "private">("private");
  const [privateProfileDraft, setPrivateProfileDraft] = useState<PrivateProfileDraft>(createEmptyPrivateProfileDraft);
  const nextSocialLinkId = useRef(1);
  const [profileLoading, setProfileLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const updatePrivateProfileField = (
    field: Exclude<keyof PrivateProfileDraft, "socialLinks">,
    value: string,
  ) => {
    setPrivateProfileDraft(current => ({ ...current, [field]: value }));
  };

  const clearCommunicationDraft = () => {
    setPrivateProfileDraft(resetCommunicationDraft);
  };

  const clearProfessionalDraft = () => {
    setPrivateProfileDraft(resetProfessionalDraft);
  };

  useEffect(() => {
    setPrivateProfileDraft(createEmptyPrivateProfileDraft());
    nextSocialLinkId.current = 1;
  }, [platformUserId]);

  useEffect(() => {
    setProfileName(identity?.profileName ?? "");
  }, [identity?.profileName]);

  const loadProfile = useCallback(async (signal?: AbortSignal) => {
    if (!platformUserId) {
      setProfile(null);
      setBio("");
      setVisibility("private");
      setUseSatsangDisplayName(false);
      setSatsangDisplayName("");
      setPrivateProfileDraft(createEmptyPrivateProfileDraft());
      return;
    }
    setProfileLoading(true);
    setError("");
    try {
      const saved = await requestProfile(signal);
      if (signal?.aborted) return;
      setProfile(saved);
      setBio(saved?.bio ?? "");
      setVisibility(saved?.visibility ?? "private");
      const aliasState = getSatsangProfileFormState(saved, null);
      setUseSatsangDisplayName(aliasState.useSatsangDisplayName);
      setSatsangDisplayName(aliasState.satsangDisplayName);
    } catch (loadError) {
      if (!signal?.aborted) {
        setError(loadError instanceof Error ? loadError.message : "Your profile could not be loaded.");
      }
    } finally {
      if (!signal?.aborted) setProfileLoading(false);
    }
  }, [platformUserId]);

  useEffect(() => {
    const controller = new AbortController();
    void loadProfile(controller.signal);
    return () => controller.abort();
  }, [loadProfile]);

  const saveChanges = async () => {
    if (busy || !platformUserId) return;
    setBusy(true);
    setError("");
    setNotice("");
    let profileNameForSatsang = profileName.trim();
    let platformNameSaved = false;
    try {
      const currentProfileName = identity?.profileName ?? "";
      if (profileNameForSatsang !== currentProfileName) {
        if (!profileNameForSatsang) {
          throw new Error("Profile Name cannot be blank.");
        }
        if (identityStatus !== "ready") {
          throw new Error(identityError || "Your DEBI SAKTI identity is not available, so Profile Name changes cannot be saved yet.");
        }
        const updatedIdentity = await saveProfileName(profileNameForSatsang);
        profileNameForSatsang = updatedIdentity.profileName ?? profileNameForSatsang;
        setProfileName(profileNameForSatsang);
        platformNameSaved = true;
      }

      const trimmedAlias = useSatsangDisplayName ? satsangDisplayName.trim() : "";
      const effectiveDisplayName = trimmedAlias || profileNameForSatsang || profile?.displayName || "";
      if (!effectiveDisplayName) {
        throw new Error("Add a Profile Name or choose a Satsang Display Name before saving.");
      }

      const response = await fetch("/api/community/profile", {
        method: "PUT",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: effectiveDisplayName,
          bio,
          visibility,
          useSatsangDisplayName,
          satsangDisplayName: trimmedAlias,
        }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(typeof body.message === "string" ? body.message : "Your profile could not be saved.");
      }
      const saved = body.profile as SatsangProfile;
      setProfile(saved);
      setBio(saved.bio);
      setVisibility(saved.visibility);
      const aliasState = getSatsangProfileFormState(saved, profileNameForSatsang);
      setUseSatsangDisplayName(aliasState.useSatsangDisplayName);
      setSatsangDisplayName(aliasState.satsangDisplayName);
      setNotice("Your profile was saved.");
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : "Your profile could not be saved.";
      setError(platformNameSaved
        ? `Your Profile Name was saved, but your Satsang settings were not. ${message} Your entries are still here; please retry.`
        : `${message} Your entries are still here; please retry.`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="unified-profile page-container" aria-label="Profile settings" data-testid="unified-profile-page">
      <ProfileCoverPhoto />

      {!platformUserId ? (
        <section className="unified-profile__card unified-profile__signin" aria-labelledby="unified-profile-signin-title">
          <h2 id="unified-profile-signin-title">Sign in to manage your profile</h2>
          <p>Your profile settings are private to your signed-in account.</p>
          <Link href="/sign-in" className="unified-profile__button" data-testid="link-unified-profile-sign-in">Sign in</Link>
        </section>
      ) : (
        <>
          {profileLoading && <p className="unified-profile__status" role="status">Loading your profile…</p>}
          <section className="unified-profile__card" aria-label="DEBI SAKTI identity details">
            <p className="unified-profile__id"><span>DEBI SAKTI ID</span><strong data-testid="platform-ds-id-value">{identity?.dsId ?? "Not available yet"}</strong></p>
            <label className="unified-profile__field">
              <span>Profile Name</span>
              <input
                value={profileName}
                onChange={event => setProfileName(event.target.value)}
                maxLength={80}
                autoComplete="nickname"
                data-testid="input-unified-profile-name"
                aria-describedby="unified-profile-name-help"
              />
            </label>
            <p id="unified-profile-name-help" className="unified-profile__help">This name is editable and separate from your permanent ID. It is not required to be unique.</p>
            {identityStatus === "loading" && <p className="unified-profile__status" role="status">Checking your DEBI SAKTI identity…</p>}
            {identityError && <p className="unified-profile__warning" role="status">{identityError}</p>}
          </section>

          <section className="unified-profile__card" aria-labelledby="unified-profile-satsang-title">
            <div className="unified-profile__section-heading">
              <span className="unified-profile__step">02</span>
              <div>
                <h2 id="unified-profile-satsang-title">Satsang profile</h2>
                <p>Your Satsang display name and short bio are separate from private account and service records.</p>
              </div>
            </div>
            <label className="unified-profile__toggle">
              <input
                type="checkbox"
                checked={useSatsangDisplayName}
                onChange={event => setUseSatsangDisplayName(event.target.checked)}
                data-testid="checkbox-use-satsang-display-name"
              />
              <span>Use a different display name in Satsang</span>
            </label>
            {useSatsangDisplayName && (
              <label className="unified-profile__field">
                <span>Satsang Display Name</span>
                <input
                  value={satsangDisplayName}
                  onChange={event => setSatsangDisplayName(event.target.value)}
                  maxLength={80}
                  autoComplete="nickname"
                  data-testid="input-satsang-display-name"
                  aria-describedby="satsang-display-name-help"
                />
                <small id="satsang-display-name-help">If this is blank, Satsang will use your Profile Name.</small>
              </label>
            )}
            <label className="unified-profile__field">
              <span>Short Bio (optional)</span>
              <textarea
                value={bio}
                onChange={event => setBio(event.target.value)}
                maxLength={240}
                rows={4}
                data-testid="textarea-unified-profile-bio"
              />
              <small>Optional · up to 240 characters.</small>
            </label>
            <fieldset className="unified-profile__visibility" data-testid="fieldset-profile-visibility">
              <legend>Profile visibility</legend>
              <label>
                <input type="radio" name="unified-profile-visibility" value="private" checked={visibility === "private"} onChange={() => setVisibility("private")} data-testid="radio-profile-private" />
                <span><strong>Private</strong><small>Your profile information is hidden from public Satsang profile and feed surfaces. You can still use Satsang and other DEBI SAKTI services.</small></span>
              </label>
              <label>
                <input type="radio" name="unified-profile-visibility" value="public" checked={visibility === "public"} onChange={() => setVisibility("public")} data-testid="radio-profile-public" />
                <span><strong>Public</strong><small>Only your selected display name and short bio are shown on public profile surfaces. Account, contact, booking, payment, and transaction records remain private.</small></span>
              </label>
            </fieldset>
            <button
              type="button"
              className="unified-profile__button"
              disabled={busy || profileLoading}
              onClick={() => void saveChanges()}
              data-testid="button-save-unified-profile"
            >
              {busy ? "Saving…" : profile ? "Save profile changes" : "Create profile"}
            </button>
            {error && <p className="unified-profile__error" role="alert">{error}</p>}
            {notice && <p className="unified-profile__success" role="status">{notice}</p>}
            {!profileLoading && !error && <p className="unified-profile__help">Visibility is private until you choose Public and save.</p>}
          </section>

          <section className="unified-profile__card" aria-labelledby="unified-profile-communication-title" data-testid="profile-communication-details">
            <div className="unified-profile__section-heading">
              <span className="unified-profile__step">03</span>
              <div>
                <h2 id="unified-profile-communication-title">Communication Details</h2>
                <p>Optional details for your own reference. These are not shown on public profiles.</p>
              </div>
            </div>
            <div id="private-details-storage-blocked" className="unified-profile__storage-warning" role="status" data-testid="private-details-storage-blocked">
              <strong>Private details storage is not enabled in this Preview.</strong>
              <span>This form is a temporary visual draft only. Nothing here is sent or saved, and entries clear when you leave or reload. Do not enter real contact details yet.</span>
            </div>

            <fieldset className="unified-profile__detail-group">
              <legend>Postal address <span>(optional)</span></legend>
              <div className="unified-profile__fields-grid">
                <label className="unified-profile__field">
                  <span>Address line 1</span>
                  <input value={privateProfileDraft.addressLine1} onChange={event => updatePrivateProfileField("addressLine1", event.target.value)} autoComplete="address-line1" data-testid="input-private-address-line-1" />
                </label>
                <label className="unified-profile__field">
                  <span>Address line 2</span>
                  <input value={privateProfileDraft.addressLine2} onChange={event => updatePrivateProfileField("addressLine2", event.target.value)} autoComplete="address-line2" data-testid="input-private-address-line-2" />
                </label>
                <label className="unified-profile__field">
                  <span>Locality</span>
                  <input value={privateProfileDraft.locality} onChange={event => updatePrivateProfileField("locality", event.target.value)} autoComplete="address-level4" data-testid="input-private-locality" />
                </label>
                <label className="unified-profile__field">
                  <span>City / town</span>
                  <input value={privateProfileDraft.city} onChange={event => updatePrivateProfileField("city", event.target.value)} autoComplete="address-level2" data-testid="input-private-city" />
                </label>
                <label className="unified-profile__field">
                  <span>District (if applicable)</span>
                  <input value={privateProfileDraft.district} onChange={event => updatePrivateProfileField("district", event.target.value)} data-testid="input-private-district" />
                </label>
                <label className="unified-profile__field">
                  <span>State / province</span>
                  <input value={privateProfileDraft.state} onChange={event => updatePrivateProfileField("state", event.target.value)} autoComplete="address-level1" data-testid="input-private-state" />
                </label>
                <label className="unified-profile__field">
                  <span>PIN / postal code</span>
                  <input value={privateProfileDraft.postalCode} onChange={event => updatePrivateProfileField("postalCode", event.target.value)} autoComplete="postal-code" data-testid="input-private-postal-code" />
                </label>
                <label className="unified-profile__field">
                  <span>Country</span>
                  <input value={privateProfileDraft.country} onChange={event => updatePrivateProfileField("country", event.target.value)} autoComplete="country-name" data-testid="input-private-country" />
                </label>
              </div>
            </fieldset>

            <div className="unified-profile__fields-grid">
              <label className="unified-profile__field">
                <span>Mobile / contact number</span>
                <input type="tel" value={privateProfileDraft.mobile} onChange={event => updatePrivateProfileField("mobile", event.target.value)} autoComplete="tel" data-testid="input-private-mobile" />
              </label>
              <label className="unified-profile__field">
                <span>Email address</span>
                <input type="email" value={privateProfileDraft.email} onChange={event => updatePrivateProfileField("email", event.target.value)} autoComplete="email" data-testid="input-private-email" />
              </label>
            </div>

            <fieldset className="unified-profile__detail-group">
              <legend>Social links <span>(optional · add as many as needed)</span></legend>
              {privateProfileDraft.socialLinks.length === 0 && (
                <p className="unified-profile__empty-links">No social links added to this temporary draft.</p>
              )}
              <div className="unified-profile__social-links-list">
                {privateProfileDraft.socialLinks.map((link, index) => (
                  <div className="unified-profile__social-link-row" key={link.id} data-testid="private-social-link-row">
                    <label className="unified-profile__field">
                      <span>Platform</span>
                      <select
                        value={link.platform}
                        onChange={event => setPrivateProfileDraft(current => ({
                          ...current,
                          socialLinks: current.socialLinks.map(item => item.id === link.id ? { ...item, platform: event.target.value } : item),
                        }))}
                        aria-label={`Platform for social link ${index + 1}`}
                        data-testid="select-private-social-platform"
                      >
                        <option value="">Select a platform</option>
                        <option value="WhatsApp">WhatsApp</option>
                        <option value="Facebook">Facebook</option>
                        <option value="Instagram">Instagram</option>
                        <option value="LinkedIn">LinkedIn</option>
                        <option value="YouTube">YouTube</option>
                        <option value="X">X</option>
                        <option value="Telegram">Telegram</option>
                        <option value="Other">Other</option>
                      </select>
                    </label>
                    <label className="unified-profile__field">
                      <span>Profile URL</span>
                      <input
                        type="url"
                        value={link.url}
                        onChange={event => setPrivateProfileDraft(current => ({
                          ...current,
                          socialLinks: current.socialLinks.map(item => item.id === link.id ? { ...item, url: event.target.value } : item),
                        }))}
                        placeholder="https://"
                        autoComplete="url"
                        aria-label={`Profile URL for social link ${index + 1}`}
                        data-testid="input-private-social-url"
                      />
                    </label>
                    <button
                      type="button"
                      className="unified-profile__secondary-button unified-profile__remove-link"
                      onClick={() => setPrivateProfileDraft(current => ({
                        ...current,
                        socialLinks: removeSocialLink(current.socialLinks, link.id),
                      }))}
                      aria-label={`Remove social link ${index + 1}`}
                      data-testid="button-remove-social-link"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="unified-profile__secondary-button"
                onClick={() => setPrivateProfileDraft(current => ({
                  ...current,
                  socialLinks: appendSocialLink(current.socialLinks, `profile-social-${nextSocialLinkId.current++}`),
                }))}
                data-testid="button-add-social-link"
              >
                + Add another social link
              </button>
            </fieldset>

            <label className="unified-profile__field">
              <span>Other communication details</span>
              <textarea value={privateProfileDraft.otherCommunicationDetails} onChange={event => updatePrivateProfileField("otherCommunicationDetails", event.target.value)} rows={3} data-testid="textarea-private-other-communication" />
            </label>
            <button type="button" className="unified-profile__secondary-button" onClick={clearCommunicationDraft} data-testid="button-clear-communication-draft">
              Clear communication draft
            </button>
            <button type="button" className="unified-profile__button unified-profile__button--blocked" disabled aria-describedby="private-details-storage-blocked" data-testid="button-save-communication-details">
              Save communication details (unavailable)
            </button>
          </section>

          <section className="unified-profile__card" aria-labelledby="unified-profile-professional-title" data-testid="profile-professional-details">
            <div className="unified-profile__section-heading">
              <span className="unified-profile__step">04</span>
              <div>
                <h2 id="unified-profile-professional-title">Professional / Occupational Information</h2>
                <p>Every field is optional and remains private in this Preview.</p>
              </div>
            </div>
            <div className="unified-profile__storage-warning" role="note">
              <strong>Not saved or shared.</strong>
              <span>These temporary draft values are not sent to an API and will be cleared when you leave or reload.</span>
            </div>
            <div className="unified-profile__fields-grid">
              <label className="unified-profile__field">
                <span>Profession / occupation</span>
                <input value={privateProfileDraft.profession} onChange={event => updatePrivateProfileField("profession", event.target.value)} autoComplete="organization-title" data-testid="input-private-profession" />
              </label>
              <label className="unified-profile__field">
                <span>Designation / role</span>
                <input value={privateProfileDraft.designation} onChange={event => updatePrivateProfileField("designation", event.target.value)} data-testid="input-private-designation" />
              </label>
              <label className="unified-profile__field">
                <span>Organisation / business</span>
                <input value={privateProfileDraft.organisation} onChange={event => updatePrivateProfileField("organisation", event.target.value)} autoComplete="organization" data-testid="input-private-organisation" />
              </label>
              <label className="unified-profile__field">
                <span>Industry / area of work</span>
                <input value={privateProfileDraft.industry} onChange={event => updatePrivateProfileField("industry", event.target.value)} data-testid="input-private-industry" />
              </label>
              <label className="unified-profile__field">
                <span>Professional website / portfolio</span>
                <input type="url" value={privateProfileDraft.professionalWebsite} onChange={event => updatePrivateProfileField("professionalWebsite", event.target.value)} placeholder="https://" autoComplete="url" data-testid="input-private-professional-website" />
              </label>
            </div>
            <button type="button" className="unified-profile__secondary-button" onClick={clearProfessionalDraft} data-testid="button-clear-professional-draft">
              Clear professional draft
            </button>
            <button type="button" className="unified-profile__button unified-profile__button--blocked" disabled aria-describedby="private-details-storage-blocked" data-testid="button-save-professional-details">
              Save professional information (unavailable)
            </button>
          </section>

          <aside className="unified-profile__note" aria-label="Privacy information">
            Changing your Satsang display name does not change your DEBI SAKTI identity. Private details above are excluded from public profile responses. Private profiles can still sign in, participate in Satsang, book pujas, and use other services.
          </aside>
          <aside className="unified-profile__social-link" aria-label="Social Connect">
            <strong>Share / Connect</strong>
            <span>Manage private personal profile links and share Satsang content; direct publishing is not enabled.</span>
            <Link href="/community/social-connect">Open My Social Connections</Link>
          </aside>
        </>
      )}
    </main>
  );
}
