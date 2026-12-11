import mongoose from 'mongoose';

const hotelBookingSchema = new mongoose.Schema(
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
    stayType: {
      type: String,
      enum: ['HOTEL', 'DORMITORY', 'WAITING_HALL'],
      default: 'HOTEL',
    },
    hallClass: {
      type: String,
      enum: ['AC', 'SLEEPER', ''],
      default: '',
    },
    ticketClass: {
      type: String,
      default: '',
    },
    slotType: {
      type: String,
      enum: ['NIGHT', '12H_SLOT', '24H_SLOT', '4H_HALL', '8H_HALL'],
      default: 'NIGHT',
    },
    pnr: { type: String, default: '' },
    hotelId: { type: String, required: true },
    hotelName: { type: String, required: true },
    hotelPhone: { type: String, default: '' },
    stationCode: { type: String, required: true },
    stationName: { type: String, required: true },
    checkInDate: { type: String, required: true },
    checkOutDate: { type: String, required: true },
    nights: { type: Number, required: true, min: 1 },
    guests: { type: Number, required: true, min: 1 },
    rooms: { type: Number, required: true, min: 1 },
    guestName: { type: String, required: true, trim: true },
    guestPhone: { type: String, required: true, trim: true },
    platformFee: { type: Number, default: 0 },
    estimatedTotal: { type: Number, required: true },
    status: {
      type: String,
      enum: ['REQUESTED', 'CONFIRMED', 'CANCELLED'],
      default: 'REQUESTED',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const HotelBooking = mongoose.model('HotelBooking', hotelBookingSchema);
