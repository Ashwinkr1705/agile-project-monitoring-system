'use strict';
const crypto = require('node:crypto');

const SECRET = process.env.JWT_SECRET || 'dev-only-secret-change-me';

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
function verifyPassword(password, stored) {
  const [salt, hash] = String(stored).split(':');
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(candidate, 'hex'));
}
const b64url = (s) => Buffer.from(s).toString('base64url');
function signToken(user) {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = b64url(JSON.stringify({ sub: user.id, email: user.email, role: user.role, name: user.name, exp: Date.now() + 1000 * 60 * 60 * 24 }));
  const sig = crypto.createHmac('sha256', SECRET).update(`${header}.${payload}`).digest('base64url');
  return `${header}.${payload}.${sig}`;
}
function verifyToken(token) {
  try {
    const [header, payload, sig] = String(token).split('.');
    if (!header || !payload || !sig) return null;
    const expected = crypto.createHmac('sha256', SECRET).update(`${header}.${payload}`).digest('base64url');
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (data.exp && data.exp < Date.now()) return null;
    return data;
  } catch { return null; }
}
const ROLES = ['student', 'employee', 'teacher', 'manager'];
const isReviewer = (role) => role === 'teacher' || role === 'manager';
const isMember = (role) => role === 'student' || role === 'employee';
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, createdAt: u.createdAt });

module.exports = { hashPassword, verifyPassword, signToken, verifyToken, ROLES, isReviewer, isMember, publicUser };
