/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

'use strict';

const zhang_community_model = require('../models/zhang_community_model');
const { zhang_success, zhang_failure } = require('../services/zhang_response');

function zhang_get_positive_id(zhang_value) {
  const zhang_text = String(zhang_value || '');
  return /^\d+$/.test(zhang_text) && Number(zhang_text) > 0 ? Number(zhang_text) : 0;
}

async function zhang_list(zhang_req, zhang_res) {
  const zhang_category = String(zhang_req.query.zhang_category || 'new');
  if (!['hot', 'new', 'official', 'intro'].includes(zhang_category)) {
    return zhang_failure(zhang_res, 400, 40020, '社区分类不存在');
  }
  const zhang_user_id = zhang_req.zhang_user ? zhang_req.zhang_user.zhang_id : null;
  const zhang_data = await zhang_community_model.zhang_get_community(zhang_category, zhang_user_id);
  const zhang_count = zhang_data.zhang_items ? zhang_data.zhang_items.length : zhang_data.zhang_intro.zhang_levels.length;
  console.log('社区数据响应', { zhang_category, zhang_count });
  return zhang_success(zhang_res, zhang_data);
}

async function zhang_comments(zhang_req, zhang_res) {
  const zhang_play_id = zhang_get_positive_id(zhang_req.params.zhang_play_id);
  const zhang_page = zhang_get_positive_id(zhang_req.query.zhang_page || 1);
  const zhang_size = zhang_get_positive_id(zhang_req.query.zhang_size || 20);
  if (!zhang_play_id || !zhang_page || !zhang_size || zhang_size > 50) {
    return zhang_failure(zhang_res, 400, 40021, '动态编号或分页参数无效');
  }
  const zhang_data = await zhang_community_model.zhang_get_play_comments(zhang_play_id, zhang_page, zhang_size);
  if (!zhang_data) return zhang_failure(zhang_res, 404, 40421, '动态不存在');
  return zhang_success(zhang_res, zhang_data);
}

async function zhang_like(zhang_req, zhang_res) {
  const zhang_play_id = zhang_get_positive_id(zhang_req.params.zhang_play_id);
  if (!zhang_play_id) return zhang_failure(zhang_res, 400, 40022, '动态编号无效');
  const zhang_data = await zhang_community_model.zhang_toggle_like(zhang_play_id, zhang_req.zhang_user.zhang_id);
  if (!zhang_data) return zhang_failure(zhang_res, 404, 40421, '动态不存在');
  console.log('社区点赞状态已更新', { zhang_play_id, zhang_user_id: zhang_req.zhang_user.zhang_id, ...zhang_data });
  return zhang_success(zhang_res, zhang_data, zhang_data.zhang_is_liked ? '已点赞' : '已取消点赞');
}

async function zhang_create_comment(zhang_req, zhang_res) {
  const zhang_play_id = zhang_get_positive_id(zhang_req.params.zhang_play_id);
  const zhang_content = String(zhang_req.body.zhang_content || '').trim();
  if (!zhang_play_id) return zhang_failure(zhang_res, 400, 40022, '动态编号无效');
  if (!zhang_content || zhang_content.length > 500) return zhang_failure(zhang_res, 400, 40023, '评论内容需为 1 至 500 个字符');
  const zhang_comment_id = await zhang_community_model.zhang_create_comment(zhang_play_id, zhang_req.zhang_user.zhang_id, zhang_content);
  if (!zhang_comment_id) return zhang_failure(zhang_res, 404, 40421, '动态不存在');
  console.log('社区评论已保存', { zhang_play_id, zhang_user_id: zhang_req.zhang_user.zhang_id, zhang_comment_id });
  return zhang_success(zhang_res, { zhang_comment_id }, '评论已发布');
}

module.exports = { zhang_list, zhang_comments, zhang_like, zhang_create_comment };
