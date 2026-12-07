import { useEffect, useState, type ChangeEvent } from "react";
import { ImagePlus } from "lucide-react";
import "./profile-cover-photo.css";

export default function ProfileCoverPhoto() {
  const [profilePhotoPreview, setProfilePhotoPreview] = useState<string | null>(null);
  const [photoNotice, setPhotoNotice] = useState("Choose a photo to preview. It will not be saved.");

  useEffect(() => {
    if (!profilePhotoPreview) return;
    return () => URL.revokeObjectURL(profilePhotoPreview);
  }, [profilePhotoPreview]);

  function previewProfilePhoto(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoNotice("Choose an image file. Nothing has been saved.");
      return;
    }
    setProfilePhotoPreview(URL.createObjectURL(file));
    setPhotoNotice("Photo preview only — it is not saved and will clear when you leave or reload.");
  }

  return (
    <section
      className="profile-cover"
      aria-label="DEBI SAKTI Profile cover and photo preview"
      data-testid="platform-profile-cover"
    >
      <div className="profile-cover__frame">
        <img
          className="profile-cover__image"
          src="/visuals/user-dashboard-cover-user.jpg"
          alt="User-supplied storybook illustration of an autumn village square and The Happy Prince statue."
          data-testid="img-platform-profile-cover"
        />
        <label className="profile-cover__photo-picker" data-testid="platform-profile-photo-picker">
          {profilePhotoPreview ? (
            <img
              className="profile-cover__photo-image"
              src={profilePhotoPreview}
              alt="Selected DEBI SAKTI profile photo preview; not saved"
              data-testid="img-platform-profile-photo-preview"
            />
          ) : (
            <span className="profile-cover__photo-prompt">
              <ImagePlus size={20} aria-hidden="true" />
              <span>Add photo</span>
            </span>
          )}
          <input
            className="profile-cover__photo-input"
            type="file"
            accept="image/*"
            aria-label="Choose a DEBI SAKTI profile photo from your device"
            aria-describedby="platform-profile-photo-note"
            onChange={previewProfilePhoto}
            data-testid="input-platform-profile-photo"
          />
        </label>
      </div>
      <p
        className="profile-cover__photo-note"
        id="platform-profile-photo-note"
        role="status"
        data-testid="platform-profile-photo-note"
      >
        {photoNotice}
      </p>
    </section>
  );
}
