import { useEffect } from 'react';
import { kaliPujaEvent } from '../event-calendar';
import { meta } from '../phase-one/content';
import { mahavidyaMeta } from '../phase-one/mahavidya-content';
import { bhavatariniKnowYourDeityPath } from '../phase-one/bhavatarini-paths';
import { editorialRecords } from '../phase-one/editorial';

export function PageMetadata({ path }: { path: string }) {
  useEffect(() => {
    const event = path === kaliPujaEvent.href;
    const name = path === '/' ? 'THE DIVINE WITHIN' : (path.split('/').filter(Boolean).pop() || 'Explore')
      .replaceAll('-', ' ').replace(/\b\w/g, letter => letter.toUpperCase());
    const record = editorialRecords[path];
    const bhavatariniEntry = path === bhavatariniKnowYourDeityPath ? {
      title: 'Maa Bhavatarini | Know Your Deity | DEBI SAKTI',
      desc: 'Maa Bhavatarini profile. Deity information has not yet been provided.',
    } : undefined;
    const entry = bhavatariniEntry || mahavidyaMeta[path] || meta[path] || (record ? {
      title: `${record.title} — DEBI SAKTI`,
      desc: `${record.title}: temple associations, location, history, significance and gallery with explicit source status. Content/source verification pending.`,
    } : {
      title: event ? `${kaliPujaEvent.title} — DEBI SAKTI` : `${name} — DEBI SAKTI`,
      desc: event ? `${kaliPujaEvent.dateLabel}. ${kaliPujaEvent.subtitle}. ${kaliPujaEvent.venue} Programme and Panjika verification pending.`
        : 'DEBI SAKTI — THE DIVINE WITHIN. One Shakti. Many Forms. A Living Connection. Source-aware cultural information; services and public posting remain previews.',
    });
    document.title = entry.title;
    for (const [selector, attribute, key, content] of [
      ['meta[name="description"]', 'name', 'description', entry.desc],
      ['meta[property="og:title"]', 'property', 'og:title', entry.title],
      ['meta[property="og:description"]', 'property', 'og:description', entry.desc],
      ['meta[property="og:url"]', 'property', 'og:url', window.location.href],
      ['meta[property="og:image"]', 'property', 'og:image', new URL(`${import.meta.env.BASE_URL}brand/debi-sakti-approved-master.jpg`, window.location.origin).href],
      ['meta[name="twitter:title"]', 'name', 'twitter:title', entry.title],
      ['meta[name="twitter:description"]', 'name', 'twitter:description', entry.desc],
    ]) {
      let tag = document.head.querySelector<HTMLMetaElement>(selector);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attribute, key);
        document.head.appendChild(tag);
      }
      tag.content = content;
    }
  }, [path]);
  return null;
}
