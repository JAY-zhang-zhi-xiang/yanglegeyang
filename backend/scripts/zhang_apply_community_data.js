/*
 * 姓名：张志翔 | 学号：24002060419
 * 日期：2026-12-07 | 开发模型：GPT-5 Codex
 */

'use strict';

const zhang_fs = require('node:fs');
const zhang_path = require('node:path');
const zhang_mysql = require('mysql2/promise');

require('dotenv').config({
  path: zhang_path.join(__dirname, '..', '.env')
});

async function zhang_apply_community_data() {
  const zhang_host = process.env.DB_HOST || '127.0.0.1';
  const zhang_connection = await zhang_mysql.createConnection({
    host: zhang_host,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || 'zhang_dongloong_game',
    allowPublicKeyRetrieval: ['127.0.0.1', 'localhost', '::1'].includes(zhang_host),
    multipleStatements: true
  });

  try {
    const zhang_sql_path = zhang_path.join(
      __dirname,
      '..',
      'migrations',
      '20261207_zhang_expand_community.sql'
    );
    await zhang_connection.query(zhang_fs.readFileSync(zhang_sql_path, 'utf8'));
    const [zhang_counts] = await zhang_connection.query(
      "SELECT " +
      "(SELECT COUNT(*) FROM zhang_plays) AS zhang_play_count, " +
      "(SELECT COUNT(*) FROM zhang_announcements WHERE zhang_status = 'published') AS zhang_announcement_count"
    );
    console.log('社区数据迁移完成', zhang_counts[0]);
  } finally {
    await zhang_connection.end();
  }
}

zhang_apply_community_data().catch((zhang_error) => {
  console.error('社区数据迁移失败', zhang_error);
  process.exitCode = 1;
});
