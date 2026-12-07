export const dasMahavidyaPujaDate = '2027-01-15T00:00:00+05:30';

export type DasMahavidyaCountdown = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

export function getCountdownUntil(targetDate: string, now = Date.now()): DasMahavidyaCountdown {
  const millisecondsRemaining = Math.max(0, Date.parse(targetDate) - now);
  const totalSeconds = Math.floor(millisecondsRemaining / 1000);

  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3_600),
    minutes: Math.floor((totalSeconds % 3_600) / 60),
    seconds: totalSeconds % 60,
  };
}

export function getDasMahavidyaCountdown(now = Date.now()): DasMahavidyaCountdown {
  return getCountdownUntil(dasMahavidyaPujaDate, now);
}
