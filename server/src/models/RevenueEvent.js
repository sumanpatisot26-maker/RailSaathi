import mongoose from 'mongoose';

const revenueEventSchema = new mongoose.Schema(
  {
    transactionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: String,
      default: null,
      index: true,
    },
    userName: {
      type: String,
      default: 'Guest Traveller',
    },
    userEmail: {
      type: String,
      default: '',
    },
    eventType: {
      type: String,
      enum: [
        'PRO_SUBSCRIPTION',
        'FOOD_COMMISSION',
        'STAY_COMMISSION',
        'TRANSIT_COMMISSION',
        'TRAIN_COMMISSION',
        'USAGE_REWARD',
      ],
      required: true,
    },
    planId: {
      type: String,
      default: '',
    },
    grossAmountInr: {
      type: Number,
      default: 0,
      min: 0,
    },
    creatorEarningInr: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentMethod: {
      type: String,
      default: 'SIMULATED_UPI',
    },
    status: {
      type: String,
      enum: ['SETTLED_DEMO', 'CAPTURED_LIVE'],
      default: 'SETTLED_DEMO',
    },
    description: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const RevenueEvent = mongoose.model('RevenueEvent', revenueEventSchema);
