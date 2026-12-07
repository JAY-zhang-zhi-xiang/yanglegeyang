/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

'use strict';

const zhang_fs = require('node:fs');
const zhang_path = require('node:path');

const zhang_backend_dir = zhang_path.join(__dirname, '..');
const zhang_markdown_path = zhang_path.join(zhang_backend_dir, 'zhang_database.md');
const zhang_sql_path = zhang_path.join(zhang_backend_dir, 'zhang_database.sql');
const zhang_markdown = zhang_fs.readFileSync(zhang_markdown_path, 'utf8');
const zhang_match = zhang_markdown.match(/```sql\s*([\s\S]*?)```/);

if (!zhang_match) {
  throw new Error('zhang_database.md 中没有找到 SQL 代码块');
}

const zhang_header = '-- 姓名：张志翔 | 学号：24002060419\n' +
  '-- 时间：2026-12-07 | 大模型：GPT-5 Codex\n\n';
zhang_fs.writeFileSync(zhang_sql_path, zhang_header + zhang_match[1].trim() + '\n', 'utf8');
console.log('已生成 ' + zhang_sql_path);
