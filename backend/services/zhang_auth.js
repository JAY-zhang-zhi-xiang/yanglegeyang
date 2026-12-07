/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

'use strict';

const zhang_crypto = require('node:crypto');

function zhang_base64url(zhang_value) {
  return Buffer.from(zhang_value).toString('base64url');
}

function zhang_sign_token(zhang_payload, zhang_expires_seconds) {
  const zhang_secret = process.env.ZHANG_JWT_SECRET || 'development-secret-change-me';
  const zhang_header = zhang_base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const zhang_body = zhang_base64url(JSON.stringify({
    ...zhang_payload,
    zhang_exp: Math.floor(Date.now() / 1000) + (zhang_expires_seconds || 604800)
  }));
  const zhang_signature = zhang_crypto
    .createHmac('sha256', zhang_secret)
    .update(zhang_header + '.' + zhang_body)
    .digest('base64url');
  return zhang_header + '.' + zhang_body + '.' + zhang_signature;
}

function zhang_verify_token(zhang_token) {
  if (!zhang_token || typeof zhang_token !== 'string') return null;
  const zhang_parts = zhang_token.split('.');
  if (zhang_parts.length !== 3) return null;
  const zhang_secret = process.env.ZHANG_JWT_SECRET || 'development-secret-change-me';
  const zhang_expected = zhang_crypto
    .createHmac('sha256', zhang_secret)
    .update(zhang_parts[0] + '.' + zhang_parts[1])
    .digest('base64url');
  const zhang_a = Buffer.from(zhang_expected);
  const zhang_b = Buffer.from(zhang_parts[2]);
  if (zhang_a.length !== zhang_b.length || !zhang_crypto.timingSafeEqual(zhang_a, zhang_b)) return null;
  try {
    const zhang_payload = JSON.parse(Buffer.from(zhang_parts[1], 'base64url').toString('utf8'));
    if (!zhang_payload.zhang_exp || zhang_payload.zhang_exp < Math.floor(Date.now() / 1000)) return null;
    return zhang_payload;
  } catch (zhang_error) {
    return null;
  }
}

function zhang_hash_password(zhang_password) {
  const zhang_salt = zhang_crypto.randomBytes(16).toString('hex');
  const zhang_hash = zhang_crypto.scryptSync(String(zhang_password), zhang_salt, 32).toString('hex');
  return zhang_salt + ':' + zhang_hash;
}

function zhang_verify_password(zhang_password, zhang_stored) {
  const zhang_parts = String(zhang_stored || '').split(':');
  if (zhang_parts.length !== 2) return false;
  const zhang_hash = zhang_crypto.scryptSync(String(zhang_password), zhang_parts[0], 32).toString('hex');
  const zhang_a = Buffer.from(zhang_hash, 'hex');
  const zhang_b = Buffer.from(zhang_parts[1], 'hex');
  return zhang_a.length === zhang_b.length && zhang_crypto.timingSafeEqual(zhang_a, zhang_b);
}

module.exports = {
  zhang_sign_token,
  zhang_verify_token,
  zhang_hash_password,
  zhang_verify_password
};
