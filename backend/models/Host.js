import mongoose from 'mongoose';

// Microsoft object IDs are tenant-local. Keep both IDs in the primary key.
export const Host = mongoose.model('Host', new mongoose.Schema({
  _id: String,
  displayName: { type: String, required: true },
}, { timestamps: true }));
