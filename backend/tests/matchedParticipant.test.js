import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { findMatchedParticipant } from '../services/matchedParticipant.js';

test('matched-participant lookup explicitly selects the PIN and private answers', () => {
  const query = findMatchedParticipant(new mongoose.Types.ObjectId());
  assert.deepEqual(query.projection(), { pin: 1, answers: 1 });
});
