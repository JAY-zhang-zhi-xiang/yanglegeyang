/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

'use strict';

const zhang_admin_model = require('../models/zhang_admin_model');
const { zhang_success, zhang_failure } = require('../services/zhang_response');

function zhang_entity(zhang_req, zhang_res) {
  const zhang_name = String(zhang_req.params.zhang_entity || '');
  if (!zhang_admin_model.zhang_entity_config(zhang_name)) {
    zhang_failure(zhang_res, 404, 40403, '管理实体不存在');
    return null;
  }
  return zhang_name;
}

async function zhang_list(zhang_req, zhang_res) {
  const zhang_name = zhang_entity(zhang_req, zhang_res);
  if (!zhang_name) return;
  const zhang_data = await zhang_admin_model.zhang_list_entities(zhang_name, zhang_req.query);
  return zhang_success(zhang_res, zhang_data);
}

async function zhang_detail(zhang_req, zhang_res) {
  const zhang_name = zhang_entity(zhang_req, zhang_res);
  if (!zhang_name) return;
  const zhang_item = await zhang_admin_model.zhang_get_entity(zhang_name, Number(zhang_req.params.zhang_id));
  if (!zhang_item) return zhang_failure(zhang_res, 404, 40404, '记录不存在');
  return zhang_success(zhang_res, { zhang_item });
}

async function zhang_create(zhang_req, zhang_res) {
  const zhang_name = zhang_entity(zhang_req, zhang_res);
  if (!zhang_name) return;
  const zhang_item = await zhang_admin_model.zhang_create_entity(zhang_name, zhang_req.body || {});
  return zhang_success(zhang_res, { zhang_item }, '新增成功');
}

async function zhang_update(zhang_req, zhang_res) {
  const zhang_name = zhang_entity(zhang_req, zhang_res);
  if (!zhang_name) return;
  const zhang_id = Number(zhang_req.params.zhang_id);
  const zhang_item = await zhang_admin_model.zhang_update_entity(zhang_name, zhang_id, zhang_req.body || {});
  if (!zhang_item) return zhang_failure(zhang_res, 404, 40404, '记录不存在');
  return zhang_success(zhang_res, { zhang_item }, '修改成功');
}

async function zhang_remove(zhang_req, zhang_res) {
  const zhang_name = zhang_entity(zhang_req, zhang_res);
  if (!zhang_name) return;
  const zhang_deleted = await zhang_admin_model.zhang_delete_entity(zhang_name, Number(zhang_req.params.zhang_id));
  if (!zhang_deleted) return zhang_failure(zhang_res, 404, 40404, '记录不存在');
  return zhang_success(zhang_res, { zhang_deleted: true }, '删除成功');
}

async function zhang_stats(zhang_req, zhang_res) {
  return zhang_success(zhang_res, await zhang_admin_model.zhang_get_stats());
}

module.exports = { zhang_list, zhang_detail, zhang_create, zhang_update, zhang_remove, zhang_stats };
