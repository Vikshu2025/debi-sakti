import { useEffect } from 'react';
import { kaliPujaEvent } from '../event-calendar';
import { meta } from '../phase-one/content';
import { mahavidyaMeta } from '../phase-one/mahavidya-content';
import { bhavatariniKnowYourDeityPath } from '../phase-one/bhavatarini-paths';
import { editorialRecords } from '../phase-one/editorial';
import { dasMahavidyaBookingPath } from './DasMahavidyaPujaDetailsPage';
import { scheduledPujaBookingPaths } from './ScheduledPujaBookingPages';
import { scheduledPujaDetails } from './scheduled-puja-details';
import { officialSocialAccountsPath } from '../official-social-accounts';
import { businessInformationPaths, isNoIndexPage } from './BusinessInformationPages';

export function PageMetadata({ path }: { path: string }) {
  useEffect(() => {
    const event = path === kaliPujaEvent.href;
    const name = path === '/' ? 'THE DIVINE WITHIN' : (path.split('/').filter(Boolean).pop() || 'Explore')
      .replaceAll('-', ' ').replace(/\b\w/g, letter => letter.toUpperCase());
    const record = editorialRecords[path];
    const dasMahavidyaBookingEntry = path === dasMahavidyaBookingPath ? {
      title: 'Book Das Mahavidya Puja — DEBI SAKTI',
      desc: 'Review Das Mahavidya Puja packages, participation details and offerings. Saving a draft does not submit a booking or take payment.',
    } : undefined;
    const scheduledPujaEntries: Record<string, { title: string; desc: string }> = {
      [scheduledPujaBookingPaths['vishnu-sahasranam']]: {
        title: 'Book Vishnu Sahasranam Puja — DEBI SAKTI',
        desc: 'Review the centrally scheduled Vishnu Sahasranam Puja and participation packages. Unpublished schedule and rates remain pending.',
      },
      [scheduledPujaBookingPaths['neel-saraswati']]: {
        title: 'Book Neel Saraswati Puja — DEBI SAKTI',
        desc: 'Review the centrally scheduled Neel Saraswati Puja and participation packages. Unpublished schedule and rates remain pending.',
      },
      [scheduledPujaBookingPaths.bagalamukhi]: {
        title: 'Book Maa Bagalamukhi Puja — DEBI SAKTI',
        desc: 'Review the centrally scheduled Maa Bagalamukhi Puja and participation packages. Unpublished schedule and rates remain pending.',
      },
    };
    const scheduledPujaDetailsEntries: Record<string, { title: string; desc: string }> = {
      [scheduledPujaDetails['vishnu-sahasranam'].pagePath]: {
        title: 'Vishnu Sahasranam Puja details — DEBI SAKTI',
        desc: 'View the Vishnu Sahasranam Puja date, venue, countdown and participation information before booking.',
      },
      [scheduledPujaDetails['neel-saraswati'].pagePath]: {
        title: 'Neel Saraswati Puja details — DEBI SAKTI',
        desc: 'View the Neel Saraswati Puja date, venue, countdown and participation information before booking.',
      },
      [scheduledPujaDetails.bagalamukhi.pagePath]: {
        title: 'Maa Bagalamukhi Puja details — DEBI SAKTI',
        desc: 'View the Maa Bagalamukhi Puja date, venue, countdown and participation information before booking.',
      },
    };
    const scheduledPujaEntry = scheduledPujaEntries[path];
    const scheduledPujaDetailsEntry = scheduledPujaDetailsEntries[path];
    const bhavatariniEntry = path === bhavatariniKnowYourDeityPath ? {
      title: 'Maa Bhavatarini | Know Your Deity | DEBI SAKTI',
      desc: 'Maa Bhavatarini profile. Deity information has not yet been provided.',
    } : undefined;
    const socialAccountsEntry = path === officialSocialAccountsPath ? {
      title: 'Connect with DEBI SAKTI — Official Social Accounts',
      desc: 'Find DEBI SAKTI on Instagram, Facebook, Telegram and WhatsApp using official account links.',
    } : undefined;
    const businessInformationEntries: Record<string, { title: string; desc: string }> = {
      [businessInformationPaths.about]: {
        title: 'About DEBI SAKTI — Vikshu Foundation',
        desc: 'DEBI SAKTI is operated by Vikshu Foundation, a Section 8 company. Learn about the platform and current preview status.',
      },
      [businessInformationPaths.contact]: {
        title: 'Contact DEBI SAKTI — Official Contact Channels',
        desc: 'Contact DEBI SAKTI by the confirmed email address or the official WhatsApp Business link.',
      },
      [businessInformationPaths.privacy]: {
        title: 'Privacy Policy Draft — DEBI SAKTI',
        desc: 'Working privacy notice draft for review. Not approved or effective; missing data and legal details are identified on the page.',
      },
      [businessInformationPaths.terms]: {
        title: 'Terms & Conditions Draft — DEBI SAKTI',
        desc: 'Working terms draft for review. Not approved or effective; current service status and unresolved terms are identified.',
      },
      [businessInformationPaths.refunds]: {
        title: 'Refund & Cancellation Policy Draft — DEBI SAKTI',
        desc: 'Working refund and cancellation draft for review. No live payments or refunds are currently processed through the site.',
      },
      [businessInformationPaths.services]: {
        title: 'Services and Availability — DEBI SAKTI',
        desc: 'Current Puja, catalogue and digital-service status. Preview content and sample prices are not live offers.',
      },
      [businessInformationPaths.legalReview]: {
        title: 'Internal Legal Review Checklist Draft — DEBI SAKTI',
        desc: 'Clearly marked internal review draft for Vikshu Foundation; not a customer policy, legal advice or service commitment.',
      },
      [businessInformationPaths.websitePublicationPack]: {
        title: 'Internal Website Publication Approval Pack — DEBI SAKTI',
        desc: 'Internal review pack for Vikshu Foundation. Not approved, not a customer policy and not authorization to publish or enable transactions.',
      },
    };
    const businessInformationEntry = businessInformationEntries[path];
    const entry = businessInformationEntry || socialAccountsEntry || dasMahavidyaBookingEntry || scheduledPujaDetailsEntry || scheduledPujaEntry || bhavatariniEntry || mahavidyaMeta[path] || meta[path] || (record ? {
      title: `${record.title} — DEBI SAKTI`,
      desc: `${record.title}: temple associations, location, history, significance and gallery with explicit source status. Content/source verification pending.`,
    } : {
      title: event ? `${kaliPujaEvent.title} — DEBI SAKTI` : `${name} — DEBI SAKTI`,
      desc: event ? `${kaliPujaEvent.dateLabel}. ${kaliPujaEvent.subtitle}. ${kaliPujaEvent.venue} Programme and Panjika verification pending.`
        : 'DEBI SAKTI — THE DIVINE WITHIN. One Shakti. Many Forms. A Living Connection. Source-aware cultural information; services and public posting remain previews.',
    });
    document.title = entry.title;
    const existingNoIndexTag = document.head.querySelector<HTMLMetaElement>('meta[name="robots"][data-route-noindex="true"]');
    if (isNoIndexPage(path)) {
      const tag = existingNoIndexTag ?? document.createElement('meta');
      tag.name = 'robots';
      tag.content = 'noindex, nofollow';
      tag.dataset.routeNoindex = 'true';
      if (!existingNoIndexTag) document.head.appendChild(tag);
    } else {
      existingNoIndexTag?.remove();
    }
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
