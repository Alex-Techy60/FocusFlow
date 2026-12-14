import mongoose from 'mongoose';

const refreshTokenSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    profile: {
      name: { type: String, trim: true, maxlength: 80, default: '' },
      age: { type: String, trim: true, default: '' },
      profession: { type: String, trim: true, maxlength: 80, default: '' },
      bio: { type: String, trim: true, maxlength: 300, default: '' },
    },
    refreshTokens: {
      type: [refreshTokenSchema],
      default: [],
      select: false,
    },
  },
  { timestamps: true }
);

userSchema.methods.toClientProfile = function () {
  return {
    id: String(this._id),
    email: this.email,
    name: this.profile?.name || '',
    age: this.profile?.age || '',
    profession: this.profile?.profession || '',
    bio: this.profile?.bio || '',
  };
};

export const User = mongoose.model('User', userSchema);
