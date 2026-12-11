import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 5001,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/railsaathi',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  allowMemoryFallback: process.env.ALLOW_MEMORY_FALLBACK !== 'false',
  demoMode: process.env.DEMO_MODE !== 'false',
  cacheTtlSeconds: Number(process.env.CACHE_TTL_SECONDS) || 30,
  jwtSecret: process.env.JWT_SECRET || 'railsaathi-local-dev-secret-change-me',
  // External upstream provider URLs & API keys stay strictly on the server
  railApiUrl: process.env.RAIL_API_URL || '',
  railApiKey: process.env.RAIL_API_KEY || '',
  foodApiUrl: process.env.FOOD_API_URL || '',
  foodApiKey: process.env.FOOD_API_KEY || '',
  hotelApiUrl: process.env.HOTEL_API_URL || '',
  hotelApiKey: process.env.HOTEL_API_KEY || '',
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
  creatorName: process.env.CREATOR_NAME || 'Suman Pati',
};
