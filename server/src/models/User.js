import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    recoveryHash: { type: String, required: true, select: false },
    publicKey: { type: String, required: true },
    encryptedPrivateKey: { type: String, required: true, select: false },
    profileImage: { type: String, default: '' },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    emailVerified: { type: Boolean, default: false },
    refreshTokenHash: { type: String, select: false },
    tokenVersion: { type: Number, default: 0 }
  },
  { timestamps: true }
);

userSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    delete ret.passwordHash;
    delete ret.recoveryHash;
    delete ret.refreshTokenHash;
    return ret;
  }
});

export const User = mongoose.model('User', userSchema);
