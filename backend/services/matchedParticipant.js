import { Participant } from '../models/Participant.js';

export function findMatchedParticipant(id) {
  return Participant.findById(id).select({ pin: 1, answers: 1 });
}
