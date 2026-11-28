import test from 'node:test';
import assert from 'node:assert/strict';
import { normaliseFields, joinFields, sharedAnswers, validateAnswers } from '../services/roomFields.js';
import { roomScope } from '../services/roomAccess.js';

const gender = { id: 'gender', label: 'Gender', required: false, active: true };
const team = { id: 'f_1234567890abcdef', label: 'Team', required: true, active: true };

test('legacy rooms accept names only and expose no questions', () => {
  assert.deepEqual(joinFields([]), []);
  assert.deepEqual(validateAnswers({}, []), {});
});

test('an optional Gender question accepts a blank answer alongside required custom questions', () => {
  const fields = normaliseFields([gender, team]);
  assert.throws(() => validateAnswers({}, fields), /Please answer Team/);
  assert.deepEqual(validateAnswers({ [team.id]: '  Sound   desk  ' }, fields), { [team.id]: 'Sound desk' });
  assert.deepEqual(validateAnswers({ gender: '', [team.id]: 'A' }, fields), { [team.id]: 'A' });
});

test('only host-enabled answers are shared with a matched participant', () => {
  const fields = normaliseFields([
    { ...gender, shareWithMatch: true },
    team,
    { id: 'f_abcdef0123456789', label: 'Dietary needs', required: false, active: true, shareWithMatch: true },
  ]);
  const answers = new Map([
    ['gender', 'Female'],
    [team.id, 'Blue'],
    ['f_abcdef0123456789', 'Vegetarian'],
  ]);
  assert.deepEqual(sharedAnswers(answers, fields), [
    { id: 'gender', label: 'Gender', value: 'Female' },
    { id: 'f_abcdef0123456789', label: 'Dietary needs', value: 'Vegetarian' },
  ]);
});

test('answers are private by default and sharing configuration must be boolean', () => {
  assert.equal(normaliseFields([gender])[0].shareWithMatch, false);
  assert.throws(() => normaliseFields([{ ...gender, shareWithMatch: 'yes' }]));
  assert.deepEqual(sharedAnswers({ gender: 'Female' }, normaliseFields([gender])), []);
});

test('Gender offers and accepts only Male and Female, and requires a selection when enabled as required', () => {
  const fields = normaliseFields([{ ...gender, required: true }]);
  assert.deepEqual(joinFields(fields)[0].choices, ['Male', 'Female']);
  for (const value of ['Male', 'Female']) {
    assert.deepEqual(validateAnswers({ gender: value }, fields), { gender: value });
  }
  for (const value of ['Man', 'Woman', 'Non-binary', 'Another gender', 'Prefer not to say', 'unlisted']) {
    assert.throws(() => validateAnswers({ gender: value }, fields), /valid answer for Gender/);
  }
  assert.throws(() => validateAnswers({}, fields), /Please answer Gender/);
  assert.throws(() => validateAnswers({ gender: '' }, fields), /Please answer Gender/);
});

test('question edits retain historical fields and hide inactive questions from new joiners', () => {
  assert.throws(() => normaliseFields([], [team]));
  const inactive = normaliseFields([{ ...team, active: false }], [team]);
  assert.deepEqual(joinFields(inactive), []);
  assert.throws(() => validateAnswers({ [team.id]: 'A' }, inactive));
});

test('rejects duplicate field identities, duplicate labels, unknown answers and oversized values', () => {
  assert.throws(() => normaliseFields([gender, gender]));
  assert.throws(() => normaliseFields([gender, { ...team, label: 'gender' }]));
  assert.throws(() => validateAnswers({ unknown: 'value' }, [gender]));
  assert.throws(() => validateAnswers({ [team.id]: 'A'.repeat(121) }, [team]));
});

test('only a local admin can list unowned rooms; normal hosts use their stable owner key', () => {
  assert.deepEqual(roomScope({ provider: 'local', hostKey: 'local:admin' }), {});
  assert.deepEqual(roomScope({ provider: 'entra', hostKey: 'entra:test:anna' }), { ownerKey: 'entra:test:anna' });
});
