import mongoose from 'mongoose';

const passengerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    age: { type: Number, required: true, min: 1, max: 115 },
    gender: { type: String, enum: ['Male', 'Female', 'Other'], default: 'Male' },
    berthPreference: { type: String, default: 'No Preference' },
    coach: { type: String, default: '' },
    berth: { type: Number, default: 0 },
    berthType: { type: String, default: '' },
    bookingStatus: { type: String, default: 'CNF' },
    currentStatus: { type: String, default: 'CNF' },
  },
  { _id: false }
);

const trainBookingSchema = new mongoose.Schema(
  {
    pnr: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    bookingCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    clientId: {
      type: String,
      required: true,
      index: true,
    },
    userId: {
      type: String,
      default: null,
      index: true,
    },
    trainNumber: { type: String, required: true },
    trainName: { type: String, required: true },
    trainType: { type: String, default: 'Express' },
    fromCode: { type: String, required: true },
    fromName: { type: String, required: true },
    toCode: { type: String, required: true },
    toName: { type: String, required: true },
    departureTime: { type: String, default: '06:00' },
    arrivalTime: { type: String, default: '18:00' },
    duration: { type: String, default: '12h 00m' },
    journeyDate: { type: String, required: true },
    travelClass: { type: String, required: true },
    classLabel: { type: String, required: true },
    quota: {
      type: String,
      enum: ['GN', 'TQ', 'PT', 'LD', 'SS'],
      default: 'GN',
    },
    quotaLabel: { type: String, default: 'General (GN)' },
    passengers: { type: [passengerSchema], default: [] },
    passengerCount: { type: Number, required: true, min: 1, max: 6 },
    contactPhone: { type: String, required: true },
    contactEmail: { type: String, default: '' },
    baseFarePerPax: { type: Number, required: true },
    baseFareTotal: { type: Number, required: true },
    quotaSurcharge: { type: Number, default: 0 },
    insuranceFee: { type: Number, default: 0 },
    promoCode: { type: String, default: '' },
    discountAmount: { type: Number, default: 0 },
    platformFee: { type: Number, default: 0 },
    estimatedTotal: { type: Number, required: true },
    status: {
      type: String,
      enum: ['CONFIRMED', 'RAC', 'WL', 'CANCELLED'],
      default: 'CONFIRMED',
    },
    cancellationRefund: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const TrainBooking =
  mongoose.models.TrainBooking ||
  mongoose.model('TrainBooking', trainBookingSchema);
