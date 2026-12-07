/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

'use strict';

const { zhang_pool } = require('../config/zhang_db');

async function zhang_find_user_by_username(zhang_username) {
  const [zhang_rows] = await zhang_pool.execute(
    'SELECT * FROM zhang_users WHERE zhang_username = ? LIMIT 1',
    [zhang_username]
  );
  return zhang_rows[0] || null;
}

async function zhang_find_user_by_id(zhang_id) {
  const [zhang_rows] = await zhang_pool.execute(
    'SELECT zhang_id, zhang_username, zhang_nickname, zhang_avatar, zhang_highest_level, zhang_total_wins, zhang_created_at FROM zhang_users WHERE zhang_id = ? LIMIT 1',
    [zhang_id]
  );
  return zhang_rows[0] || null;
}

async function zhang_create_user(zhang_data) {
  const [zhang_result] = await zhang_pool.execute(
    'INSERT INTO zhang_users (zhang_username, zhang_password, zhang_nickname, zhang_avatar, zhang_created_at, zhang_updated_at) VALUES (?, ?, ?, ?, NOW(), NOW())',
    [zhang_data.zhang_username, zhang_data.zhang_password, zhang_data.zhang_nickname, zhang_data.zhang_avatar]
  );
  return zhang_find_user_by_id(zhang_result.insertId);
}

async function zhang_get_recent_plays(zhang_user_id) {
  const [zhang_rows] = await zhang_pool.execute(
    'SELECT p.zhang_id, p.zhang_result, p.zhang_duration_ms, p.zhang_steps, p.zhang_created_at, l.zhang_name AS zhang_level_name FROM zhang_plays p JOIN zhang_levels l ON l.zhang_id = p.zhang_level_id WHERE p.zhang_user_id = ? ORDER BY p.zhang_created_at DESC LIMIT 10',
    [zhang_user_id]
  );
  return zhang_rows;
}

async function zhang_get_collections(zhang_user_id) {
  const [zhang_rows] = await zhang_pool.execute(
    'SELECT c.zhang_id, c.zhang_name, c.zhang_image, uc.zhang_created_at FROM zhang_user_collections uc JOIN zhang_cards c ON c.zhang_id = uc.zhang_card_id WHERE uc.zhang_user_id = ? ORDER BY uc.zhang_created_at DESC',
    [zhang_user_id]
  );
  return zhang_rows;
}

module.exports = {
  zhang_find_user_by_username,
  zhang_find_user_by_id,
  zhang_create_user,
  zhang_get_recent_plays,
  zhang_get_collections
};
