import { useEffect, useState } from 'react';
import { getCountdownUntil } from './das-mahavidya-countdown';

type PujaCountdownTimerProps = {
  targetDate: string;
  ariaLabel: string;
  testId?: string;
};

export function PujaCountdownTimer({
  targetDate,
  ariaLabel,
  testId = 'puja-countdown',
}: PujaCountdownTimerProps) {
  const [countdown, setCountdown] = useState(() => getCountdownUntil(targetDate));

  useEffect(() => {
    const updateCountdown = () => setCountdown(getCountdownUntil(targetDate));
    updateCountdown();
    const intervalId = window.setInterval(updateCountdown, 1000);

    return () => window.clearInterval(intervalId);
  }, [targetDate]);

  return (
    <div
      className="das-mahavidya-detail__countdown"
      role="timer"
      aria-live="off"
      aria-label={ariaLabel}
      data-testid={testId}
    >
      {([
        ['days', 'Days'],
        ['hours', 'Hours'],
        ['minutes', 'Minutes'],
        ['seconds', 'Seconds'],
      ] as const).map(([unit, label]) => (
        <span className="das-mahavidya-detail__countdown-unit" key={unit}>
          <strong>{unit === 'days' ? countdown[unit] : String(countdown[unit]).padStart(2, '0')}</strong>
          <span>{label}</span>
        </span>
      ))}
    </div>
  );
}
