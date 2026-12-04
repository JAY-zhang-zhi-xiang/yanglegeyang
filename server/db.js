/* SQLite 数据层（node:sqlite，零依赖）：建表 + 种子数据 + 查询助手 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const { env, hashPassword } = require('./util');

fs.mkdirSync(env.DATA_DIR, { recursive: true });
const DB_FILE = path.join(env.DATA_DIR, 'app.db');

const db = new DatabaseSync(DB_FILE);
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA synchronous = NORMAL');
db.exec('PRAGMA foreign_keys = ON');

/* ---------------- 建表 ---------------- */
db.exec(`
CREATE TABLE IF NOT EXISTS admins (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  username    TEXT NOT NULL UNIQUE,
  pass        TEXT NOT NULL,
  created_at  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS levels (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  types       INTEGER NOT NULL,
  per_type    INTEGER NOT NULL,
  layers      INTEGER NOT NULL,
  cols        INTEGER NOT NULL,
  rows        INTEGER NOT NULL,
  tension     REAL NOT NULL,
  seed        INTEGER NOT NULL,
  sort        INTEGER NOT NULL DEFAULT 0,
  enabled     INTEGER NOT NULL DEFAULT 1,
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS assets (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  file        TEXT NOT NULL,
  sort        INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS players (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  device      TEXT NOT NULL UNIQUE,
  nickname    TEXT NOT NULL DEFAULT '玩家',
  platform    TEXT NOT NULL DEFAULT 'web',
  created_at  INTEGER NOT NULL,
  last_seen   INTEGER NOT NULL,
  total_plays INTEGER NOT NULL DEFAULT 0,
  total_wins  INTEGER NOT NULL DEFAULT 0,
  best_level  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS plays (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id   INTEGER NOT NULL,
  level_id    INTEGER NOT NULL,
  result      TEXT NOT NULL,
  duration_ms INTEGER NOT NULL,
  moves       INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS config (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_plays_created ON plays(created_at);
CREATE INDEX IF NOT EXISTS idx_plays_level   ON plays(level_id, result, duration_ms);
CREATE INDEX IF NOT EXISTS idx_plays_player  ON plays(player_id);
CREATE INDEX IF NOT EXISTS idx_players_seen  ON players(last_seen);
`);

/* ---------------- 查询助手 ---------------- */
function all(sql, ...params) { return db.prepare(sql).all(...params); }
function get(sql, ...params) { return db.prepare(sql).get(...params); }
function run(sql, ...params) { return db.prepare(sql).run(...params); }
function tx(fn) {
  db.exec('BEGIN');
  try { const r = fn(); db.exec('COMMIT'); return r; }
  catch (e) { db.exec('ROLLBACK'); throw e; }
}

