/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

'use strict';

const zhang_user_model = require('../models/zhang_user_model');
const { zhang_success, zhang_failure } = require('../services/zhang_response');

async function zhang_profile(zhang_req, zhang_res) {
  const zhang_user_id = zhang_req.zhang_user.zhang_id;
  const [zhang_user, zhang_plays, zhang_collections] = await Promise.all([
    zhang_user_model.zhang_find_user_by_id(zhang_user_id),
    zhang_user_model.zhang_get_recent_plays(zhang_user_id),
    zhang_user_model.zhang_get_collections(zhang_user_id)
  ]);
  if (!zhang_user) return zhang_failure(zhang_res, 404, 40401, '用户不存在');
  return zhang_success(zhang_res, { zhang_user, zhang_plays, zhang_collections });
}

module.exports = { zhang_profile };
