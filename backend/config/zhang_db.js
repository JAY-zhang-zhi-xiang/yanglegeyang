/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

'use strict';

const zhang_mysql = require('mysql2/promise');

const zhang_database_host = process.env.DB_HOST || '127.0.0.1';
const zhang_is_local_database = ['127.0.0.1', 'localhost', '::1'].includes(zhang_database_host);

const zhang_pool = zhang_mysql.createPool({
  host: zhang_database_host,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'zhang_dongloong_game',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
  allowPublicKeyRetrieval: zhang_is_local_database
});

async function zhang_check_database() {
  const zhang_connection = await zhang_pool.getConnection();
  try {
    await zhang_connection.query('SELECT 1 AS zhang_ok');
  } finally {
    zhang_connection.release();
  }
}

module.exports = { zhang_pool, zhang_check_database };
