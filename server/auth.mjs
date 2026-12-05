import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SECRET_FILE = path.join(__dirname, 'data', '.jwt_secret');

const TOKEN_TTL_SEC = 7 * 86_400; // 7 天

function getJwtSecret() {
  if ((process.env.AUTH_JWT_SECRET || '').trim()) {
    return process.env.AUTH_JWT_SECRET.trim();
  }
  if (!fs.existsSync(SECRET_FILE)) {
    fs.mkdirSync(path.dirname(SECRET_FILE), { recursive: true });
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(SECRET_FILE, generated, 'utf-8');
    return generated;
  }
  return fs.readFileSync(SECRET_FILE, 'utf-8').trim();
}

/**
 * 使用 Node 原生 scrypt + 随机盐进行安全密码哈希
 */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  const [salt, keyHex] = String(storedHash || '').split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function b64urlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function b64urlDecode(str) {
  return Buffer.from(str, 'base64url').toString('utf-8');
}

/**
 * 签发标准 HS256 JWT
 */
export function signAuthToken(payload) {
  const header = b64urlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const nowSec = Math.floor(Date.now() / 1000);
  const body = b64urlEncode(
    JSON.stringify({
      ...payload,
      iat: nowSec,
      exp: nowSec + TOKEN_TTL_SEC,
    })
  );
  const sig = crypto
    .createHmac('sha256', getJwtSecret())
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${sig}`;
}

/**
 * 校验 HS256 JWT，非法或过期返回 null
 */
export function verifyAuthToken(token) {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expected = crypto
      .createHmac('sha256', getJwtSecret())
      .update(`${header}.${body}`)
      .digest('base64url');

    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const payload = JSON.parse(b64urlDecode(body));
    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp < nowSec) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function extractBearerToken(req) {
  const auth = req.headers['authorization'];
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

/**
 * 订阅有效期与剩余天数计算（用于套餐到期熔断）
 */
export function getSubscriptionStatus(profile) {
  if (!profile) {
    return { active: false, daysLeft: 0, planLabel: '未登录' };
  }
  const expiresMs = Date.parse(profile.plan_expires_at || '');
  const diffMs = Number.isNaN(expiresMs) ? -1 : expiresMs - Date.now();
  const active = diffMs > 0;
  const daysLeft = active ? Math.max(1, Math.ceil(diffMs / 86_400_000)) : 0;
  const planMap = {
    free_trial: '3 天免费体验',
    personal: '个人商家版',
    agency: '机构多品牌版',
  };
  return {
    active,
    daysLeft,
    planTier: profile.plan_tier,
    planLabel: planMap[profile.plan_tier] || profile.plan_tier,
    maxBrands: Number(profile.max_brands || 1),
    expiresAt: profile.plan_expires_at,
  };
}
