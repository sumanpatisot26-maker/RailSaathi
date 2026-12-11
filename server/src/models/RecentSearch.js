import mongoose from 'mongoose';

const recentSearchSchema = new mongoose.Schema(
  {
    clientId: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    searchType: {
      type: String,
      enum: ['pnr', 'train'],
      required: true,
    },
    query: {
      type: String,
      required: true,
      trim: true,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
    },
    badge: {
      type: String,
      default: '',
      trim: true,
    },
    searchedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    versionKey: false,
  }
);

recentSearchSchema.index({ clientId: 1, searchType: 1, query: 1 }, { unique: true });

export const RecentSearch = mongoose.model('RecentSearch', recentSearchSchema);
