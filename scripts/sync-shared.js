/* 把 shared/core.js 同步到各端（唯一源：shared/core.js） */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const src = path.join(root, 'shared', 'core.js');
const targets = [
  path.join(root, 'web', 'core.js'),
  path.join(root, 'wx', 'js', 'core.js')
];

const code = fs.readFileSync(src, 'utf8');
for (const t of targets) {
  fs.mkdirSync(path.dirname(t), { recursive: true });
  fs.writeFileSync(t, code);
  console.log('synced ->', path.relative(root, t));
}
console.log('ok: core.js 已同步到', targets.length, '个端');
