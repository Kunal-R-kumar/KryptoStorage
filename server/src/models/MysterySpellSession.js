import mongoose from 'mongoose';

const mysterySpellSessionSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    expiresAt: { type: Date, required: true, index: true }
  },
  { timestamps: true }
);

export const MysterySpellSession = mongoose.model('MysterySpellSession', mysterySpellSessionSchema);
