export type OfficialSocialAccount = {
  id: string;
  platform: 'Instagram' | 'Facebook' | 'Telegram' | 'WhatsApp';
  displayName: string;
  username?: string;
  url: string;
  accountType: string;
  description: string;
  actionLabel: string;
};

export const officialSocialAccountsPath = '/connect';

export const officialSocialAccounts: OfficialSocialAccount[] = [
  {
    id: 'instagram',
    platform: 'Instagram',
    displayName: 'DEBI SAKTI',
    username: '@debisaktiofficial',
    url: 'https://www.instagram.com/debisaktiofficial/',
    accountType: 'Instagram profile',
    description: 'Follow devotional moments, cultural stories and updates from DEBI SAKTI.',
    actionLabel: 'Visit Instagram',
  },
  {
    id: 'facebook-page',
    platform: 'Facebook',
    displayName: 'DEBI SAKTI',
    username: '@DebiSakti',
    url: 'https://www.facebook.com/share/1QwGnED9HV/',
    accountType: 'Facebook Page',
    description: 'Find DEBI SAKTI updates and community announcements on Facebook.',
    actionLabel: 'Visit Facebook Page',
  },
  {
    id: 'telegram-channel',
    platform: 'Telegram',
    displayName: 'DEBI SAKTI – Official',
    username: '@DebiSaktiOfficial',
    url: 'https://t.me/DebiSaktiOfficial',
    accountType: 'Broadcast channel',
    description: 'A one-way channel for official announcements and devotional updates.',
    actionLabel: 'Open Telegram channel',
  },
  {
    id: 'telegram-bot',
    platform: 'Telegram',
    displayName: 'DEBI SAKTI',
    username: '@DebiSaktiBot',
    url: 'https://t.me/DebiSaktiBot',
    accountType: 'Interactive bot',
    description: 'Start a one-to-one conversation with the DEBI SAKTI Telegram bot.',
    actionLabel: 'Open Telegram bot',
  },
  {
    id: 'whatsapp-business',
    platform: 'WhatsApp',
    displayName: 'Debi Sakti',
    username: 'Debi.Sakti',
    url: 'https://wa.me/919836533060',
    accountType: 'WhatsApp Business',
    description: 'Reach DEBI SAKTI directly through WhatsApp Business.',
    actionLabel: 'Message on WhatsApp',
  },
];
