import mongoose from 'mongoose';

const inviteSchema = new mongoose.Schema({
  inviteCode: { type: String, required: true, unique: true },
  used: { type: Boolean, default: false },
  usedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  registeredAt: { type: Date },
  expiresAt: { type: Date, required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now },
});

export const Invite = mongoose.model('Invite', inviteSchema);