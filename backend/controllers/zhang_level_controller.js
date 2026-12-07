/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

'use strict';

const zhang_level_model = require('../models/zhang_level_model');
const { zhang_success, zhang_failure } = require('../services/zhang_response');

async function zhang_list(zhang_req, zhang_res) {
  const zhang_result = await zhang_level_model.zhang_list_levels({
    zhang_keyword: String(zhang_req.query.zhang_keyword || '').trim().slice(0, 40),
    zhang_difficulty: String(zhang_req.query.zhang_difficulty || '').trim().slice(0, 20),
    zhang_page: zhang_req.query.zhang_page,
    zhang_size: zhang_req.query.zhang_size
  });
  return zhang_success(zhang_res, zhang_result);
}

async function zhang_detail(zhang_req, zhang_res) {
  const zhang_id = Number(zhang_req.params.zhang_id);
  if (!Number.isInteger(zhang_id) || zhang_id <= 0) {
    return zhang_failure(zhang_res, 400, 40003, '关卡 id 不正确');
  }
  const zhang_level = await zhang_level_model.zhang_get_level(zhang_id);
  if (!zhang_level) return zhang_failure(zhang_res, 404, 40402, '关卡不存在');
  return zhang_success(zhang_res, { zhang_level });
}

module.exports = { zhang_list, zhang_detail };
