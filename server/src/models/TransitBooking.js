import mongoose from 'mongoose';

const transitBookingSchema = new mongoose.Schema(
  {
    bookingType: {
      type: String,
      enum: ['METRO', 'BUS'],
      required: true,
      index: true,
    },
    ticketCode: {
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
    // Metro fields
    city: { type: String, default: '' },
    lineName: { type: String, default: '' },
    fromName: { type: String, required: true },
    toName: { type: String, required: true },
    passengers: { type: Number, default: 1, min: 1 },
    qrToken: { type: String, default: '' },
    // Bus fields
    busId: { type: String, default: '' },
    operator: { type: String, default: '' },
    acType: { type: String, enum: ['AC', 'NON_AC', ''], default: '' },
    busType: { type: String, default: '' },
    seatPreference: { type: String, default: '' },
    boardingPoint: { type: String, default: '' },
    travelDate: { type: String, required: true },
    passengerName: { type: String, default: 'Traveller' },
    passengerPhone: { type: String, default: '' },
    baseFareTotal: { type: Number, required: true },
    platformFee: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    status: {
      type: String,
      enum: ['CONFIRMED', 'CANCELLED'],
      default: 'CONFIRMED',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const TransitBooking = mongoose.model('TransitBooking', transitBookingSchema);
