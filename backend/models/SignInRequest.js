import mongoose from 'mongoose';

// Browser-bound, single-use authorisation requests. Expiry is also checked on read.
export const SignInRequest = mongoose.model('SignInRequest', new mongoose.Schema({
  _id: String,
  browserHash: { type: String, required: true },
  verifier: { type: String, required: true },
  nonce: { type: String, required: true },
  returnTo: { type: String, required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
}));
