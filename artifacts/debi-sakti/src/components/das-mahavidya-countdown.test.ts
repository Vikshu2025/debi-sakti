import test from 'node:test';
import assert from 'node:assert/strict';
import { dasMahavidyaPujaDate, getDasMahavidyaCountdown } from './das-mahavidya-countdown.ts';

test('countdown targets midnight on 15 January in India time', () => {
  const target = Date.parse(dasMahavidyaPujaDate);
  const secondsBeforeTarget = 1 * 86_400 + 2 * 3_600 + 3 * 60 + 4;

  assert.equal(dasMahavidyaPujaDate, '2027-01-15T00:00:00+05:30');
  assert.deepEqual(getDasMahavidyaCountdown(target - secondsBeforeTarget * 1000), {
    days: 1,
    hours: 2,
    minutes: 3,
    seconds: 4,
  });
});

test('countdown reaches zero at the target and stays there afterward', () => {
  const target = Date.parse(dasMahavidyaPujaDate);
  const zero = { days: 0, hours: 0, minutes: 0, seconds: 0 };

  assert.deepEqual(getDasMahavidyaCountdown(target), zero);
  assert.deepEqual(getDasMahavidyaCountdown(target + 60_000), zero);
});
