import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  isPujaRelationshipValid,
  PUJA_GOTRA_OPTIONS,
  relationshipForPujaPackage,
  resolvePujaGotra,
  restorePujaGotraState,
} from './puja-draft-types';

test('Single participant relationship is always visibly Not Applicable while other packages retain editable values', () => {
  const packageIds = ['single', 'two-persons', 'family', 'large-family'] as const;
  assert.equal(relationshipForPujaPackage(packageIds[0], ''), 'Not Applicable');
  assert.equal(relationshipForPujaPackage(packageIds[1], ''), '');
  assert.equal(relationshipForPujaPackage(packageIds[2], 'Child'), 'Child');
  assert.equal(relationshipForPujaPackage(packageIds[3], 'Grandparent'), 'Grandparent');
  assert.equal(isPujaRelationshipValid('single', ''), true);
  assert.equal(isPujaRelationshipValid('two-persons', ''), false);
  assert.equal(isPujaRelationshipValid('family', 'Not Applicable'), false);
  assert.equal(isPujaRelationshipValid('large-family', 'Parent'), true);
});

test('Gotra choices are in the approved order and include a non-guessing option', () => {
  assert.deepEqual(PUJA_GOTRA_OPTIONS, [
    'Atri',
    'Bharadwaja',
    'Jamadagni (Bhrigu)',
    'Gautama',
    'Kashyapa',
    'Vashistha (Basistha)',
    'Vishwamitra',
    'Agastya',
    'Other',
    "Don't Know",
  ]);
  assert.equal(resolvePujaGotra("Don't Know", '', '', ''), "Don't Know");
});

test('a saved common Gotra and independent overrides restore their selections and Other text', () => {
  const restored = restorePujaGotraState([
    {
      name: 'One',
      relationship: 'Self',
      gotra: 'Bharadwaja',
      gotraOverride: null,
      gotraOverrideOther: '',
    },
    {
      name: 'Two',
      relationship: 'Family',
      gotra: 'Lineage Two',
      gotraOverride: 'Other',
      gotraOverrideOther: '  Lineage Two  ',
    },
    {
      name: 'Three',
      relationship: 'Family',
      gotra: 'Atri',
      gotraOverride: 'Atri',
      gotraOverrideOther: 'Remember this inactive text',
    },
  ], 'Bharadwaja', 'Remember this common text');

  assert.equal(restored.commonGotra, 'Bharadwaja');
  assert.equal(restored.commonGotraOther, 'Remember this common text');
  assert.equal(resolvePujaGotra(
    restored.commonGotra,
    restored.commonGotraOther,
    restored.participants[0].gotraOverride,
    restored.participants[0].gotraOverrideOther,
  ), 'Bharadwaja');
  assert.equal(restored.participants[1].gotraOverride, 'Other');
  assert.equal(restored.participants[1].gotraOverrideOther, '  Lineage Two  ');
  assert.equal(resolvePujaGotra(
    restored.commonGotra,
    restored.commonGotraOther,
    restored.participants[1].gotraOverride,
    restored.participants[1].gotraOverrideOther,
  ), 'Lineage Two');
  assert.equal(restored.participants[2].gotraOverride, 'Atri');
  assert.equal(restored.participants[2].gotraOverrideOther, 'Remember this inactive text');
});

test('legacy drafts with one Gotra become a common selection without losing the value', () => {
  const restored = restorePujaGotraState([
    { name: 'One', relationship: 'Self', gotra: 'Kashyapa' },
    { name: 'Two', relationship: 'Family', gotra: 'Kashyapa' },
  ]);
  assert.equal(restored.commonGotra, 'Kashyapa');
  assert.equal(restored.participants.every(person => person.gotraOverride === ''), true);
  assert.equal(resolvePujaGotra(
    restored.commonGotra,
    restored.commonGotraOther,
    restored.participants[1].gotraOverride,
    restored.participants[1].gotraOverrideOther,
  ), 'Kashyapa');
});

test('legacy drafts with different Gotras use a non-guessing common choice and preserve each value as an override', () => {
  const restored = restorePujaGotraState([
    { name: 'One', relationship: 'Self', gotra: 'Atri' },
    { name: 'Two', relationship: 'Family', gotra: 'Custom family line' },
    { name: 'Three', relationship: 'Family', gotra: "Don't Know" },
  ]);
  assert.equal(restored.commonGotra, "Don't Know");
  assert.deepEqual(
    restored.participants.map(person => resolvePujaGotra(
      restored.commonGotra,
      restored.commonGotraOther,
      person.gotraOverride,
      person.gotraOverrideOther,
    )),
    ['Atri', 'Custom family line', "Don't Know"],
  );
  assert.equal(restored.participants[0].gotraOverride, 'Atri');
  assert.equal(restored.participants[1].gotraOverride, 'Other');
  assert.equal(restored.participants[1].gotraOverrideOther, 'Custom family line');
});
