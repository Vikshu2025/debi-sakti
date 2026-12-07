import { assetManifest } from '../asset-provenance';
import type { Promotion } from './PromotionSlot';

export const kaliPujaPromotionPath = '/promotions/kali-puja-mahalakshmi';
export const secondPromotionPath = '/promotions/specimen-two';

const firstArtworkPath = '/visuals/debi-sakti-kali-puja-mahalakshmi-promo-user.jpg';
const secondArtworkPath = '/visuals/debi-sakti-promo-specimen-2-user.jpg';

const firstArtwork = assetManifest.find(asset => asset.filename === firstArtworkPath);
const secondArtwork = assetManifest.find(asset => asset.filename === secondArtworkPath);

if (!firstArtwork) throw new Error('Promotion artwork provenance is missing.');
if (!secondArtwork) throw new Error('Second promotion artwork provenance is missing.');

/** Shared owner-supplied specimen promotions; no paid placement status is confirmed. */
export const specimenPromotions: readonly Promotion[] = [
  {
    title: 'View details for the existing user-supplied promotional artwork',
    description: '',
    href: kaliPujaPromotionPath,
    image: {
      src: firstArtworkPath,
      alt: firstArtwork.alt,
      width: firstArtwork.pixels.width,
      height: firstArtwork.pixels.height,
    },
  },
  {
    title: 'View details for the user-supplied Maa Bagalamukhi promotion',
    description: '',
    href: secondPromotionPath,
    image: {
      src: secondArtworkPath,
      alt: secondArtwork.alt,
      width: secondArtwork.pixels.width,
      height: secondArtwork.pixels.height,
    },
  },
];
