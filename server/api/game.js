/* 玩家端 API：bootstrap / finish / leaderboard / profile */
'use strict';

const Core = require('../../shared/core.js');
const { all, get, run, getConfig, tx } = require('../db');
const U = require('../util');

const DEVICE_RE = /^[A-Za-z0-9_-]{6,64}$/;

function deviceOf(ctx) {
  const d = U.toStr(ctx.body && ctx.body.device, null, 64) || U.toStr(ctx.query.device, null, 64);
  return d && DEVICE_RE.test(d) ? d : null;
}

function defaultNick(device) {
  return '玩家' + String(device).slice(-4).toUpperCase();
}

function upsertPlayer(device, platform, nickname) {
  const ts = U.now();
  let p = get('SELECT * FROM players WHERE device = ?', device);
  if (!p) {
    run('INSERT INTO players(device, nickname, platform, created_at, last_seen) VALUES(?,?,?,?,?)',
      device, nickname || defaultNick(device), platform || 'web', ts, ts);
    p = get('SELECT * FROM players WHERE device = ?', device);
  } else {
    run('UPDATE players SET last_seen = ?, platform = ?, nickname = ? WHERE id = ?',
      ts, platform || p.platform, nickname || p.nickname, p.id);
    p.nickname = nickname || p.nickname;
    p.last_seen = ts;
  }
  return p;
}

/* 下发给客户端的关卡：seed 按 level_mode 派生，签名绑定 seed */
function publicLevel(row, device) {
  const mode = getConfig('level_mode', 'per_player');
  const seed = U.deriveLevelSeed(device, row, mode);
  const signed = Object.assign({}, row, { seed: seed });
  return {
    id: row.id,
    name: row.name,
    types: row.types,
    per_type: row.per_type,
    layers: row.layers,
    cols: row.cols,
    rows: row.rows,
    tension: row.tension,
    seed: seed,
    sig: U.signLevel(signed)
  };
}

