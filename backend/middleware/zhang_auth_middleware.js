/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

'use strict';

const { zhang_verify_token } = require('../services/zhang_auth');
const { zhang_failure } = require('../services/zhang_response');

function zhang_require_auth(zhang_req, zhang_res, zhang_next) {
  const zhang_header = String(zhang_req.headers.authorization || '');
  const zhang_token = zhang_header.startsWith('Bearer ') ? zhang_header.slice(7) : '';
  const zhang_user = zhang_verify_token(zhang_token);
  if (!zhang_user) return zhang_failure(zhang_res, 401, 40101, '请先登录');
  zhang_req.zhang_user = zhang_user;
  zhang_next();
}

function zhang_optional_auth(zhang_req, zhang_res, zhang_next) {
  const zhang_header = String(zhang_req.headers.authorization || '');
  const zhang_token = zhang_header.startsWith('Bearer ') ? zhang_header.slice(7) : '';
  zhang_req.zhang_user = zhang_verify_token(zhang_token);
  zhang_next();
}

function zhang_require_admin(zhang_req, zhang_res, zhang_next) {
  zhang_require_auth(zhang_req, zhang_res, function zhang_check_role() {
    if (zhang_req.zhang_user.zhang_role !== 'admin') {
      return zhang_failure(zhang_res, 403, 40301, '无管理权限');
    }
    zhang_next();
  });
}

module.exports = { zhang_require_auth, zhang_require_admin, zhang_optional_auth };
