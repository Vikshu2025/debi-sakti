import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { getOccasionSlides } from '../home-content';
import './occasion-banner.css';

export const BANNER_INTERVAL_MS = 8000;

export default function OccasionBanner({ now, language: _language }: { now?: Date; language?: string }) {
  const slides = getOccasionSlides(now);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(media.matches);
    sync();
    media.addEventListener('change', sync);
    const visibility = () => setHidden(document.hidden);
    visibility();
    document.addEventListener('visibilitychange', visibility);
    return () => {
      media.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);
  const rotating = slides.length > 1 && !paused && !reducedMotion && !hovered && !focused && !hidden;
  useEffect(() => {
    if (!rotating) return;
    const timer = window.setInterval(() => setIndex(value => (value + 1) % slides.length), BANNER_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [rotating, slides.length]);
  const current = index % slides.length;
  const slide = slides[current];
  const change = (direction: number) => {
    setPaused(true);
    setIndex((current + direction + slides.length) % slides.length);
  };
  const rotationLabel = reducedMotion ? 'Automatic rotation off for reduced motion'
    : paused ? 'Resume banner rotation' : 'Pause banner rotation';
  return <section className="occasion-banner" aria-label="Festival and Devi occasions" aria-roledescription="carousel"
    data-testid="occasion-banner" data-autoplay={rotating}
    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
    onFocusCapture={() => setFocused(true)}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
    <div className={`occasion-banner__slide${slide.photo ? ' occasion-banner__slide--photo' : ''}`} role="group" aria-roledescription="slide"
      aria-label={`${current + 1} of ${slides.length}`} aria-live={rotating ? 'off' : 'polite'} aria-atomic="true"
      data-slide-id={slide.id}>
      {slide.photo && <div className="occasion-banner__media" style={{ aspectRatio: `${slide.photo.width} / ${slide.photo.height}` }}>
        <img src={slide.photo.src} alt={slide.photo.alt} width={slide.photo.width} height={slide.photo.height}
          style={{ objectPosition: slide.photo.focalPosition }} decoding="async"/>
      </div>}
      <div className="occasion-banner__text">
        <span className="eyebrow">{slide.eyebrow ?? (slide.dateLabel ? `Featured occasion · ${slide.dateLabel}` : 'A timeless connection')}</span>
        <h2>{slide.title}</h2>
        <p>{slide.message}</p>
        <Link className="btn" href={slide.href}>{slide.linkLabel}</Link>
        <p className="occasion-banner__source">{slide.sourceNote}</p>
      </div>
    </div>
    <div className="occasion-banner__controls">
      <button type="button" onClick={() => change(-1)} aria-label="Previous banner slide"><ChevronLeft size={18} aria-hidden="true"/></button>
      <span className="occasion-banner__counter">{current + 1} / {slides.length}</span>
      <button type="button" onClick={() => change(1)} aria-label="Next banner slide"><ChevronRight size={18} aria-hidden="true"/></button>
      <button type="button" onClick={() => setPaused(value => !value)} disabled={reducedMotion} aria-label={rotationLabel}
        className="occasion-banner__rotation">{paused || reducedMotion ? <Play size={15} aria-hidden="true"/> : <Pause size={15} aria-hidden="true"/>}
        {reducedMotion ? 'Manual slides · reduced motion' : paused ? 'Resume rotation' : 'Pause rotation'}</button>
    </div>
    <p className="occasion-banner__caption">Rotation pauses during focus, hover or a hidden tab. Manual selection pauses it until resumed. Photographs shown do not identify a DEBI SAKTI event, venue or temple. The approved logo is unchanged.</p>
  </section>;
}
