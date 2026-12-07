/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

'use strict';

function zhang_success(zhang_res, zhang_data, zhang_msg) {
  return zhang_res.json({ code: 0, msg: zhang_msg || '操作成功', data: zhang_data || {} });
}

function zhang_failure(zhang_res, zhang_status, zhang_code, zhang_msg, zhang_data) {
  return zhang_res.status(zhang_status).json({
    code: zhang_code,
    msg: zhang_msg,
    data: zhang_data || {}
  });
}

function zhang_async(zhang_handler) {
  return function zhang_async_handler(zhang_req, zhang_res, zhang_next) {
    Promise.resolve(zhang_handler(zhang_req, zhang_res, zhang_next)).catch(zhang_next);
  };
}

module.exports = { zhang_success, zhang_failure, zhang_async };
