/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

'use strict';

const zhang_user_model = require('../models/zhang_user_model');
const { zhang_hash_password, zhang_verify_password, zhang_sign_token } = require('../services/zhang_auth');
const { zhang_success, zhang_failure } = require('../services/zhang_response');

function zhang_clean_text(zhang_value, zhang_max) {
  return String(zhang_value || '').trim().slice(0, zhang_max);
}

async function zhang_register(zhang_req, zhang_res) {
  const zhang_username = zhang_clean_text(zhang_req.body.zhang_username, 20);
  const zhang_nickname = zhang_clean_text(zhang_req.body.zhang_nickname, 20);
  const zhang_password = String(zhang_req.body.zhang_password || '');
  if (!/^[A-Za-z0-9_]{3,20}$/.test(zhang_username)) {
    return zhang_failure(zhang_res, 400, 40001, '用户名需为 3 至 20 位字母、数字或下划线');
  }
  if (zhang_nickname.length < 2 || zhang_password.length < 6) {
    return zhang_failure(zhang_res, 400, 40002, '昵称至少 2 位，密码至少 6 位');
  }
  if (await zhang_user_model.zhang_find_user_by_username(zhang_username)) {
    return zhang_failure(zhang_res, 409, 40901, '用户名已存在');
  }
  const zhang_user = await zhang_user_model.zhang_create_user({
    zhang_username,
    zhang_nickname,
    zhang_password: zhang_hash_password(zhang_password),
    zhang_avatar: 'images/ui/mascot-win.png'
  });
  return zhang_success(zhang_res, { zhang_user }, '注册成功');
}

async function zhang_login(zhang_req, zhang_res) {
  const zhang_username = zhang_clean_text(zhang_req.body.zhang_username, 20);
  const zhang_password = String(zhang_req.body.zhang_password || '');
  const zhang_row = await zhang_user_model.zhang_find_user_by_username(zhang_username);
  if (!zhang_row || !zhang_verify_password(zhang_password, zhang_row.zhang_password)) {
    return zhang_failure(zhang_res, 401, 40102, '用户名或密码错误');
  }
  const zhang_token = zhang_sign_token({
    zhang_id: zhang_row.zhang_id,
    zhang_username: zhang_row.zhang_username,
    zhang_role: zhang_row.zhang_role || 'user'
  });
  return zhang_success(zhang_res, {
    zhang_token,
    zhang_user: {
      zhang_id: zhang_row.zhang_id,
      zhang_username: zhang_row.zhang_username,
      zhang_nickname: zhang_row.zhang_nickname,
      zhang_role: zhang_row.zhang_role || 'user'
    }
  }, '登录成功');
}

async function zhang_me(zhang_req, zhang_res) {
  const zhang_user = await zhang_user_model.zhang_find_user_by_id(zhang_req.zhang_user.zhang_id);
  if (!zhang_user) return zhang_failure(zhang_res, 404, 40401, '用户不存在');
  return zhang_success(zhang_res, { zhang_user });
}

module.exports = { zhang_register, zhang_login, zhang_me };
