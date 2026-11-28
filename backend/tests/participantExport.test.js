import test from 'node:test';
import assert from 'node:assert/strict';
import { participantRows, participantCsv } from '../services/participantExport.js';

const room = {
  status: 'drawn',
  fields: [{ id: 'team', label: 'Team' }, { id: 'gender', label: 'Gender', active: false }],
  participants: [
    { name: 'Jo', answers: { team: 'Choir', gender: 'Prefer not to say' }, pin: '0042', giftPin: '0007', assigned: true },
    { name: 'Dee', pin: '0007', giftPin: null, assigned: false },
  ],
};

test('the default export contains all questions and statuses, including earlier answers to retired questions', () => {
  assert.deepEqual(participantRows(room), [
    ['Name', 'Team', 'Gender', 'Status'],
    ['Jo', 'Choir', 'Prefer not to say', 'Assigned'],
    ['Dee', '', '', 'Not assigned'],
  ]);
});

test('PIN export preserves four digits, leaves unassigned gifts blank and works for legacy rooms', () => {
  const legacyRoom = { participants: room.participants, status: 'open' };
  assert.deepEqual(participantRows(legacyRoom, true), [
    ['Name', 'Their PIN', 'PIN for their gift', 'Status'],
    ['Jo', '0042', '0007', 'Waiting for shuffle'],
    ['Dee', '0007', '', 'Waiting for shuffle'],
  ]);
  assert.deepEqual(participantRows({ participants: [], status: 'open' }), [['Name', 'Status']]);
});

test('CSV quotes headers and data, preserves Unicode and guards formula-like text', () => {
  assert.equal(participantCsv([['Name', '@Team'], ['Zoë, "JJ"', '=1+1'], ['Lee', 'A\nB']]),
    '\uFEFF"Name","\'@Team"\r\n"Zoë, ""JJ""","\'=1+1"\r\n"Lee","A\nB"\r\n');
});
