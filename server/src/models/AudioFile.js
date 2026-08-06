import mongoose from 'mongoose';

const audioFileSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    originalName: { type: String, required: true, trim: true },
    encryptedFileURL: { type: String, required: true },
    storagePublicId: { type: String, required: true },
    storageDriver: { type: String, enum: ['cloudinary', 'local'], required: true },
    size: { type: Number, required: true },
    mimeType: { type: String, required: true },
    iv: { type: String, required: true },
    authTag: { type: String, required: true },
    uploadDate: { type: Date, default: Date.now },
    deleted: { type: Boolean, default: false, index: true }
  },
  { timestamps: true }
);

audioFileSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

export const AudioFile = mongoose.model('AudioFile', audioFileSchema);
