import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { isDbConnected } from '../config/db.js';
import { User } from '../models/User.js';

const memoryUsersByEmail = new Map();
const memoryUsersById = new Map();
let memoryUserSeq = 1;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function createError(message, statusCode, code) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

function sanitizeUser(userDoc) {
  const plan = userDoc.plan || 'FREE';
  return {
    id: String(userDoc._id || userDoc.id),
    name: userDoc.name,
    email: userDoc.email,
    phone: userDoc.phone || '',
    plan,
    isPro: plan === 'PRO_MONTHLY' || plan === 'PRO_YEARLY',
    planExpiresAt: userDoc.planExpiresAt || null,
    usageStats: {
      trainSearches: userDoc.usageStats?.trainSearches || 0,
      voicePlays: userDoc.usageStats?.voicePlays || 0,
      foodOrders: userDoc.usageStats?.foodOrders || 0,
      stayBookings: userDoc.usageStats?.stayBookings || 0,
    },
    createdAt: userDoc.createdAt,
  };
}

function signToken(user) {
  return jwt.sign(
    {
      sub: String(user.id),
      email: user.email,
      name: user.name,
    },
    env.jwtSecret,
    { expiresIn: '7d' }
  );
}

export async function signup({ name, email, phone = '', password }) {
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPhone = String(phone || '').replace(/\D/g, '').slice(0, 10);
  const rawPassword = String(password || '');

  if (cleanName.length < 2) {
    throw createError('Name must be at least 2 characters.', 400, 'INVALID_NAME');
  }
  if (!EMAIL_REGEX.test(cleanEmail)) {
    throw createError('Please enter a valid email address.', 400, 'INVALID_EMAIL');
  }
  if (rawPassword.length < 6) {
    throw createError('Password must be at least 6 characters.', 400, 'WEAK_PASSWORD');
  }

  const passwordHash = await bcrypt.hash(rawPassword, 10);

  if (isDbConnected()) {
    const existing = await User.findOne({ email: cleanEmail }).lean();
    if (existing) {
      throw createError(
        'An account with this email already exists.',
        409,
        'EMAIL_EXISTS'
      );
    }
    const created = await User.create({
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      passwordHash,
    });
    const user = sanitizeUser(created.toObject());
    return { token: signToken(user), user, storage: 'mongodb' };
  }

  if (memoryUsersByEmail.has(cleanEmail)) {
    throw createError(
      'An account with this email already exists.',
      409,
      'EMAIL_EXISTS'
    );
  }

  const memDoc = {
    id: `mem-user-${memoryUserSeq++}`,
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    passwordHash,
    plan: 'FREE',
    planExpiresAt: null,
    usageStats: {
      trainSearches: 0,
      voicePlays: 0,
      foodOrders: 0,
      stayBookings: 0,
    },
    createdAt: new Date().toISOString(),
  };
  memoryUsersByEmail.set(cleanEmail, memDoc);
  memoryUsersById.set(memDoc.id, memDoc);

  const user = sanitizeUser(memDoc);
  return { token: signToken(user), user, storage: 'memory-fallback' };
}

export async function login({ email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const rawPassword = String(password || '');

  if (!EMAIL_REGEX.test(cleanEmail) || !rawPassword) {
    throw createError('Please enter both email and password.', 400, 'INVALID_INPUT');
  }

  let found = null;
  let storage = 'memory-fallback';

  if (isDbConnected()) {
    found = await User.findOne({ email: cleanEmail }).lean();
    storage = 'mongodb';
  } else {
    found = memoryUsersByEmail.get(cleanEmail) || null;
  }

  if (!found) {
    throw createError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const matches = await bcrypt.compare(rawPassword, found.passwordHash);
  if (!matches) {
    throw createError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const user = sanitizeUser(found);
  return { token: signToken(user), user, storage };
}

export async function getProfile(userId) {
  if (isDbConnected()) {
    const found = await User.findById(userId).lean();
    if (!found) {
      throw createError('User account not found.', 404, 'USER_NOT_FOUND');
    }
    return sanitizeUser(found);
  }

  const found = memoryUsersById.get(String(userId));
  if (!found) {
    throw createError('User account not found.', 404, 'USER_NOT_FOUND');
  }
  return sanitizeUser(found);
}

export async function setUserPlan(userId, plan, planExpiresAt) {
  if (isDbConnected()) {
    const updated = await User.findByIdAndUpdate(
      userId,
      { $set: { plan, planExpiresAt } },
      { new: true }
    ).lean();
    if (!updated) {
      throw createError('User account not found.', 404, 'USER_NOT_FOUND');
    }
    return sanitizeUser(updated);
  }

  const found = memoryUsersById.get(String(userId));
  if (!found) {
    throw createError('User account not found.', 404, 'USER_NOT_FOUND');
  }
  found.plan = plan;
  found.planExpiresAt = planExpiresAt;
  return sanitizeUser(found);
}

export async function incrementUserUsage(userId, field) {
  if (!userId || !['trainSearches', 'voicePlays', 'foodOrders', 'stayBookings'].includes(field)) {
    return null;
  }
  if (isDbConnected()) {
    const updated = await User.findByIdAndUpdate(
      userId,
      { $inc: { [`usageStats.${field}`]: 1 } },
      { new: true }
    ).lean();
    return updated ? sanitizeUser(updated) : null;
  }

  const found = memoryUsersById.get(String(userId));
  if (!found) return null;
  found.usageStats = found.usageStats || {
    trainSearches: 0,
    voicePlays: 0,
    foodOrders: 0,
    stayBookings: 0,
  };
  found.usageStats[field] = (found.usageStats[field] || 0) + 1;
  return sanitizeUser(found);
}

export async function getMonetizationAccountStats() {
  if (isDbConnected()) {
    const [totalUsers, proUsers] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ plan: { $in: ['PRO_MONTHLY', 'PRO_YEARLY'] } }),
    ]);
    return { totalUsers, proUsers };
  }

  const users = Array.from(memoryUsersById.values());
  const proUsers = users.filter(
    (u) => u.plan === 'PRO_MONTHLY' || u.plan === 'PRO_YEARLY'
  ).length;
  return { totalUsers: users.length, proUsers };
}
