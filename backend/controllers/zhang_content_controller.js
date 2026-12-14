/* 张志翔 | 24002060419 | 2026-12-10 | GPT-6 */
'use strict';

const zhang_model = require('../models/zhang_content_model');
const { zhang_success, zhang_failure } = require('../services/zhang_response');

function zhang_query(zhang_req) {
  const zhang_page = Number(zhang_req.query.zhang_page || 1);
  const zhang_size = Number(zhang_req.query.zhang_size || 6);
  if (!Number.isSafeInteger(zhang_page) || zhang_page < 1 || zhang_page > 100000 || !Number.isInteger(zhang_size) || zhang_size < 1 || zhang_size > 24) return null;
  return { zhang_page, zhang_size, zhang_keyword: String(zhang_req.query.zhang_keyword || '').trim().slice(0, 80), zhang_category: String(zhang_req.query.zhang_category || '').trim().slice(0, 40) };
}

async function zhang_announcements(zhang_req, zhang_res) {
  const zhang_filter = zhang_query(zhang_req);
  if (!zhang_filter) return zhang_failure(zhang_res, 400, 40030, '分页参数不正确');
  return zhang_success(zhang_res, await zhang_model.zhang_announcements(zhang_filter));
}

async function zhang_announcement(zhang_req, zhang_res) {
  const zhang_id = Number(zhang_req.params.zhang_id);
  if (!Number.isSafeInteger(zhang_id) || zhang_id <= 0) return zhang_failure(zhang_res, 400, 40031, '公告编号不正确');
  const zhang_item = await zhang_model.zhang_announcement(zhang_id);
  if (!zhang_item) return zhang_failure(zhang_res, 404, 40430, '公告不存在或尚未发布');
  return zhang_success(zhang_res, { zhang_item });
}

async function zhang_cards(zhang_req, zhang_res) {
  const zhang_filter = zhang_query(zhang_req);
  if (!zhang_filter) return zhang_failure(zhang_res, 400, 40030, '分页参数不正确');
  return zhang_success(zhang_res, await zhang_model.zhang_cards(zhang_filter));
}

module.exports = { zhang_announcements, zhang_announcement, zhang_cards };
