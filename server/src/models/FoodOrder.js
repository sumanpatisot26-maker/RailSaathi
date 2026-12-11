import mongoose from 'mongoose';

const foodOrderItemSchema = new mongoose.Schema(
  {
    itemId: { type: String, required: true },
    name: { type: String, required: true },
    qty: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const foodOrderSchema = new mongoose.Schema(
  {
    orderCode: {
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
    pnr: { type: String, default: '' },
    trainNumber: { type: String, default: '' },
    stationCode: { type: String, required: true },
    stationName: { type: String, required: true },
    coach: { type: String, required: true },
    seatNumber: { type: String, required: true },
    restaurantId: { type: String, required: true },
    restaurantName: { type: String, required: true },
    items: {
      type: [foodOrderItemSchema],
      required: true,
    },
    subtotal: { type: Number, required: true },
    deliveryFee: { type: Number, required: true },
    platformFee: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    paymentMode: {
      type: String,
      enum: ['SIMULATED_UPI', 'SIMULATED_CARD', 'COD'],
      default: 'SIMULATED_UPI',
    },
    paymentStatus: {
      type: String,
      enum: ['SIMULATED_PAID', 'PENDING'],
      default: 'SIMULATED_PAID',
    },
    orderStatus: {
      type: String,
      enum: ['CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'],
      default: 'CONFIRMED',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const FoodOrder = mongoose.model('FoodOrder', foodOrderSchema);
