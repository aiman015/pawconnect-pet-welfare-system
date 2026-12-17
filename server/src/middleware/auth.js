import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const AUTH_COOKIE_NAME = 'pawconnect_token';

const extractToken = (req) => {
  if (req.cookies && req.cookies[AUTH_COOKIE_NAME]) {
    return req.cookies[AUTH_COOKIE_NAME];
  }
  return null;
};

/**
 * Verifies JWT exclusively from the httpOnly auth cookie,
 * fetches the user from MongoDB, and verifies account active status.
 */
export const protect = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);

  if (!token) {
    throw new ApiError(401, 'Authentication required. Please log in.');
  }

  const decoded = jwt.verify(token, env.jwtSecret);
  const user = await User.findById(decoded.id || decoded.sub);

  if (!user) {
    throw new ApiError(401, 'Account no longer exists. Please sign in again.');
  }

  if (!user.isActive) {
    throw new ApiError(
      403,
      'Your account has been deactivated. Please contact an administrator.'
    );
  }

  req.user = user;
  next();
});

/**
 * Optional authentication: attaches req.user if a valid active JWT is present,
 * otherwise continues silently.
 */
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.id || decoded.sub);
    if (user && user.isActive) {
      req.user = user;
    }
  } catch {
    req.user = undefined;
  }

  next();
});

export default protect;