module.exports = function registerGame(app) {

  /* ---------- 启动数据：关卡 + 配置 + 素材 + 玩家 ---------- */
  app.get('/api/game/bootstrap', (ctx) => {
    if (!U.rateLimit('bs:' + ctx.ip, 240, 60000)) return ctx.fail(429, '请求过于频繁');
    const device = deviceOf(ctx);
    if (!device) return ctx.fail(400, 'device 不合法');

    const player = upsertPlayer(device, U.toStr(ctx.query.platform, 'web', 16), U.toStr(ctx.query.nickname, null, 24));

    const levels = all('SELECT * FROM levels WHERE enabled = 1 ORDER BY sort ASC, id ASC');
    const assets = all('SELECT id, name, file FROM assets ORDER BY sort ASC, id ASC');

    ctx.ok({
      player: {
        id: player.id,
        nickname: player.nickname,
        best_level: player.best_level,
        total_wins: player.total_wins,
        total_plays: player.total_plays
      },
      config: {
        announce: getConfig('announce', ''),
        announce_enabled: !!getConfig('announce_enabled', true),
        leaderboard_enabled: !!getConfig('leaderboard_enabled', true),
        signup_open: !!getConfig('signup_open', true)
      },
      levels: levels.map(r => publicLevel(r, device)),
      assets: assets.map(a => ({ id: a.id, name: a.name, file: a.file }))
    });
  });

  /* ---------- 开始一关：校验关卡 + 回签名 ---------- */
  app.post('/api/game/start', (ctx) => {
    if (!U.rateLimit('st:' + ctx.ip, 120, 60000)) return ctx.fail(429, '请求过于频繁');
    const device = deviceOf(ctx);
    if (!device) return ctx.fail(400, 'device 不合法');
    const levelId = U.toInt(ctx.body && ctx.body.levelId, 0, 1, 1e9);
    const row = get('SELECT * FROM levels WHERE id = ? AND enabled = 1', levelId);
    if (!row) return ctx.fail(404, '关卡不存在或未开放');

    upsertPlayer(device, U.toStr(ctx.body && ctx.body.platform, 'web', 16), null);

    const pub = publicLevel(row, device);

    // 服务端也验证一次：这套参数能不能真的生成出可通关的盘面
    let preview = null;
    try {
      const lv = Core.makeLevel({
        types: row.types, per_type: row.per_type, layers: row.layers,
        cols: row.cols, rows: row.rows, seed: pub.seed, tension: row.tension
      });
      if (lv) {
        const total = row.types * row.per_type;
        const minMs = Math.floor(total * U.env.MIN_MS_PER_TILE);
        preview = { total: total, minDurationMs: minMs, solvable: true };
      }
    } catch (e) { preview = { solvable: false, error: e.message }; }

    ctx.ok({ level: pub, preview: preview });
  });

  /* ---------- 上报一局结果 ---------- */
  app.post('/api/game/finish', (ctx) => {
    if (!U.rateLimit('fi:' + ctx.ip, 180, 60000)) return ctx.fail(429, '请求过于频繁');
    const device = deviceOf(ctx);
    if (!device) return ctx.fail(400, 'device 不合法');

    const b = ctx.body || {};
    const levelId = U.toInt(b.levelId, 0, 1, 1e9);
    const result = b.result === 'win' ? 'win' : 'lose';
    const durationMs = U.toInt(b.durationMs, 0, 0, 86400000);
    const moves = U.toInt(b.moves, 0, 0, 100000);

    const row = get('SELECT * FROM levels WHERE id = ?', levelId);
    if (!row) return ctx.fail(404, '关卡不存在');

    // 客户端回传自己那局的 seed，签名必须匹配（签名由服务端签发，改 seed 就验不过）
    const claimedSeed = U.toInt(b.seed, -1, -1, 4294967295);
    if (claimedSeed < 0) return ctx.fail(400, '缺少关卡种子');
    if (!U.verifyLevelSig(Object.assign({}, row, { seed: claimedSeed }), b.sig)) {
      return ctx.fail(403, '关卡签名无效');
    }

    // per_player 模式下再核一次种子来源，防止拿别人的签名或隔天重放
    if (getConfig('level_mode', 'per_player') === 'per_player') {
      const mine = [0, -1].some(off => claimedSeed === U.deriveLevelSeed(device, row, 'per_player', off));
      if (!mine) return ctx.fail(403, '关卡种子与本次对局不匹配');
    }

    const total = row.types * row.per_type;
    const minMs = Math.floor(total * U.env.MIN_MS_PER_TILE);
    if (result === 'win' && durationMs < minMs) {
      return ctx.fail(400, '成绩异常（用时过短）', { minDurationMs: minMs });
    }

    const player = upsertPlayer(device, U.toStr(b.platform, 'web', 16), U.toStr(b.nickname, null, 24));

    const before = get(
      `SELECT MIN(duration_ms) AS best FROM plays WHERE player_id = ? AND level_id = ? AND result = 'win'`,
      player.id, levelId
    );
    const prevBest = before && before.best != null ? before.best : null;

    tx(() => {
      run('INSERT INTO plays(player_id, level_id, result, duration_ms, moves, created_at) VALUES(?,?,?,?,?,?)',
        player.id, levelId, result, durationMs, moves, U.now());
      run('UPDATE players SET total_plays = total_plays + 1, last_seen = ? WHERE id = ?', U.now(), player.id);
      if (result === 'win') {
        run('UPDATE players SET total_wins = total_wins + 1 WHERE id = ?', player.id);
        const lvIndex = all('SELECT id FROM levels WHERE enabled = 1 ORDER BY sort ASC, id ASC')
          .findIndex(r => r.id === levelId);
        const reached = lvIndex >= 0 ? lvIndex + 1 : 0;
        run('UPDATE players SET best_level = MAX(best_level, ?) WHERE id = ?', reached, player.id);
      }
    });

    const after = get(
      `SELECT MIN(duration_ms) AS best FROM plays WHERE player_id = ? AND level_id = ? AND result = 'win'`,
      player.id, levelId
    );
    const best = after && after.best != null ? after.best : null;

    let rank = null;
    if (result === 'win') {
      const r = get(
        `SELECT COUNT(*) + 1 AS rk FROM (
           SELECT player_id, MIN(duration_ms) AS best FROM plays
           WHERE level_id = ? AND result = 'win' GROUP BY player_id
         ) WHERE best < ?`,
        levelId, best
      );
      rank = r ? r.rk : null;
    }

    ctx.ok({
      best: best,
      isNewRecord: result === 'win' && (prevBest == null || durationMs < prevBest),
      rank: rank
    });
  });

  /* ---------- 排行榜 ---------- */
  app.get('/api/game/leaderboard', (ctx) => {
    if (!getConfig('leaderboard_enabled', true)) return ctx.ok({ list: [], disabled: true });
    const levelId = U.toInt(ctx.query.levelId, 0, 0, 1e9);
    const limit = U.toInt(ctx.query.limit, 20, 1, 100);
    if (!levelId) return ctx.fail(400, '缺少 levelId');

    const list = all(
      `SELECT p.nickname, MIN(pl.duration_ms) AS durationMs, MAX(pl.created_at) AS at
         FROM plays pl JOIN players p ON p.id = pl.player_id
        WHERE pl.level_id = ? AND pl.result = 'win'
        GROUP BY pl.player_id
        ORDER BY durationMs ASC
        LIMIT ?`,
      levelId, limit
    );
    ctx.ok({ list: list.map((r, i) => ({ rank: i + 1, nickname: r.nickname, durationMs: r.durationMs, at: r.at })) });
  });

  /* ---------- 个人资料 ---------- */
  app.get('/api/game/profile', (ctx) => {
    const device = deviceOf(ctx);
    if (!device) return ctx.fail(400, 'device 不合法');
    const p = get('SELECT * FROM players WHERE device = ?', device);
    if (!p) return ctx.fail(404, '玩家不存在');

    const recent = all(
      `SELECT pl.level_id, pl.result, pl.duration_ms, pl.created_at, l.name AS level_name
         FROM plays pl LEFT JOIN levels l ON l.id = pl.level_id
        WHERE pl.player_id = ? ORDER BY pl.id DESC LIMIT 10`,
      p.id
    );
    const bests = all(
      `SELECT level_id, MIN(duration_ms) AS best FROM plays
        WHERE player_id = ? AND result = 'win' GROUP BY level_id`,
      p.id
    );

    ctx.ok({
      player: {
        nickname: p.nickname,
        best_level: p.best_level,
        total_plays: p.total_plays,
        total_wins: p.total_wins,
        created_at: p.created_at
      },
      recent: recent,
      bests: bests
    });
  });

  /* ---------- 改昵称 ---------- */
  app.post('/api/game/nickname', (ctx) => {
    const device = deviceOf(ctx);
    if (!device) return ctx.fail(400, 'device 不合法');
    const nickname = U.toStr(ctx.body && ctx.body.nickname, null, 24);
    if (!nickname) return ctx.fail(400, '昵称不能为空');
    if (!/^[\u4e00-\u9fa5A-Za-z0-9_·\-\s]{1,24}$/.test(nickname)) return ctx.fail(400, '昵称含非法字符');
    const p = get('SELECT * FROM players WHERE device = ?', device);
    if (!p) return ctx.fail(404, '玩家不存在');
    run('UPDATE players SET nickname = ? WHERE id = ?', nickname, p.id);
    ctx.ok({ nickname: nickname });
  });
};

