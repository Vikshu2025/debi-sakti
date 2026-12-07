import { assetManifest } from '../asset-provenance';
import { DeityPujaBookingPage } from './DeityPujaBookingPage';
import { taraKnowYourDeityPath } from '../phase-one/mahavidya-content';

export const maaTaraServicePath = '/puja-seva/tara';
const taraImage = '/visuals/maa-tara-devotional-user.jpg';
const taraImageInfo = assetManifest.find(asset => asset.filename === taraImage)!;
if (!taraImageInfo) throw new Error('Maa Tara image provenance is missing.');

export function MaaTaraServicePage() {
  return (
    <DeityPujaBookingPage
      deityName="Maa Tara"
      deitySlug="tara"
      profileImage={{
        src: taraImage,
        alt: taraImageInfo.alt,
        width: taraImageInfo.pixels.width,
        height: taraImageInfo.pixels.height,
      }}
      informationHref={taraKnowYourDeityPath}
      relatedHref="/dash-mahavidya"
      relatedLabel="All Dash Mahavidya"
      showSharedInformationTiles
    />
  );
}
