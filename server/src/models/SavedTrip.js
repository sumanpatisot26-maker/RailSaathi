import mongoose from 'mongoose';

const stationRefSchema = new mongoose.Schema(
  {
    code: { type: String, required: true },
    name: { type: String, required: true },
  },
  { _id: false }
);

const savedTripSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    pnr: {
      type: String,
      required: true,
      trim: true,
    },
    trainNumber: { type: String, required: true },
    trainName: { type: String, required: true },
    journeyDate: { type: String, required: true },
    boardingStation: { type: stationRefSchema, required: true },
    destinationStation: { type: stationRefSchema, required: true },
    travelClass: { type: String, default: '' },
    coach: { type: String, default: '--' },
    berthNumber: { type: Number, default: null },
    berthType: { type: String, default: '' },
    currentStatus: { type: String, default: '' },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

savedTripSchema.index({ userId: 1, pnr: 1 }, { unique: true });

export const SavedTrip = mongoose.model('SavedTrip', savedTripSchema);
