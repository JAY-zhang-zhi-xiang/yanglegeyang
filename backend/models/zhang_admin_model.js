/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

'use strict';

const { zhang_pool } = require('../config/zhang_db');

const zhang_entities = {
  levels: {
    zhang_table: 'zhang_levels',
    zhang_fields: ['zhang_name', 'zhang_summary', 'zhang_description', 'zhang_difficulty', 'zhang_types', 'zhang_per_type', 'zhang_layers', 'zhang_cols', 'zhang_rows', 'zhang_tension', 'zhang_cover_image', 'zhang_enabled', 'zhang_sort_order'],
    zhang_search: ['zhang_name', 'zhang_summary']
  },
  cards: {
    zhang_table: 'zhang_cards',
    zhang_fields: ['zhang_name', 'zhang_category', 'zhang_image', 'zhang_description', 'zhang_enabled'],
    zhang_search: ['zhang_name', 'zhang_category', 'zhang_description']
  },
  announcements: {
    zhang_table: 'zhang_announcements',
    zhang_fields: ['zhang_title', 'zhang_content', 'zhang_status', 'zhang_publish_at'],
    zhang_search: ['zhang_title', 'zhang_content']
  }
};

function zhang_entity_config(zhang_entity) {
  return zhang_entities[zhang_entity] || null;
}

async function zhang_list_entities(zhang_entity, zhang_query) {
  const zhang_config = zhang_entity_config(zhang_entity);
  if (!zhang_config) return null;
  const zhang_page = Math.max(1, Number(zhang_query.zhang_page) || 1);
  const zhang_size = Math.min(50, Math.max(1, Number(zhang_query.zhang_size) || 10));
  const zhang_offset = (zhang_page - 1) * zhang_size;
  const zhang_keyword = String(zhang_query.zhang_keyword || '').trim().slice(0, 60);
  const zhang_params = [];
  let zhang_where = '';
  if (zhang_keyword) {
    zhang_where = ' WHERE (' + zhang_config.zhang_search.map(function (zhang_field) {
      zhang_params.push('%' + zhang_keyword + '%');
      return zhang_field + ' LIKE ?';
    }).join(' OR ') + ')';
  }
  const [zhang_count] = await zhang_pool.execute(
    'SELECT COUNT(*) AS zhang_total FROM ' + zhang_config.zhang_table + zhang_where,
    zhang_params
  );
  const [zhang_rows] = await zhang_pool.execute(
    'SELECT * FROM ' + zhang_config.zhang_table + zhang_where + ' ORDER BY zhang_id DESC LIMIT ? OFFSET ?',
    zhang_params.concat([zhang_size, zhang_offset])
  );
  return { zhang_list: zhang_rows, zhang_total: zhang_count[0].zhang_total, zhang_page, zhang_size };
}

async function zhang_get_entity(zhang_entity, zhang_id) {
  const zhang_config = zhang_entity_config(zhang_entity);
  if (!zhang_config) return null;
  const [zhang_rows] = await zhang_pool.execute(
    'SELECT * FROM ' + zhang_config.zhang_table + ' WHERE zhang_id = ? LIMIT 1',
    [zhang_id]
  );
  return zhang_rows[0] || null;
}

function zhang_allowed_data(zhang_config, zhang_body) {
  const zhang_data = {};
  zhang_config.zhang_fields.forEach(function (zhang_field) {
    if (Object.prototype.hasOwnProperty.call(zhang_body, zhang_field)) {
      zhang_data[zhang_field] = zhang_body[zhang_field];
    }
  });
  return zhang_data;
}

async function zhang_create_entity(zhang_entity, zhang_body) {
  const zhang_config = zhang_entity_config(zhang_entity);
  if (!zhang_config) return null;
  const zhang_data = zhang_allowed_data(zhang_config, zhang_body);
  const zhang_fields = Object.keys(zhang_data);
  if (!zhang_fields.length) throw new Error('没有可写入的字段');
  const zhang_sql = 'INSERT INTO ' + zhang_config.zhang_table + ' (' + zhang_fields.join(', ') + ', zhang_created_at, zhang_updated_at) VALUES (' + zhang_fields.map(function () { return '?'; }).join(', ') + ', NOW(), NOW())';
  const [zhang_result] = await zhang_pool.execute(zhang_sql, zhang_fields.map(function (zhang_field) { return zhang_data[zhang_field]; }));
  return zhang_get_entity(zhang_entity, zhang_result.insertId);
}

async function zhang_update_entity(zhang_entity, zhang_id, zhang_body) {
  const zhang_config = zhang_entity_config(zhang_entity);
  if (!zhang_config) return null;
  const zhang_data = zhang_allowed_data(zhang_config, zhang_body);
  const zhang_fields = Object.keys(zhang_data);
  if (!zhang_fields.length) throw new Error('没有可修改的字段');
  const zhang_sql = 'UPDATE ' + zhang_config.zhang_table + ' SET ' + zhang_fields.map(function (zhang_field) { return zhang_field + ' = ?'; }).join(', ') + ', zhang_updated_at = NOW() WHERE zhang_id = ?';
  await zhang_pool.execute(zhang_sql, zhang_fields.map(function (zhang_field) { return zhang_data[zhang_field]; }).concat([zhang_id]));
  return zhang_get_entity(zhang_entity, zhang_id);
}

async function zhang_delete_entity(zhang_entity, zhang_id) {
  const zhang_config = zhang_entity_config(zhang_entity);
  if (!zhang_config) return null;
  const [zhang_result] = await zhang_pool.execute(
    'DELETE FROM ' + zhang_config.zhang_table + ' WHERE zhang_id = ?',
    [zhang_id]
  );
  return zhang_result.affectedRows > 0;
}

async function zhang_get_stats() {
  const [zhang_users] = await zhang_pool.query('SELECT COUNT(*) AS zhang_total FROM zhang_users');
  const [zhang_plays] = await zhang_pool.query("SELECT COUNT(*) AS zhang_total, SUM(zhang_result = 'win') AS zhang_wins FROM zhang_plays");
  const [zhang_levels] = await zhang_pool.query('SELECT COUNT(*) AS zhang_total FROM zhang_levels WHERE zhang_enabled = 1');
  const [zhang_daily] = await zhang_pool.query("SELECT DATE(zhang_created_at) AS zhang_date, COUNT(*) AS zhang_count FROM zhang_plays WHERE zhang_created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) GROUP BY DATE(zhang_created_at) ORDER BY zhang_date");
  const zhang_total = Number(zhang_plays[0].zhang_total || 0);
  const zhang_wins = Number(zhang_plays[0].zhang_wins || 0);
  return {
    zhang_users: Number(zhang_users[0].zhang_total || 0),
    zhang_plays: zhang_total,
    zhang_win_rate: zhang_total ? Math.round(zhang_wins / zhang_total * 1000) / 10 : 0,
    zhang_levels: Number(zhang_levels[0].zhang_total || 0),
    zhang_daily
  };
}

module.exports = {
  zhang_entity_config,
  zhang_list_entities,
  zhang_get_entity,
  zhang_create_entity,
  zhang_update_entity,
  zhang_delete_entity,
  zhang_get_stats
};
