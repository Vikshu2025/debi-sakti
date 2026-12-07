export type LocationDirections = {
  text: string;
  lang: 'bn' | 'en';
  map:
    | {
        kind: 'coordinates';
        ariaLabel: string;
        mapTitle: string;
        embedUrl: string;
        searchUrl: string;
        directionsUrl: string;
        openLabel: string;
        coordinates: string;
        caption: string;
      }
    | {
        kind: 'place-search';
        ariaLabel: string;
        warning: string;
        searchUrl: string;
        linkLabel: string;
      };
};

export const kaliLocationDirections: LocationDirections = {
  text: `কালীঘাট হলো ভারতের পশ্চিমবঙ্গ রাজ্যের দক্ষিণ কলকাতার একটি অন্যতম ঐতিহাসিক এবং ঘনবসতিপূর্ণ এলাকা। এটি বিশ্ববিখ্যাত কালীঘাট কালী মন্দিরের জন্য পরিচিত। এই মন্দির আদি গঙ্গার (হুগলি নদীর আদি প্রবাহ) তীরে অবস্থিত।
পিনকোড: কালীঘাট এলাকার প্রধান পিনকোড হলো ৭০০০২৬ (পার্শ্ববর্তী এলাকাভেদে ৭০০০২৫ এবং ৭০০০২৯-ও প্রযোজ্য)।`,
  lang: 'bn',
  map: {
    kind: 'coordinates',
    ariaLabel: 'Kalighat Kali Temple map preview',
    mapTitle: 'Map preview for Kalighat Kali Temple at 22.52034° N, 88.34342° E',
    embedUrl: 'https://www.openstreetmap.org/export/embed.html?bbox=88.33842%2C22.51534%2C88.34842%2C22.52534&layer=mapnik&marker=22.52034%2C88.34342',
    searchUrl: 'https://www.google.com/maps/search/?api=1&query=22.52034%2C88.34342',
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=22.52034%2C88.34342',
    openLabel: 'Open Kalighat Kali Temple in Google Maps at 22.52034° N, 88.34342° E (opens in a new tab)',
    coordinates: '22.52034° N, 88.34342° E',
    caption: 'Kalighat Kali Temple at coordinates 22.52034° N, 88.34342° E.',
  },
};

export const taraLocationDirections: LocationDirections = {
  text: 'Tarapith, Birbhum, West Bengal, near the Dwarka River, coordinates approximately 24.11° N, 87.80° E, nearest city/railway hub Rampurhat.',
  lang: 'en',
  map: {
    kind: 'place-search',
    ariaLabel: 'Tarapith map preview',
    warning: 'Exact temple pin not verified; map preview pending location verification.',
    searchUrl: 'https://www.google.com/maps/search/?api=1&query=Tarapith%2C+Birbhum%2C+West+Bengal',
    linkLabel: 'Search Tarapith on a map (place-name search; opens in a new tab)',
  },
};

// Temple pages use the owner's requested spelling while the Know Your Deity
// page keeps its existing Tara location wording and behavior unchanged.
export const tarapeethTempleLocationDirections: LocationDirections = {
  text: 'Tarapeeth, Birbhum, West Bengal, near the Dwarka River, coordinates approximately 24.11° N, 87.80° E, nearest city/railway hub Rampurhat.',
  lang: 'en',
  map: {
    kind: 'place-search',
    ariaLabel: 'Tarapeeth map preview',
    warning: 'Exact temple pin not verified; map preview pending location verification.',
    searchUrl: 'https://www.google.com/maps/search/?api=1&query=Tarapeeth%2C+Birbhum%2C+West+Bengal',
    linkLabel: 'Search Tarapeeth on a map (place-name search; opens in a new tab)',
  },
};

export const bhavatariniLocationDirections: LocationDirections = {
  text: 'দক্ষিণেশ্বর কালী মন্দির কলকাতার উত্তরে হুগলি নদীর পূর্ব তীরে দক্ষিণেশ্বর নামক অঞ্চলে অবস্থিত। \nঠিকানা: দক্ষিণেশ্বর, কামারহাটি, উত্তর ২৪ পরগনা জেলা, কলকাতা - ৭০০০৩৫, পশ্চিমবঙ্গ, ভারত ।',
  lang: 'bn',
  map: {
    kind: 'coordinates',
    ariaLabel: 'Dakshineswar Temple map preview',
    mapTitle: 'Map preview for Dakshineswar Temple at 22.6550° N, 88.3578° E',
    embedUrl: 'https://www.openstreetmap.org/export/embed.html?bbox=88.3528%2C22.6500%2C88.3628%2C22.6600&layer=mapnik&marker=22.6550%2C88.3578',
    searchUrl: 'https://www.google.com/maps/search/?api=1&query=22.6550%2C88.3578',
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=22.6550%2C88.3578',
    openLabel: 'Open Dakshineswar Temple in Google Maps at 22.6550° N, 88.3578° E (opens in a new tab)',
    coordinates: '22.6550° N, 88.3578° E',
    caption: 'Dakshineswar Temple at coordinates 22.6550° N, 88.3578° E.',
  },
};

export function LocationDirectionsContent({
  location,
  showDirections = false,
  showText = true,
  title,
  searchUrlOverride,
}: {
  location: LocationDirections;
  showDirections?: boolean;
  showText?: boolean;
  title?: string;
  searchUrlOverride?: string;
}) {
  const { map } = location;
  return (
    <div className="location-directions-content">
      {title && <h3 className="location-directions-content__heading">{title}</h3>}
      {showText && <p lang={location.lang} style={location.lang === 'bn' ? { whiteSpace: 'pre-line' } : undefined}>
        {location.text}
      </p>}
      {map.kind === 'coordinates' ? (
        <div className="tara-map-placeholder location-directions-map" role="group" aria-label={map.ariaLabel}>
          <div className="kali-map-preview">
            <iframe
              title={map.mapTitle}
              src={map.embedUrl}
              loading="lazy"
              referrerPolicy="no-referrer"
              aria-hidden="true"
              tabIndex={-1}
            />
            <a
              className="kali-map-preview__open"
              href={searchUrlOverride ?? map.searchUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={map.openLabel}
            >
              <span>{map.ariaLabel.replace(' map preview', '')}</span>
              <span>Tap to open map · {map.coordinates}</span>
            </a>
          </div>
          <p>{map.caption}</p>
          {showDirections && <a
              className="btn btn-outline location-directions-map__directions"
              href={map.directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Directions to ${map.ariaLabel.replace(' map preview', '')} in Google Maps (opens in a new tab)`}
            >
              DIRECTIONS
            </a>}
        </div>
      ) : (
        <div className="tara-map-placeholder location-directions-map" role="group" aria-label={map.ariaLabel}>
          <div className="tara-map-placeholder__surface" aria-hidden="true">
            <span>Map preview</span>
          </div>
          <p>{map.warning}</p>
          <a href={map.searchUrl} target="_blank" rel="noopener noreferrer">{map.linkLabel}</a>
        </div>
      )}
    </div>
  );
}
