/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

'use strict';

const zhang_community_model = require('../models/zhang_community_model');
const { zhang_success, zhang_failure } = require('../services/zhang_response');

async function zhang_list(zhang_req, zhang_res) {
  const zhang_category = String(zhang_req.query.zhang_category || 'new');
  if (!['hot', 'new', 'official', 'intro'].includes(zhang_category)) {
    return zhang_failure(zhang_res, 400, 40020, '社区分类不存在');
  }
  const zhang_data = await zhang_community_model.zhang_get_community(zhang_category);
  const zhang_count = zhang_data.zhang_items ? zhang_data.zhang_items.length : zhang_data.zhang_intro.zhang_levels.length;
  console.log('社区数据响应', { zhang_category, zhang_count });
  return zhang_success(zhang_res, zhang_data);
}

module.exports = { zhang_list };
