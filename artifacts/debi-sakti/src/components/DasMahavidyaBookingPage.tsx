import { assetManifest } from '../asset-provenance';
import { DeityPujaBookingPage } from './DeityPujaBookingPage';
import { dasMahavidyaBookingPath } from './DasMahavidyaPujaDetailsPage';

export { dasMahavidyaBookingPath };

const dasMahavidyaImage = '/visuals/puja-das-mahavidya-design-user.jpg';
const dasMahavidyaImageInfo = assetManifest.find(asset => asset.filename === dasMahavidyaImage);
if (!dasMahavidyaImageInfo) {
  throw new Error('Das Mahavidya booking artwork provenance is missing.');
}
const bookingImageInfo = dasMahavidyaImageInfo;

export function DasMahavidyaBookingPage() {
  return (
    <DeityPujaBookingPage
      deityName="Das Mahavidya"
      deitySlug="das-mahavidya"
      bookingMode="platform-scheduled"
      useTileStyle
      profileImage={{
        src: dasMahavidyaImage,
        alt: bookingImageInfo.alt,
        width: bookingImageInfo.pixels.width,
        height: bookingImageInfo.pixels.height,
      }}
      relatedHref="/puja-seva"
      relatedLabel="All Puja & Seva"
    />
  );
}
