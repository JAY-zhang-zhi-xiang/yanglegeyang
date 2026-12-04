/* 管理端 API：登录、仪表盘、关卡 CRUD、素材、玩家、对局、配置 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const Core = require('../../shared/core.js');
const { all, get, run, getConfig, setConfig } = require('../db');
const U = require('../util');

const WEB_IMG = path.join(__dirname, '..', '..', 'web', 'img');
const WX_IMG = path.join(__dirname, '..', '..', 'wx', 'images');

/* ---------------- 鉴权 ---------------- */
function requireAdmin(ctx) {
  const h = String(ctx.header('authorization') || '');
  const token = h.startsWith('Bearer ') ? h.slice(7) : U.toStr(ctx.query.token, '', 4096);
  const payload = U.jwtVerify(token);
  if (!payload || payload.role !== 'admin') {
    ctx.fail(401, '未登录或登录已过期');
    return null;
  }
  return payload;
}

/* ---------------- 关卡参数校验 ---------------- */
function normalizeLevel(b, base) {
  base = base || {};
  const pick = (k, def) => (b && b[k] !== undefined ? b[k] : base[k] !== undefined ? base[k] : def);

  const types = U.toInt(pick('types', 10), base.types || 10, 2, 26);
  let perType = U.toInt(pick('per_type', 6), base.per_type || 6, 3, 30);
  perType = Math.max(3, Math.round(perType / 3) * 3);        // 必须是 3 的倍数
  const layers = U.toInt(pick('layers', 3), base.layers || 3, 1, 8);
  const cols = U.toInt(pick('cols', 7), base.cols || 7, 4, 12);
  const rows = U.toInt(pick('rows', 8), base.rows || 8, 4, 12);
  const tension = U.clampNum(pick('tension', 0.55), base.tension != null ? base.tension : 0.55, 0, 1);
  const sort = U.toInt(pick('sort', 0), base.sort || 0, 0, 1e6);
  const enabled = pick('enabled', 1) ? 1 : 0;
  const name = U.toStr(pick('name', '未命名关卡'), base.name || '未命名关卡', 40);

  return { name, types, per_type: perType, layers, cols, rows, tension, sort, enabled };
}

/* ---------------- 服务端试算：这套参数能不能生成可通关盘面 ---------------- */
function previewLevel(cfg, seed) {
  const t0 = Date.now();
  const total = cfg.types * cfg.per_type;
  const out = {
    total, layers: cfg.layers,
    minDurationMs: Math.floor(total * U.env.MIN_MS_PER_TILE),
    solvable: false, initialFree: 0, maxSlot: 0, genMs: 0, error: null
  };
  try {
    const lv = Core.makeLevel({
      types: cfg.types, per_type: cfg.per_type, layers: cfg.layers,
      cols: cfg.cols, rows: cfg.rows, seed: seed, tension: cfg.tension
    });
    if (!lv) { out.error = '棋盘容量不足（层数 × 网格放不下这么多牌）'; out.genMs = Date.now() - t0; return out; }

    // 沿解法序列走一遍，统计初始可点数与槽位峰值
    const tiles = lv.tiles, blockers = lv.blockers;
    const removed = tiles.map(() => false);
    out.initialFree = tiles.filter(t => Core.isFree(t, tiles, blockers)).length;
    const slot = {}; let used = 0, ok = true;
    for (const id of lv.seq) {
      const t = tiles[id];
      for (const bx of blockers[id]) if (!removed[bx]) { ok = false; break; }
      if (!ok) break;
      removed[id] = true;
      slot[t.type] = (slot[t.type] || 0) + 1; used++;
      if (slot[t.type] === 3) { slot[t.type] = 0; used -= 3; }
      if (used > out.maxSlot) out.maxSlot = used;
      if (used > 7) { ok = false; break; }
    }
    out.solvable = ok && removed.every(Boolean);
    out.genMs = Date.now() - t0;
    if (!out.solvable) out.error = '解法序列校验未通过';
  } catch (e) {
    out.error = e.message;
    out.genMs = Date.now() - t0;
  }
  return out;
}

