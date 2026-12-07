import './das-mahavidya-how-it-works.css';

const steps = [
  {
    title: '1. Choose Your Puja',
    description: 'Select the puja you wish to perform and seek divine blessings. Every Puja consists of Vedic Name chant, Mantras, Aarti, Bhog as applicable.',
    image: '/visuals/das-mahavidya-how-it-works-step-1-user.jpg',
    alt: 'User-supplied image showing hands joined in prayer near a temple.',
  },
  {
    title: '2. Offer Dakshina and Sankalp',
    description: 'Offer Dakshina, Bhog/Seva, and share your sankalp with name and gotra.',
    image: '/visuals/das-mahavidya-how-it-works-step-2-user.jpg',
    alt: 'User-supplied image showing flowers and a lit diya on an offering plate.',
  },
  {
    title: '3. Receive Blessings & Puja Video',
    description: 'Pujariji performs the sacred puja in your name and gotra, and shares a video of the ceremony as a divine blessing.',
    image: '/visuals/das-mahavidya-how-it-works-step-3-user.jpg',
    alt: 'User-supplied image showing a person holding an aarti lamp in a temple setting.',
  },
] as const;

export function DasMahavidyaHowItWorksCard() {
  return (
    <section
      className="das-mahavidya-how-it-works"
      aria-labelledby="das-mahavidya-how-it-works-title"
      data-testid="das-mahavidya-how-it-works"
    >
      <h2 id="das-mahavidya-how-it-works-title">How it works?</h2>
      <ol className="das-mahavidya-how-it-works__steps">
        {steps.map(step => (
          <li key={step.title}>
            <img src={step.image} alt={step.alt} width={380} height={380} loading="lazy" decoding="async" />
            <div>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
