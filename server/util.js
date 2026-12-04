/* 通用工具：JWT、密码哈希、关卡签名、限流、校验 */
'use strict';

const crypto = require('node:crypto');

/* ---------------- 环境配置 ---------------- */
const env = {
  PORT: parseInt(process.env.PORT || '8787', 10),
  HOST: process.env.HOST || '0.0.0.0',
  DATA_DIR: process.env.DATA_DIR || require('node:path').join(__dirname, '..', 'data'),
  JWT_SECRET: process.env.JWT_SECRET || 'dev-jwt-secret-change-me',
  SIGN_SECRET: process.env.SIGN_SECRET || 'dev-sign-secret-change-me',
  ADMIN_USER: process.env.ADMIN_USER || 'admin',
  ADMIN_PASS: process.env.ADMIN_PASS || 'admin123',
  CORS_ORIGIN: process.env.CORS_ORIGIN || '*',
  TRUST_PROXY: process.env.TRUST_PROXY === '1',
  // 反作弊：每张牌的最短耗时（毫秒），低于这个值判为异常成绩
  MIN_MS_PER_TILE: parseInt(process.env.MIN_MS_PER_TILE || '180', 10)
};

/* ---------------- base64url ---------------- */
function b64u(buf) {
  return Buffer.from(buf).toString('base64')
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64uDecode(str) {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  return Buffer.from(str, 'base64');
}

/* ---------------- HMAC ---------------- */
function hmac(data, secret) {
  return crypto.createHmac('sha256', secret).update(data).digest();
}
function safeEqual(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

/* ---------------- JWT (HS256) ---------------- */
function jwtSign(payload, ttlSec) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64u(JSON.stringify(Object.assign({ iat: now, exp: now + (ttlSec || 86400) }, payload)));
  const sig = b64u(hmac(head + '.' + body, env.JWT_SECRET));
  return head + '.' + body + '.' + sig;
}

function jwtVerify(token) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [head, body, sig] = parts;
  const expect = b64u(hmac(head + '.' + body, env.JWT_SECRET));
  if (!safeEqual(sig, expect)) return null;
  let payload;
  try { payload = JSON.parse(b64uDecode(body).toString('utf8')); } catch (e) { return null; }
  if (!payload || typeof payload.exp !== 'number') return null;
  if (payload.exp < Math.floor(Date.now() / 1000)) return null;
  return payload;
}

/* ---------------- 密码 (scrypt) ---------------- */
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 32).toString('hex');
  return salt + ':' + hash;
}
function verifyPassword(password, stored) {
  if (typeof stored !== 'string' || stored.indexOf(':') < 0) return false;
  const [salt, hash] = stored.split(':');
  const calc = crypto.scryptSync(String(password), salt, 32).toString('hex');
  return safeEqual(calc, hash);
}

/* ---------------- 关卡签名（防伪造关卡参数） ---------------- */
function signLevel(level) {
  const raw = [level.id, level.types, level.per_type, level.layers,
    level.cols, level.rows, level.tension, level.seed].join('|');
  return b64u(hmac(raw, env.SIGN_SECRET)).slice(0, 32);
}
function verifyLevelSig(level, sig) {
  if (!sig) return false;
  return safeEqual(signLevel(level), String(sig));
}

/* ---------------- 关卡种子派生 ----------------
 * shared     : 所有人同一盘面（竞速榜，可比性最好）
 * per_player : 每个玩家每天一套盘面（默认，像羊了个羊；同一天重开不会换，刷不到简单局）
 * per_play   : 每局都换盘面（最随机，但能反复重开刷手气）
 */
function deriveLevelSeed(device, level, mode, dayOffset) {
  if (mode === 'shared') return level.seed >>> 0;
  if (mode === 'per_play') return crypto.randomInt(1, 0x7fffffff) >>> 0;
  const day = Math.floor(Date.now() / 86400000) + (dayOffset || 0);   // UTC 天
  const h = crypto.createHmac('sha256', env.SIGN_SECRET)
    .update(String(device) + '|' + level.id + '|' + day).digest();
  return h.readUInt32BE(0) >>> 0;
}

/* ---------------- ID ---------------- */
function randomId(prefix) {
  return (prefix || '') + crypto.randomBytes(9).toString('hex');
}

/* ---------------- 限流（内存滑动窗口） ---------------- */
const buckets = new Map();
function rateLimit(key, limit, windowMs) {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || now > b.resetAt) {
    b = { count: 0, resetAt: now + windowMs };
    buckets.set(key, b);
  }
  b.count += 1;
  if (buckets.size > 20000) buckets.clear();
  return b.count <= limit;
}

/* ---------------- 校验 ---------------- */
function toInt(v, def, min, max) {
  const n = parseInt(v, 10);
  if (!Number.isFinite(n)) return def;
  if (min != null && n < min) return min;
  if (max != null && n > max) return max;
  return n;
}
function toStr(v, def, maxLen) {
  if (typeof v !== 'string') return def;
  const s = v.trim();
  if (!s) return def;
  return maxLen ? s.slice(0, maxLen) : s;
}
function clampNum(v, def, min, max) {
  const n = typeof v === 'number' ? v : parseFloat(v);
  if (!Number.isFinite(n)) return def;
  return Math.min(max, Math.max(min, n));
}

/* ---------------- 时间 ---------------- */
function now() { return Date.now(); }
function iso(ts) { return new Date(ts || Date.now()).toISOString(); }

module.exports = {
  env, b64u, b64uDecode, hmac, safeEqual,
  jwtSign, jwtVerify,
  hashPassword, verifyPassword,
  signLevel, verifyLevelSig, deriveLevelSeed,
  randomId, rateLimit, toInt, toStr, clampNum, now, iso
};
