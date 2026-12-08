/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

'use strict';

const { zhang_pool } = require('../config/zhang_db');

async function zhang_get_summary() {
  const [zhang_rows] = await zhang_pool.query(
    "SELECT " +
    "(SELECT COUNT(*) FROM zhang_users WHERE zhang_role = 'user') AS zhang_user_count, " +
    "(SELECT COUNT(*) FROM zhang_plays) AS zhang_play_count, " +
    "(SELECT COUNT(*) FROM zhang_plays WHERE zhang_result = 'win') AS zhang_win_count, " +
    "(SELECT COUNT(*) FROM zhang_levels WHERE zhang_enabled = 1) AS zhang_level_count, " +
    "(SELECT COUNT(*) FROM zhang_cards WHERE zhang_enabled = 1) AS zhang_card_count"
  );
  const zhang_item = zhang_rows[0];
  return {
    zhang_user_count: Number(zhang_item.zhang_user_count || 0),
    zhang_play_count: Number(zhang_item.zhang_play_count || 0),
    zhang_win_count: Number(zhang_item.zhang_win_count || 0),
    zhang_level_count: Number(zhang_item.zhang_level_count || 0),
    zhang_card_count: Number(zhang_item.zhang_card_count || 0)
  };
}

async function zhang_get_activities(zhang_category) {
  const zhang_order = zhang_category === 'hot'
    ? "ORDER BY (p.zhang_result = 'win') DESC, p.zhang_duration_ms ASC, p.zhang_steps ASC, p.zhang_created_at DESC"
    : 'ORDER BY p.zhang_created_at DESC';
  const [zhang_rows] = await zhang_pool.query(
    'SELECT p.zhang_id, p.zhang_result, p.zhang_duration_ms, p.zhang_steps, p.zhang_created_at, ' +
    'u.zhang_nickname, u.zhang_avatar, u.zhang_highest_level, u.zhang_total_wins, ' +
    'l.zhang_name AS zhang_level_name, l.zhang_cover_image AS zhang_level_image ' +
    'FROM zhang_plays p ' +
    'JOIN zhang_users u ON u.zhang_id = p.zhang_user_id ' +
    'JOIN zhang_levels l ON l.zhang_id = p.zhang_level_id ' +
    zhang_order + ' LIMIT 20'
  );
  return zhang_rows;
}

async function zhang_get_official() {
  const [zhang_rows] = await zhang_pool.query(
    "SELECT zhang_id, zhang_title, zhang_content, zhang_publish_at, zhang_created_at " +
    "FROM zhang_announcements WHERE zhang_status = 'published' " +
    'ORDER BY COALESCE(zhang_publish_at, zhang_created_at) DESC, zhang_id DESC'
  );
  return zhang_rows;
}

async function zhang_get_intro() {
  const zhang_summary = await zhang_get_summary();
  const [zhang_levels] = await zhang_pool.query(
    'SELECT zhang_id, zhang_name, zhang_summary, zhang_difficulty, zhang_cover_image ' +
    'FROM zhang_levels WHERE zhang_enabled = 1 ORDER BY zhang_sort_order, zhang_id'
  );
  return { zhang_summary, zhang_levels };
}

async function zhang_get_community(zhang_category) {
  const zhang_summary = await zhang_get_summary();
  if (zhang_category === 'official') {
    return { zhang_category, zhang_summary, zhang_items: await zhang_get_official() };
  }
  if (zhang_category === 'intro') {
    const zhang_intro = await zhang_get_intro();
    return { zhang_category, zhang_summary, zhang_intro };
  }
  return { zhang_category, zhang_summary, zhang_items: await zhang_get_activities(zhang_category) };
}

module.exports = { zhang_get_community };
