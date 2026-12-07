import { useState } from 'react';
import { DasMahavidyaFaq } from './DasMahavidyaFaq';
import { DasMahavidyaHowItWorksCard } from './DasMahavidyaHowItWorksCard';
import './das-mahavidya-puja-details.css';

const rishikeshContent = [
  'Rishikesh, Devbhoomi and the Yoga Capital of the World',
  'Located in the sacred mountainous region of Uttarakhand, the gateway to the Himalayan pilgrimage, Rishikesh connects seekers with the broader spiritual realm of this region.',
  'Revered as Devbhoomi (the Sacred Land of the Gods) and known as the Yoga Capital of the World, Rishikesh carries deep spiritual significance. Situated at the foothills of the Himalayas, this is the place where the sacred River Ganga flows past mountain gorges toward the plains. Its mythological significance has been described in great depth in Hindu scriptures, Puranas, and epics. This sacred land is unique not only for its geography, but also as the playground of gods and sages.',
  "According to the Skanda Purana, in ancient times, the great sage Raibhya Muni performed severe penance here on the banks of the Ganga. Pleased with his penance, Lord Vishnu appeared before him as 'Hrishikesh', the Lord of the Senses. 'Hrishik' means senses and 'Ish' means lord—that is, one who has conquered or controls the senses. From that time onward, this place came to be named Rishikesh.",
  "According to mythological lore, after drinking the Halahala poison that emerged during the Samudra Manthan (churning of the ocean), Lord Shiva became extremely thirsty and scorched, and came to rest on a hill near Rishikesh (present-day Neelkanth Mahadev Temple), where the cool waters of the sacred Ganga soothed the burning sensation of the poison.",
  "According to the narrative of the Ramayana, after the victory over Lanka, Lord Rama's brothers Bharata and Lakshmana came to this forest in Rishikesh to perform penance to atone for the sin of slaying Ravana. Even today, the 'Bharat Mandir' and 'Lakshman Jhula' here carry that mythological memory.",
  "It is said that after drinking the Halahala poison that emerged during the Samudra Manthan, Lord Shiva became extremely thirsty and scorched, and came to rest on a hill near Rishikesh (present-day Neelkanth Mahadev Temple), where the cool waters of the sacred Ganga soothed the burning sensation of the poison.",
  'According to another mythological story, once, upon being cursed, Agni Dev (the God of Fire) lost his radiance. He then came to this sacred place, worshiped Lord Shiva, and performed severe penance to regain his purity and radiance. For this reason, it is believed that when a hawan and yagya are held in Rishikesh, Agni Dev becomes deeply pleased, and the oblations reach the gods directly.',
  'In Shakta and Tantric traditions, the Das Mahavidya symbolize ten cosmic and transformative forms of divine wisdom and supreme power (Mahashakti). By organizing a yagya and hawan on the banks of the Ganga in Rishikesh, a unique harmony is formed between the sacred, uninterrupted flow of the river and the tranquility of the mountains, alongside the disciplined invocation of Agni Dev and sacred mantras. For devotional events such as Das Mahavidya Puja, Hawan & Yagya, this place brings about a wonderful confluence of sacred geographical location, ancient ascetic tradition, and living rituals.',
  'According to the Puranas and Tantric scriptures, when Mahadeva obstructed Goddess Sati on her way to the Daksha Yagya, she assumed her divine and fierce form and appeared in ten directions in ten forms—who are known as the Das Mahavidya. Since this entire Himalayan and Ganga region is the confluence of Shiva and Shakti and is situated very close to the sacrificial ground of Daksha Prajapati (Kankhal, Haridwar), performing the yagya and puja of the Mahavidyas at this place is considered especially fruitful.',
] as const;

export function PujaSharedInformationTiles({
  includeRishikeshTile = true,
}: {
  includeRishikeshTile?: boolean;
}) {
  const [rishikeshExpanded, setRishikeshExpanded] = useState(false);

  return (
    <div className="puja-shared-content-tiles" data-testid="puja-shared-content-tiles">
      <DasMahavidyaHowItWorksCard />

      {includeRishikeshTile && (
        <section
          className={`das-mahavidya-detail__text-area das-mahavidya-detail__text-area--bottom${rishikeshExpanded ? ' is-expanded' : ''}`}
          aria-label="Rishikesh, Devbhoomi and the Yoga Capital of the World"
          data-testid="bottom-expandable-content"
        >
          <div
            className="das-mahavidya-detail__rishikesh-copy"
            id="das-mahavidya-rishikesh-copy"
            data-testid="rishikesh-copy"
          >
            {rishikeshContent.map((paragraph, index) => (
              <p key={paragraph}>
                {index === 0 ? <strong>{paragraph}</strong> : paragraph}
              </p>
            ))}
          </div>
          <button
            className="das-mahavidya-detail__more"
            type="button"
            aria-expanded={rishikeshExpanded}
            aria-controls="das-mahavidya-rishikesh-copy"
            onClick={() => setRishikeshExpanded(expanded => !expanded)}
            data-testid="button-toggle-rishikesh"
          >
            {rishikeshExpanded ? 'Less' : 'More'}
          </button>
        </section>
      )}

      <DasMahavidyaFaq />
    </div>
  );
}