/* ---------------- 配置读写 ---------------- */
function getConfig(key, def) {
  const row = get('SELECT value FROM config WHERE key = ?', key);
  if (!row) return def;
  try { return JSON.parse(row.value); } catch (e) { return row.value; }
}
function setConfig(key, value) {
  const v = JSON.stringify(value);
  run(`INSERT INTO config(key, value, updated_at) VALUES(?,?,?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    key, v, Date.now());
  return value;
}

/* ---------------- 种子数据 ---------------- */
// 两关制：第 1 关熟悉玩法，第 2 关终局挑战，通关后领取东小龙奖励
// tension 越低越难（越低越爱开新坑，槽位压力越大）
const LEVEL_SEED_VERSION = '2-levels-harder-v4';
const CARD_ASSET_VERSION = 'user-farm-art-v1';

const DEFAULT_LEVELS = [
  // 3 种牌各 3 张：任意顺序最多暂存 6 张，第 7 格前一定会触发三消
  { name: '第 1 关 · 轻松入门', types: 3, per_type: 3, layers: 1, cols: 3, rows: 3, tension: 1.00 },
  // 五层叠牌、15 种图案、90 张牌；显著提高槽位压力，但仍保留稳定解法
  { name: '第 2 关 · 叠牌挑战', types: 15, per_type: 6, layers: 5, cols: 7, rows: 8, tension: 0.25 }
];

function seed() {
  const ts = Date.now();

  // 管理员
  if (!get('SELECT id FROM admins LIMIT 1')) {
    run('INSERT INTO admins(username, pass, created_at) VALUES(?,?,?)',
      env.ADMIN_USER, hashPassword(env.ADMIN_PASS), ts);
    console.log(`[db] 初始管理员: ${env.ADMIN_USER} / ${env.ADMIN_PASS}（请登录后立刻改密码）`);
  }

  // 关卡：按种子版本重建（升级到两关奖励制时自动生效，只跑一次）
  if (!get('SELECT id FROM levels LIMIT 1') || getConfig('level_seed_version', '') !== LEVEL_SEED_VERSION) {
    const old = get('SELECT COUNT(*) AS n FROM levels').n;
    run('DELETE FROM levels');
    DEFAULT_LEVELS.forEach((lv, i) => {
      run(`INSERT INTO levels(name, types, per_type, layers, cols, rows, tension, seed, sort, enabled, created_at, updated_at)
           VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`,
        lv.name, lv.types, lv.per_type, lv.layers, lv.cols, lv.rows, lv.tension,
        crypto.randomInt(1, 2000000000), i + 1, 1, ts, ts);
    });
    // 清掉指向已删除关卡的孤儿对局
    run('DELETE FROM plays WHERE level_id NOT IN (SELECT id FROM levels)');
    setConfig('level_seed_version', LEVEL_SEED_VERSION);
    console.log('[db] 关卡已按两关奖励制重建' + (old ? `（原有 ${old} 关已被替换）` : ''));
  }

  // 素材（牌面）：职业东小龙仅用于最终奖励，游戏牌面使用高辨识度文化符号
  if (!get('SELECT id FROM assets LIMIT 1') || getConfig('card_asset_version', '') !== CARD_ASSET_VERSION) {
    let cards = [];
    try {
      cards = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'shared', 'cards.json'), 'utf8'));
    } catch (e) { cards = []; }
    if (!cards.length) {
      for (let i = 1; i <= 26; i++) {
        cards.push({ file: 'img' + ('0' + i).slice(-2) + '.jpg', title: '牌面 ' + i });
      }
    }
    tx(() => {
      run('DELETE FROM assets');
      cards.forEach((c, i) => {
        run('INSERT INTO assets(name, file, sort, created_at) VALUES(?,?,?,?)',
          c.title || ('牌面 ' + (i + 1)), c.file, i + 1, ts);
      });
      setConfig('card_asset_version', CARD_ASSET_VERSION);
    });
    console.log('[db] 已更新', cards.length, '张东方文化符号牌面');
  }

  // 配置
  if (!get('SELECT key FROM config LIMIT 1')) {
    setConfig('announce', '欢迎来玩「东小龙消消乐」，凑齐三张相同牌即可消除。');
    setConfig('announce_enabled', true);
    setConfig('leaderboard_enabled', true);
    setConfig('signup_open', true);
    // shared=所有人同一盘面 / per_player=每人每天一套盘面 / per_play=每局随机
    setConfig('level_mode', 'per_player');
    console.log('[db] 已写入默认配置');
  }
  // 老库补上关卡模式
  if (getConfig('level_mode', null) === null) setConfig('level_mode', 'per_player');
  if (getConfig('announce', '') === '欢迎来玩「羊了个羊 · 职业牌」，同图案凑三张即可消除。') {
    setConfig('announce', '欢迎来玩「东小龙消消乐」，凑齐三张相同牌即可消除。');
  }
}

seed();

module.exports = { db, all, get, run, tx, getConfig, setConfig, DEFAULT_LEVELS, DB_FILE };
