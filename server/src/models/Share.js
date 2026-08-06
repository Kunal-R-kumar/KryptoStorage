import mongoose from 'mongoose';

const shareSchema = new mongoose.Schema(
  {
    audio: { type: mongoose.Schema.Types.ObjectId, ref: 'AudioFile', required: true, index: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    receiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    encryptedAESKey: { type: String, required: true },
    permission: { type: String, enum: ['listen', 'download'], default: 'listen' },
    viewed: { type: Boolean, default: false },
    senderDeleted: { type: Boolean, default: false, index: true },
    receiverDeleted: { type: Boolean, default: false, index: true }
  },
  { timestamps: true }
);

shareSchema.index({ audio: 1, receiver: 1 }, { unique: true });

shareSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

export const Share = mongoose.model('Share', shareSchema);
