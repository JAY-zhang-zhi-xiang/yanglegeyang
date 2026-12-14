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

async function zhang_get_activities(zhang_category, zhang_user_id) {
  const zhang_order = zhang_category === 'hot'
    ? "ORDER BY (p.zhang_result = 'win') DESC, p.zhang_duration_ms ASC, p.zhang_steps ASC, p.zhang_created_at DESC"
    : 'ORDER BY p.zhang_created_at DESC';
  const [zhang_rows] = await zhang_pool.query(
    'SELECT p.zhang_id, p.zhang_result, p.zhang_duration_ms, p.zhang_steps, p.zhang_created_at, ' +
    'u.zhang_nickname, u.zhang_avatar, u.zhang_highest_level, u.zhang_total_wins, ' +
    'l.zhang_name AS zhang_level_name, l.zhang_cover_image AS zhang_level_image, ' +
    '(SELECT COUNT(*) FROM zhang_community_likes cl WHERE cl.zhang_play_id = p.zhang_id) AS zhang_like_count, ' +
    '(SELECT COUNT(*) FROM zhang_community_comments cc WHERE cc.zhang_play_id = p.zhang_id) AS zhang_comment_count, ' +
    '(SELECT COUNT(*) FROM zhang_community_likes cl WHERE cl.zhang_play_id = p.zhang_id AND cl.zhang_user_id = ?) AS zhang_is_liked ' +
    'FROM zhang_plays p ' +
    'JOIN zhang_users u ON u.zhang_id = p.zhang_user_id ' +
    'JOIN zhang_levels l ON l.zhang_id = p.zhang_level_id ' +
    zhang_order + ' LIMIT 20',
    [zhang_user_id || 0]
  );
  zhang_rows.forEach(function (zhang_row) {
    zhang_row.zhang_like_count = Number(zhang_row.zhang_like_count || 0);
    zhang_row.zhang_comment_count = Number(zhang_row.zhang_comment_count || 0);
    zhang_row.zhang_is_liked = Boolean(Number(zhang_row.zhang_is_liked || 0));
  });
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

async function zhang_get_community(zhang_category, zhang_user_id) {
  const zhang_summary = await zhang_get_summary();
  if (zhang_category === 'official') {
    return { zhang_category, zhang_summary, zhang_items: await zhang_get_official() };
  }
  if (zhang_category === 'intro') {
    const zhang_intro = await zhang_get_intro();
    return { zhang_category, zhang_summary, zhang_intro };
  }
  return { zhang_category, zhang_summary, zhang_items: await zhang_get_activities(zhang_category, zhang_user_id) };
}

async function zhang_get_play_comments(zhang_play_id, zhang_page, zhang_size) {
  const [[zhang_play]] = await zhang_pool.query('SELECT zhang_id FROM zhang_plays WHERE zhang_id = ?', [zhang_play_id]);
  if (!zhang_play) return null;
  const zhang_offset = (zhang_page - 1) * zhang_size;
  const [[zhang_count]] = await zhang_pool.query(
    'SELECT COUNT(*) AS zhang_total FROM zhang_community_comments WHERE zhang_play_id = ?',
    [zhang_play_id]
  );
  const [zhang_rows] = await zhang_pool.query(
    'SELECT c.zhang_id, c.zhang_content, c.zhang_created_at, u.zhang_id AS zhang_user_id, ' +
    'u.zhang_nickname, u.zhang_avatar FROM zhang_community_comments c ' +
    'JOIN zhang_users u ON u.zhang_id = c.zhang_user_id ' +
    'WHERE c.zhang_play_id = ? ORDER BY c.zhang_created_at DESC, c.zhang_id DESC LIMIT ? OFFSET ?',
    [zhang_play_id, zhang_size, zhang_offset]
  );
  return { zhang_list: zhang_rows, zhang_total: Number(zhang_count.zhang_total), zhang_page, zhang_size };
}

async function zhang_toggle_like(zhang_play_id, zhang_user_id) {
  const [[zhang_play]] = await zhang_pool.query('SELECT zhang_id FROM zhang_plays WHERE zhang_id = ?', [zhang_play_id]);
  if (!zhang_play) return null;
  const [zhang_insert] = await zhang_pool.query(
    'INSERT IGNORE INTO zhang_community_likes (zhang_play_id, zhang_user_id, zhang_created_at) VALUES (?, ?, NOW())',
    [zhang_play_id, zhang_user_id]
  );
  let zhang_liked = zhang_insert.affectedRows === 1;
  if (!zhang_liked) {
    await zhang_pool.query('DELETE FROM zhang_community_likes WHERE zhang_play_id = ? AND zhang_user_id = ?', [zhang_play_id, zhang_user_id]);
  }
  const [[zhang_count]] = await zhang_pool.query(
    'SELECT COUNT(*) AS zhang_like_count FROM zhang_community_likes WHERE zhang_play_id = ?',
    [zhang_play_id]
  );
  return { zhang_is_liked: zhang_liked, zhang_like_count: Number(zhang_count.zhang_like_count) };
}

async function zhang_create_comment(zhang_play_id, zhang_user_id, zhang_content) {
  const [[zhang_play]] = await zhang_pool.query('SELECT zhang_id FROM zhang_plays WHERE zhang_id = ?', [zhang_play_id]);
  if (!zhang_play) return null;
  const [zhang_result] = await zhang_pool.query(
    'INSERT INTO zhang_community_comments (zhang_play_id, zhang_user_id, zhang_content, zhang_created_at) VALUES (?, ?, ?, NOW())',
    [zhang_play_id, zhang_user_id, zhang_content]
  );
  return zhang_result.insertId;
}

module.exports = { zhang_get_community, zhang_get_play_comments, zhang_toggle_like, zhang_create_comment };
