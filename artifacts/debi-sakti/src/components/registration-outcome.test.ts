import test from 'node:test';
import assert from 'node:assert/strict';
import { registrationOutcome } from './registration-outcome';

test('confirmation requires a valid server persistence receipt', () => {
  const reference = 'DS26-' + 'a'.repeat(32);
  assert.deepEqual(registrationOutcome({ status: 'persisted', reference }), { kind: 'persisted', reference });
  for (const response of [null, undefined, '', '<html>', {}, { status: 'persisted', reference: '' },
    { status: 'pending', reference }, { reference }, { status: 'persisted', reference: 'guessable' }]) {
    assert.deepEqual(registrationOutcome(response), { kind: 'uncertain' });
  }
});
test('a generic accepted/duplicate message is not a registration confirmation', () => {
  assert.deepEqual(registrationOutcome({ message: 'Request received' }), { kind: 'accepted', message: 'Request received' });
});
