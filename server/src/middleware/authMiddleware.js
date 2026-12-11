import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

function extractBearerToken(req) {
  const header = req.header('authorization') || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

export function requireAuth(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    const err = new Error('Please sign in to access this feature.');
    err.statusCode = 401;
    err.code = 'UNAUTHORIZED';
    return next(err);
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    req.user = {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
    };
    return next();
  } catch {
    const err = new Error('Your session has expired. Please sign in again.');
    err.statusCode = 401;
    err.code = 'INVALID_TOKEN';
    return next(err);
  }
}

export function optionalAuth(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) return next();

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    req.user = {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
    };
  } catch {
    // Ignore invalid/expired optional token so public/guest flows keep working
  }
  return next();
}
