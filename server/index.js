/* 服务入口：静态托管 web/ + admin/，挂载游戏 API 与管理 API */
'use strict';

const path = require('node:path');
const { createApp } = require('./http');
const { env } = require('./util');

require('./db');                       // 建表 + 种子

const app = createApp({
  cors: true,
  corsOrigin: env.CORS_ORIGIN,
  trustProxy: env.TRUST_PROXY,
  maxBody: 12 * 1024 * 1024
});

/* ---------------- 健康检查 ---------------- */
app.get('/api/healthz', (ctx) => {
  ctx.ok({ ok: true, service: 'sheep-cards', uptime: Math.round(process.uptime()), time: Date.now() });
});

/* ---------------- 业务 API ---------------- */
require('./api/game')(app);
require('./api/admin')(app);

/* ---------------- 静态资源 ---------------- */
const ROOT = path.join(__dirname, '..');
app.static('/admin', path.join(ROOT, 'admin'));
app.static('/', path.join(ROOT, 'web'));

app.onError((e, ctx) => {
  console.error('[error]', e && e.message);
  if (!ctx._sent) ctx.fail(500, '服务器内部错误');
});

app.listen(env.PORT, env.HOST, () => {
  console.log('');
  console.log('  🐑  羊了个羊 · 职业牌  服务已启动');
  console.log('  ─────────────────────────────────────────');
  console.log('  游戏（网页端）  http://localhost:' + env.PORT + '/');
  console.log('  管理后台        http://localhost:' + env.PORT + '/admin/');
  console.log('  健康检查        http://localhost:' + env.PORT + '/api/healthz');
  console.log('  数据目录        ' + env.DATA_DIR);
  console.log('  监听            ' + env.HOST + ':' + env.PORT);
  console.log('  ─────────────────────────────────────────');
  console.log('  管理员账号见首次启动日志，或环境变量 ADMIN_USER / ADMIN_PASS');
  console.log('');
});

process.on('SIGINT', () => { console.log('\nbye'); process.exit(0); });
process.on('SIGTERM', () => { process.exit(0); });
