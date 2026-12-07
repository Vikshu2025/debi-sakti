// Approved project brief, not a calculated tithi or a verified Panjika entry.
export const kaliPujaEvent = {
  title: 'DEBI SAKTI KALI PUJA 2026',
  subtitle: 'A Living Kali Puja Experience from Kalighat, Kolkata',
  supportLine: 'Connecting Devotees Across the World',
  date: '2026-11-08',
  dateLabel: '8 November 2026',
  timeZone: 'Asia/Kolkata',
  href: '/events/debi-sakti-kali-puja-2026',
  venue: 'The Hindu Mission, 32B Harish Chatterjee Street, Kalighat, Kolkata – 700026, adjacent to Kalighat Temple.',
  source: 'Approved DEBI SAKTI event brief',
  panjika: 'Panjika source, tradition and tithi timings: awaiting editorial verification for Kalighat, Kolkata, West Bengal.',
} as const;

export function kolkataDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: kaliPujaEvent.timeZone,
    year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const part = (type: string) => parts.find(p => p.type === type)!.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function daysUntilEvent(now = new Date()): number {
  // Count calendar days in the venue's timezone; no unverified start time.
  return Math.round((Date.parse(`${kaliPujaEvent.date}T00:00:00Z`) -
    Date.parse(`${kolkataDate(now)}T00:00:00Z`)) / 86_400_000);
}

export function calendarCells(year: number, month: number): (number | null)[] {
  const leading = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells: (number | null)[] = Array.from({ length: leading }, () => null);
  for (let day = 1; day <= count; day++) cells.push(day);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}
