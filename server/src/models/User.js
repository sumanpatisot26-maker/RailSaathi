import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      default: '',
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    plan: {
      type: String,
      enum: ['FREE', 'PRO_MONTHLY', 'PRO_YEARLY'],
      default: 'FREE',
    },
    planExpiresAt: {
      type: Date,
      default: null,
    },
    usageStats: {
      trainSearches: { type: Number, default: 0 },
      voicePlays: { type: Number, default: 0 },
      foodOrders: { type: Number, default: 0 },
      stayBookings: { type: Number, default: 0 },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const User = mongoose.model('User', userSchema);
