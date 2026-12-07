/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

'use strict';

const { zhang_pool } = require('../config/zhang_db');

async function zhang_list_levels(zhang_query) {
  const zhang_page = Math.max(1, Number(zhang_query.zhang_page) || 1);
  const zhang_size = Math.min(20, Math.max(1, Number(zhang_query.zhang_size) || 6));
  const zhang_offset = (zhang_page - 1) * zhang_size;
  const zhang_where = ['zhang_enabled = 1'];
  const zhang_params = [];
  if (zhang_query.zhang_keyword) {
    zhang_where.push('(zhang_name LIKE ? OR zhang_summary LIKE ?)');
    zhang_params.push('%' + zhang_query.zhang_keyword + '%', '%' + zhang_query.zhang_keyword + '%');
  }
  if (zhang_query.zhang_difficulty) {
    zhang_where.push('zhang_difficulty = ?');
    zhang_params.push(zhang_query.zhang_difficulty);
  }
  const zhang_where_sql = zhang_where.join(' AND ');
  const [zhang_count_rows] = await zhang_pool.execute(
    'SELECT COUNT(*) AS zhang_total FROM zhang_levels WHERE ' + zhang_where_sql,
    zhang_params
  );
  const [zhang_rows] = await zhang_pool.execute(
    'SELECT zhang_id, zhang_name, zhang_summary, zhang_difficulty, zhang_types, zhang_per_type, zhang_layers, zhang_cover_image FROM zhang_levels WHERE ' + zhang_where_sql + ' ORDER BY zhang_sort_order, zhang_id LIMIT ? OFFSET ?',
    zhang_params.concat([zhang_size, zhang_offset])
  );
  return { zhang_list: zhang_rows, zhang_total: zhang_count_rows[0].zhang_total, zhang_page, zhang_size };
}

async function zhang_get_level(zhang_id) {
  const [zhang_rows] = await zhang_pool.execute(
    'SELECT zhang_id, zhang_name, zhang_summary, zhang_description, zhang_difficulty, zhang_types, zhang_per_type, zhang_layers, zhang_cols, zhang_rows, zhang_tension, zhang_cover_image FROM zhang_levels WHERE zhang_id = ? AND zhang_enabled = 1 LIMIT 1',
    [zhang_id]
  );
  return zhang_rows[0] || null;
}

module.exports = { zhang_list_levels, zhang_get_level };
