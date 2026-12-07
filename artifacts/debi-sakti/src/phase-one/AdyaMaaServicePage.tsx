import { assetManifest } from '../asset-provenance';
import { adyaMaaInformationPath } from '../launch-menu';
import { DeityPujaBookingPage } from '../components/DeityPujaBookingPage';

const adyaProfileImage = '/visuals/maa-adya-profile-user.jpg';
const adyaProfileImageInfo = assetManifest.find(asset => asset.filename === adyaProfileImage)!;
if (!adyaProfileImageInfo) throw new Error('Maa Adya profile image provenance is missing.');

export function AdyaMaaServicePage() {
  return (
    <DeityPujaBookingPage
      deityName="Maa Adya"
      deitySlug="adya"
      profileImage={{
        src: adyaProfileImage,
        alt: adyaProfileImageInfo.alt,
        width: adyaProfileImageInfo.pixels.width,
        height: adyaProfileImageInfo.pixels.height,
      }}
      informationHref={adyaMaaInformationPath}
      relatedHref="/devis"
      relatedLabel="All Deities"
      showSharedInformationTiles
    />
  );
}