module.exports = function registerAdmin(app) {

  /* ---------------- 登录 ---------------- */
  app.post('/api/admin/login', (ctx) => {
    if (!U.rateLimit('login:' + ctx.ip, 12, 60000)) return ctx.fail(429, '尝试过于频繁，请稍后再试');
    const username = U.toStr(ctx.body && ctx.body.username, '', 32);
    const password = U.toStr(ctx.body && ctx.body.password, '', 64);
    const row = get('SELECT * FROM admins WHERE username = ?', username);
    if (!row || !U.verifyPassword(password, row.pass)) {
      return ctx.fail(401, '账号或密码错误');
    }
    ctx.ok({
      token: U.jwtSign({ role: 'admin', uid: row.id, username: row.username }, 86400 * 7),
      username: row.username
    });
  });

  app.get('/api/admin/me', (ctx) => {
    const me = requireAdmin(ctx);
    if (!me) return;
    ctx.ok({ username: me.username, uid: me.uid });
  });

  app.post('/api/admin/password', (ctx) => {
    const me = requireAdmin(ctx);
    if (!me) return;
    const oldPass = U.toStr(ctx.body && ctx.body.oldPassword, '', 64);
    const newPass = U.toStr(ctx.body && ctx.body.newPassword, '', 64);
    if (newPass.length < 6) return ctx.fail(400, '新密码至少 6 位');
    const row = get('SELECT * FROM admins WHERE id = ?', me.uid);
    if (!row || !U.verifyPassword(oldPass, row.pass)) return ctx.fail(400, '原密码错误');
    run('UPDATE admins SET pass = ? WHERE id = ?', U.hashPassword(newPass), row.id);
    ctx.ok({ ok: true });
  });

  /* ---------------- 仪表盘 ---------------- */
  app.get('/api/admin/stats', (ctx) => {
    if (!requireAdmin(ctx)) return;
    const now = U.now();
    const dayStart = new Date(); dayStart.setHours(0, 0, 0, 0);
    const t0 = dayStart.getTime();
    const weekAgo = now - 7 * 86400000;

    const totalPlayers = get('SELECT COUNT(*) AS n FROM players').n;
    const todayActive = get('SELECT COUNT(*) AS n FROM players WHERE last_seen >= ?', t0).n;
    const newToday = get('SELECT COUNT(*) AS n FROM players WHERE created_at >= ?', t0).n;
    const totalPlays = get('SELECT COUNT(*) AS n FROM plays').n;
    const todayPlays = get('SELECT COUNT(*) AS n FROM plays WHERE created_at >= ?', t0).n;
    const wins = get("SELECT COUNT(*) AS n FROM plays WHERE result = 'win'").n;
    const todayWins = get("SELECT COUNT(*) AS n FROM plays WHERE result = 'win' AND created_at >= ?", t0).n;

    const perLevel = all(
      `SELECT l.id, l.name, l.sort, l.enabled,
              COUNT(pl.id) AS plays,
              SUM(CASE WHEN pl.result = 'win' THEN 1 ELSE 0 END) AS wins,
              AVG(CASE WHEN pl.result = 'win' THEN pl.duration_ms END) AS avgDuration
         FROM levels l LEFT JOIN plays pl ON pl.level_id = l.id
        GROUP BY l.id ORDER BY l.sort ASC, l.id ASC`
    ).map(r => ({
      id: r.id, name: r.name, sort: r.sort, enabled: !!r.enabled,
      plays: r.plays || 0, wins: r.wins || 0,
      winRate: r.plays ? +(r.wins / r.plays * 100).toFixed(1) : 0,
      avgDurationMs: r.avgDuration ? Math.round(r.avgDuration) : 0
    }));

    const daily = all(
      `SELECT date(created_at / 1000, 'unixepoch', 'localtime') AS d,
              COUNT(*) AS plays,
              SUM(CASE WHEN result = 'win' THEN 1 ELSE 0 END) AS wins
         FROM plays WHERE created_at >= ?
        GROUP BY d ORDER BY d ASC`,
      weekAgo
    );

    const activeDaily = all(
      `SELECT date(last_seen / 1000, 'unixepoch', 'localtime') AS d, COUNT(*) AS n
         FROM players WHERE last_seen >= ? GROUP BY d ORDER BY d ASC`,
      weekAgo
    );

    ctx.ok({
      players: { total: totalPlayers, todayActive, newToday },
      plays: {
        total: totalPlays, today: todayPlays, wins,
        todayWins,
        winRate: totalPlays ? +(wins / totalPlays * 100).toFixed(1) : 0
      },
      levels: perLevel,
      daily: daily,
      activeDaily: activeDaily,
      serverTime: now
    });
  });

  /* ---------------- 关卡 ---------------- */
  app.get('/api/admin/levels', (ctx) => {
    if (!requireAdmin(ctx)) return;
    const rows = all('SELECT * FROM levels ORDER BY sort ASC, id ASC');
    ctx.ok({ list: rows.map(r => Object.assign({}, r, { enabled: !!r.enabled })) });
  });

  app.post('/api/admin/levels', (ctx) => {
    if (!requireAdmin(ctx)) return;
    const cfg = normalizeLevel(ctx.body, null);
    const seed = U.toInt(ctx.body && ctx.body.seed, 0, 0, 2147483647) || crypto.randomInt(1, 2000000000);

    const pv = previewLevel(cfg, seed);
    if (!pv.solvable && !(ctx.body && ctx.body.force)) {
      return ctx.fail(400, '这套参数生成不出可通关盘面：' + (pv.error || '未知原因'), { preview: pv });
    }

    const ts = U.now();
    const info = run(
      `INSERT INTO levels(name, types, per_type, layers, cols, rows, tension, seed, sort, enabled, created_at, updated_at)
       VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`,
      cfg.name, cfg.types, cfg.per_type, cfg.layers, cfg.cols, cfg.rows,
      cfg.tension, seed, cfg.sort, cfg.enabled, ts, ts
    );
    ctx.ok({ id: Number(info.lastInsertRowid), preview: pv });
  });

  app.put('/api/admin/levels/:id', (ctx) => {
    if (!requireAdmin(ctx)) return;
    const id = U.toInt(ctx.params.id, 0, 1, 1e9);
    const row = get('SELECT * FROM levels WHERE id = ?', id);
    if (!row) return ctx.fail(404, '关卡不存在');

    const cfg = normalizeLevel(ctx.body, row);
    const seed = (ctx.body && ctx.body.seed !== undefined)
      ? U.toInt(ctx.body.seed, row.seed, 0, 2147483647)
      : row.seed;

    const changed = ['types', 'per_type', 'layers', 'cols', 'rows', 'tension']
      .some(k => Number(cfg[k]) !== Number(row[k])) || seed !== row.seed;

    let pv = null;
    if (changed) {
      pv = previewLevel(cfg, seed);
      if (!pv.solvable && !(ctx.body && ctx.body.force)) {
        return ctx.fail(400, '这套参数生成不出可通关盘面：' + (pv.error || '未知原因'), { preview: pv });
      }
    }

    run(
      `UPDATE levels SET name=?, types=?, per_type=?, layers=?, cols=?, rows=?, tension=?, seed=?, sort=?, enabled=?, updated_at=?
       WHERE id=?`,
      cfg.name, cfg.types, cfg.per_type, cfg.layers, cfg.cols, cfg.rows,
      cfg.tension, seed, cfg.sort, cfg.enabled, U.now(), id
    );
    ctx.ok({ preview: pv });
  });

  app.del('/api/admin/levels/:id', (ctx) => {
    if (!requireAdmin(ctx)) return;
    const id = U.toInt(ctx.params.id, 0, 1, 1e9);
    const row = get('SELECT * FROM levels WHERE id = ?', id);
    if (!row) return ctx.fail(404, '关卡不存在');
    run('DELETE FROM levels WHERE id = ?', id);
    ctx.ok({ ok: true });
  });

  app.post('/api/admin/levels/:id/seed', (ctx) => {
    if (!requireAdmin(ctx)) return;
    const id = U.toInt(ctx.params.id, 0, 1, 1e9);
    const row = get('SELECT * FROM levels WHERE id = ?', id);
    if (!row) return ctx.fail(404, '关卡不存在');
    const seed = crypto.randomInt(1, 2000000000);
    run('UPDATE levels SET seed = ?, updated_at = ? WHERE id = ?', seed, U.now(), id);
    ctx.ok({ seed: seed });
  });

  /* 调参试算（不落库） */
  app.post('/api/admin/levels/preview', (ctx) => {
    if (!requireAdmin(ctx)) return;
    const cfg = normalizeLevel(ctx.body, null);
    const seed = U.toInt(ctx.body && ctx.body.seed, 0, 0, 2147483647) || crypto.randomInt(1, 2000000000);
    ctx.ok(previewLevel(cfg, seed));
  });

  /* ---------------- 素材 ---------------- */
  app.get('/api/admin/assets', (ctx) => {
    if (!requireAdmin(ctx)) return;
    ctx.ok({ list: all('SELECT * FROM assets ORDER BY sort ASC, id ASC') });
  });

  app.post('/api/admin/assets', (ctx) => {
    if (!requireAdmin(ctx)) return;
    const b = ctx.body || {};
    const name = U.toStr(b.name, '未命名牌面', 30);
    const dataUrl = U.toStr(b.dataUrl, '', 12 * 1024 * 1024);
    if (!dataUrl || !dataUrl.startsWith('data:image/')) return ctx.fail(400, '请上传图片（jpg/png）');

    const m = /^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/i.exec(dataUrl);
    if (!m) return ctx.fail(400, '图片格式不支持');
    const ext = m[1].toLowerCase() === 'png' ? '.png' : (m[1].toLowerCase() === 'webp' ? '.webp' : '.jpg');
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length > 4 * 1024 * 1024) return ctx.fail(400, '单张图片不能超过 4MB');

    const file = 'up_' + Date.now().toString(36) + crypto.randomBytes(3).toString('hex') + ext;
    fs.mkdirSync(WEB_IMG, { recursive: true });
    fs.writeFileSync(path.join(WEB_IMG, file), buf);
    try { fs.mkdirSync(WX_IMG, { recursive: true }); fs.writeFileSync(path.join(WX_IMG, file), buf); } catch (e) { /* 目录不存在则跳过 */ }

    const info = run('INSERT INTO assets(name, file, sort, created_at) VALUES(?,?,?,?)',
      name, file, U.toInt(b.sort, 999, 0, 1e6), U.now());
    ctx.ok({ id: Number(info.lastInsertRowid), file: file });
  });

  app.put('/api/admin/assets/:id', (ctx) => {
    if (!requireAdmin(ctx)) return;
    const id = U.toInt(ctx.params.id, 0, 1, 1e9);
    const row = get('SELECT * FROM assets WHERE id = ?', id);
    if (!row) return ctx.fail(404, '素材不存在');
    const name = U.toStr(ctx.body && ctx.body.name, row.name, 30);
    const sort = U.toInt(ctx.body && ctx.body.sort, row.sort, 0, 1e6);
    run('UPDATE assets SET name = ?, sort = ? WHERE id = ?', name, sort, id);
    ctx.ok({ ok: true });
  });

  app.del('/api/admin/assets/:id', (ctx) => {
    if (!requireAdmin(ctx)) return;
    const id = U.toInt(ctx.params.id, 0, 1, 1e9);
    const row = get('SELECT * FROM assets WHERE id = ?', id);
    if (!row) return ctx.fail(404, '素材不存在');
    run('DELETE FROM assets WHERE id = ?', id);
    // 内置 26 张不删文件，避免把游戏搞坏
    if (row.file.startsWith('up_')) {
      try { fs.unlinkSync(path.join(WEB_IMG, row.file)); } catch (e) {}
      try { fs.unlinkSync(path.join(WX_IMG, row.file)); } catch (e) {}
    }
    ctx.ok({ ok: true });
  });

  /* ---------------- 玩家 / 对局 ---------------- */
  app.get('/api/admin/players', (ctx) => {
    if (!requireAdmin(ctx)) return;
    const page = U.toInt(ctx.query.page, 1, 1, 1e6);
    const size = U.toInt(ctx.query.size, 20, 1, 200);
    const q = U.toStr(ctx.query.q, '', 32);

    const where = q ? 'WHERE nickname LIKE ? OR device LIKE ?' : '';
    const params = q ? ['%' + q + '%', '%' + q + '%'] : [];
    const total = get('SELECT COUNT(*) AS n FROM players ' + where, ...params).n;
    const list = all(
      'SELECT * FROM players ' + where + ' ORDER BY last_seen DESC LIMIT ? OFFSET ?',
      ...params, size, (page - 1) * size
    );
    ctx.ok({ total, page, size, list });
  });

  app.get('/api/admin/plays', (ctx) => {
    if (!requireAdmin(ctx)) return;
    const page = U.toInt(ctx.query.page, 1, 1, 1e6);
    const size = U.toInt(ctx.query.size, 20, 1, 200);
    const levelId = U.toInt(ctx.query.levelId, 0, 0, 1e9);
    const result = ctx.query.result === 'win' || ctx.query.result === 'lose' ? ctx.query.result : '';

    const cond = [];
    const params = [];
    if (levelId) { cond.push('pl.level_id = ?'); params.push(levelId); }
    if (result) { cond.push('pl.result = ?'); params.push(result); }
    const where = cond.length ? 'WHERE ' + cond.join(' AND ') : '';

    const total = get('SELECT COUNT(*) AS n FROM plays pl ' + where, ...params).n;
    const list = all(
      `SELECT pl.*, p.nickname, l.name AS level_name
         FROM plays pl
         LEFT JOIN players p ON p.id = pl.player_id
         LEFT JOIN levels l ON l.id = pl.level_id
         ${where}
        ORDER BY pl.id DESC LIMIT ? OFFSET ?`,
      ...params, size, (page - 1) * size
    );
    ctx.ok({ total, page, size, list });
  });

  app.get('/api/admin/leaderboard', (ctx) => {
    if (!requireAdmin(ctx)) return;
    const levelId = U.toInt(ctx.query.levelId, 0, 0, 1e9);
    if (!levelId) return ctx.fail(400, '缺少 levelId');
    const list = all(
      `SELECT p.nickname, p.device, MIN(pl.duration_ms) AS durationMs, COUNT(*) AS wins, MAX(pl.created_at) AS at
         FROM plays pl JOIN players p ON p.id = pl.player_id
        WHERE pl.level_id = ? AND pl.result = 'win'
        GROUP BY pl.player_id ORDER BY durationMs ASC LIMIT 50`,
      levelId
    );
    ctx.ok({ list });
  });

  /* ---------------- 配置 ---------------- */
  const LEVEL_MODES = ['shared', 'per_player', 'per_play'];

  app.get('/api/admin/config', (ctx) => {
    if (!requireAdmin(ctx)) return;
    ctx.ok({
      announce: getConfig('announce', ''),
      announce_enabled: !!getConfig('announce_enabled', true),
      leaderboard_enabled: !!getConfig('leaderboard_enabled', true),
      signup_open: !!getConfig('signup_open', true),
      level_mode: getConfig('level_mode', 'per_player')
    });
  });

  app.put('/api/admin/config', (ctx) => {
    if (!requireAdmin(ctx)) return;
    const b = ctx.body || {};
    if (b.announce !== undefined) setConfig('announce', U.toStr(b.announce, '', 300));
    if (b.announce_enabled !== undefined) setConfig('announce_enabled', !!b.announce_enabled);
    if (b.leaderboard_enabled !== undefined) setConfig('leaderboard_enabled', !!b.leaderboard_enabled);
    if (b.signup_open !== undefined) setConfig('signup_open', !!b.signup_open);
    if (b.level_mode !== undefined) {
      if (!LEVEL_MODES.includes(b.level_mode)) return ctx.fail(400, '关卡模式不合法');
      setConfig('level_mode', b.level_mode);
    }
    ctx.ok({ ok: true });
  });
};
