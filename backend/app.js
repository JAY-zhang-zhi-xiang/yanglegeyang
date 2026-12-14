/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

'use strict';

const zhang_path = require('node:path');
require('dotenv').config({ path: zhang_path.join(__dirname, '.env') });

const zhang_express = require('express');
const zhang_cors = require('cors');
const { zhang_check_database } = require('./config/zhang_db');
const zhang_routes = require('./routes/zhang_routes');
const { zhang_success, zhang_failure } = require('./services/zhang_response');

const zhang_app = zhang_express();
const zhang_port = Number(process.env.ZHANG_PORT || 419);
const zhang_frontend_dir = zhang_path.join(__dirname, '..', 'frontend');

zhang_app.use(zhang_cors({ origin: true, credentials: true }));
zhang_app.use(zhang_express.json({ limit: '2mb' }));
zhang_app.use(zhang_express.urlencoded({ extended: false }));

zhang_app.get('/api/health', async function zhang_health(zhang_req, zhang_res) {
  try {
    await zhang_check_database();
    return zhang_success(zhang_res, { zhang_database: 'connected' }, '服务正常');
  } catch (zhang_error) {
    console.error('数据库连接失败', zhang_error.message);
    return zhang_failure(zhang_res, 503, 50301, '服务已启动，但数据库尚未连接');
  }
});

zhang_app.use('/api', zhang_routes);
zhang_app.get(['/list.html', '/detail.html'], function zhang_removed_level_pages(zhang_req, zhang_res) {
  return zhang_res.redirect(302, '/game.html');
});
zhang_app.use(zhang_express.static(zhang_frontend_dir));

zhang_app.use('/api', function zhang_api_not_found(zhang_req, zhang_res) {
  return zhang_failure(zhang_res, 404, 40400, '接口不存在');
});

zhang_app.use(function zhang_error_handler(zhang_error, zhang_req, zhang_res, zhang_next) {
  console.error('服务器错误', zhang_error);
  if (zhang_res.headersSent) return zhang_next(zhang_error);
  return zhang_failure(zhang_res, 500, 50000, '服务器内部错误');
});

if (require.main === module) {
  zhang_app.listen(zhang_port, '0.0.0.0', function zhang_on_listen() {
    console.log('课程版服务已启动：http://localhost:' + zhang_port);
  });
}

module.exports = zhang_app;
