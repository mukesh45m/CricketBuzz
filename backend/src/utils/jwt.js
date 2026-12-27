import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const DURATION_UNITS_MS = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

function parseDurationMs(value) {
  if (typeof value === 'number') return value;
  const match = /^(\d+)([smhd])$/.exec(String(value).trim());
  if (!match) return 24 * 60 * 60 * 1000;
  return Number(match[1]) * DURATION_UNITS_MS[match[2]];
}

export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      tv: user.tokenVersion ?? 0,
    },
    env.JWT_SECRET,
    {
      expiresIn: env.JWT_EXPIRES_IN,
      issuer: 'cricketbuzz',
    }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_SECRET, {
    issuer: 'cricketbuzz',
  });
}

export function getAuthCookieOptions() {
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE || env.isProd,
    sameSite: env.COOKIE_SAME_SITE,
    maxAge: parseDurationMs(env.JWT_EXPIRES_IN),
    path: '/',
  };
}

export function setAuthCookie(res, token) {
  res.cookie(env.COOKIE_NAME, token, getAuthCookieOptions());
}

export function clearAuthCookie(res) {
  const { maxAge: _maxAge, ...clearOpts } = getAuthCookieOptions();
  res.clearCookie(env.COOKIE_NAME, clearOpts);
}
