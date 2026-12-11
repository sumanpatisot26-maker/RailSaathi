import mongoose from 'mongoose';

const stationAssistBookingSchema = new mongoose.Schema(
  {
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
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    stationCode: { type: String, required: true },
    stationName: { type: String, required: true },
    helplinePhone: { type: String, default: '' },
    vehicleType: {
      type: String,
      enum: ['BATTERY_BUGGY', 'WHEELCHAIR_ATTENDANT', 'ELECTRIC_GATE_SHUTTLE'],
      required: true,
    },
    vehicleName: { type: String, required: true },
    pickupPoint: { type: String, required: true },
    dropPoint: { type: String, required: true },
    trainNumber: { type: String, default: '' },
    coachAndSeat: { type: String, default: '' },
    seniorName: { type: String, required: true, trim: true },
    passengerAge: { type: Number, required: true, min: 50, max: 115 },
    passengers: { type: Number, default: 1, min: 1, max: 4 },
    attendantNeeded: { type: Boolean, default: true },
    contactPhone: { type: String, required: true, trim: true },
    serviceDate: { type: String, required: true },
    pickupTime: { type: String, required: true },
    promoCode: { type: String, default: '' },
    discountAmount: { type: Number, default: 0 },
    baseFare: { type: Number, required: true },
    platformFee: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    status: {
      type: String,
      enum: ['CONFIRMED', 'DISPATCHED', 'COMPLETED'],
      default: 'CONFIRMED',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const StationAssistBooking = mongoose.model(
  'StationAssistBooking',
  stationAssistBookingSchema
);
