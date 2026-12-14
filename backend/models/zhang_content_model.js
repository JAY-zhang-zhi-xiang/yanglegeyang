/* 张志翔 | 24002060419 | 2026-12-10 | GPT-6 */
'use strict';

const { zhang_pool } = require('../config/zhang_db');
const zhang_public_notice = "zhang_status = 'published' AND (zhang_publish_at IS NULL OR zhang_publish_at <= NOW())";

async function zhang_announcements(zhang_query) {
  const zhang_filter = zhang_query.zhang_keyword ? ' AND (zhang_title LIKE ? OR zhang_content LIKE ?)' : '';
  const zhang_values = zhang_query.zhang_keyword ? ['%' + zhang_query.zhang_keyword + '%', '%' + zhang_query.zhang_keyword + '%'] : [];
  const [zhang_counts] = await zhang_pool.execute('SELECT COUNT(*) AS zhang_total FROM zhang_announcements WHERE ' + zhang_public_notice + zhang_filter, zhang_values);
  const [zhang_list] = await zhang_pool.query(
    'SELECT zhang_id, zhang_title, zhang_content, COALESCE(zhang_publish_at, zhang_created_at) AS zhang_date FROM zhang_announcements WHERE ' + zhang_public_notice + zhang_filter +
    ' ORDER BY zhang_date DESC, zhang_id DESC LIMIT ? OFFSET ?',
    zhang_values.concat([zhang_query.zhang_size, (zhang_query.zhang_page - 1) * zhang_query.zhang_size])
  );
  return { zhang_list, zhang_total: Number(zhang_counts[0].zhang_total), zhang_page: zhang_query.zhang_page, zhang_size: zhang_query.zhang_size };
}

async function zhang_announcement(zhang_id) {
  const [zhang_rows] = await zhang_pool.execute(
    'SELECT zhang_id, zhang_title, zhang_content, COALESCE(zhang_publish_at, zhang_created_at) AS zhang_date FROM zhang_announcements WHERE zhang_id = ? AND ' + zhang_public_notice + ' LIMIT 1', [zhang_id]
  );
  return zhang_rows[0] || null;
}

async function zhang_cards(zhang_query) {
  const zhang_where = ['zhang_enabled = 1'];
  const zhang_values = [];
  if (zhang_query.zhang_keyword) {
    zhang_where.push('(zhang_name LIKE ? OR zhang_description LIKE ?)');
    zhang_values.push('%' + zhang_query.zhang_keyword + '%', '%' + zhang_query.zhang_keyword + '%');
  }
  if (zhang_query.zhang_category) {
    zhang_where.push('zhang_category = ?');
    zhang_values.push(zhang_query.zhang_category);
  }
  const [zhang_counts] = await zhang_pool.execute('SELECT COUNT(*) AS zhang_total FROM zhang_cards WHERE ' + zhang_where.join(' AND '), zhang_values);
  const [zhang_list] = await zhang_pool.query(
    'SELECT zhang_id, zhang_name, zhang_category, zhang_image, zhang_description FROM zhang_cards WHERE ' + zhang_where.join(' AND ') + ' ORDER BY zhang_id LIMIT ? OFFSET ?',
    zhang_values.concat([zhang_query.zhang_size, (zhang_query.zhang_page - 1) * zhang_query.zhang_size])
  );
  const [zhang_categories] = await zhang_pool.query('SELECT DISTINCT zhang_category FROM zhang_cards WHERE zhang_enabled = 1 ORDER BY zhang_category');
  return { zhang_list, zhang_total: Number(zhang_counts[0].zhang_total), zhang_page: zhang_query.zhang_page, zhang_size: zhang_query.zhang_size, zhang_categories: zhang_categories.map(zhang_row => zhang_row.zhang_category) };
}

module.exports = { zhang_announcements, zhang_announcement, zhang_cards };
