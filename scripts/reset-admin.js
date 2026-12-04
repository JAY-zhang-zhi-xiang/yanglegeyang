/* 重置管理员密码：node scripts/reset-admin.js [新密码] [账号]
 * 不传密码则重置为 admin123，不传账号则用 ADMIN_USER 或 admin
 */
'use strict';

const { get, run } = require('../server/db.js');
const U = require('../server/util.js');

const pass = process.argv[2] || 'admin123';
const user = process.argv[3] || U.env.ADMIN_USER || 'admin';

if (pass.length < 6) {
  console.error('新密码至少 6 位');
  process.exit(1);
}

const row = get('SELECT id, username FROM admins WHERE username = ?', user);
if (row) {
  run('UPDATE admins SET pass = ? WHERE id = ?', U.hashPassword(pass), row.id);
  console.log('已重置密码：' + row.username + ' / ' + pass);
} else {
  run('INSERT INTO admins(username, pass, created_at) VALUES(?,?,?)', user, U.hashPassword(pass), U.now());
  console.log('账号不存在，已创建：' + user + ' / ' + pass);
}

const list = require('../server/db.js').all('SELECT id, username FROM admins');
console.log('当前管理员：' + list.map(r => r.username).join(', '));
console.log('数据目录：' + require('node:path').resolve(U.env.DATA_DIR || './data'));
