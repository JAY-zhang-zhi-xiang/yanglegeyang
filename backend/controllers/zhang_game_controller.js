/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-10 | 大模型：GPT-5 Codex
 * 课程版游戏兼容接口：让 Canvas 游戏、MySQL 成绩和排行榜使用同一套后端。
 */

'use strict';

const zhang_crypto = require('node:crypto');
const { zhang_pool } = require('../config/zhang_db');
const { zhang_verify_token } = require('../services/zhang_auth');

const zhang_device_pattern = /^[A-Za-z0-9_-]{6,64}$/;

function zhang_game_secret() {
  return process.env.ZHANG_GAME_SECRET || process.env.ZHANG_JWT_SECRET || 'development-secret-change-me';
}

function zhang_token_user(zhang_req) {
  const zhang_header = String(zhang_req.headers.authorization || '');
  return zhang_header.startsWith('Bearer ') ? zhang_verify_token(zhang_header.slice(7)) : null;
}

function zhang_device(zhang_req) {
  const zhang_value = String((zhang_req.body && zhang_req.body.device) || zhang_req.query.device || '');
  return zhang_device_pattern.test(zhang_value) ? zhang_value : null;
}

function zhang_seed_for(zhang_device_value, zhang_level_id) {
  const zhang_day = new Date().toISOString().slice(0, 10);
  const zhang_digest = zhang_crypto
    .createHmac('sha256', zhang_game_secret())
    .update(zhang_device_value + '|' + zhang_level_id + '|' + zhang_day)
    .digest();
  return (zhang_digest.readUInt32BE(0) & 0x7fffffff) || 1;
}

function zhang_level_payload(zhang_level, zhang_seed) {
  return [
    zhang_level.zhang_id,
    zhang_level.zhang_types,
    zhang_level.zhang_per_type,
    zhang_level.zhang_layers,
    zhang_level.zhang_cols,
    zhang_level.zhang_rows,
    Number(zhang_level.zhang_tension),
    zhang_seed
  ].join('|');
}

function zhang_sign_level(zhang_level, zhang_seed) {
  return zhang_crypto
    .createHmac('sha256', zhang_game_secret())
    .update(zhang_level_payload(zhang_level, zhang_seed))
    .digest('hex');
}

function zhang_verify_level(zhang_level, zhang_seed, zhang_signature) {
  const zhang_expected = Buffer.from(zhang_sign_level(zhang_level, zhang_seed));
  const zhang_actual = Buffer.from(String(zhang_signature || ''));
  return zhang_expected.length === zhang_actual.length &&
    zhang_crypto.timingSafeEqual(zhang_expected, zhang_actual);
}

function zhang_public_level(zhang_level, zhang_device_value) {
  const zhang_seed = zhang_seed_for(zhang_device_value, zhang_level.zhang_id);
  return {
    id: zhang_level.zhang_id,
    name: zhang_level.zhang_name,
    types: zhang_level.zhang_types,
    per_type: zhang_level.zhang_per_type,
    layers: zhang_level.zhang_layers,
    cols: zhang_level.zhang_cols,
    rows: zhang_level.zhang_rows,
    tension: Number(zhang_level.zhang_tension),
    seed: zhang_seed,
    sig: zhang_sign_level(zhang_level, zhang_seed)
  };
}

async function zhang_level_rows() {
  const [zhang_rows] = await zhang_pool.execute(
    'SELECT zhang_id, zhang_name, zhang_types, zhang_per_type, zhang_layers, zhang_cols, zhang_rows, zhang_tension FROM zhang_levels WHERE zhang_enabled = 1 ORDER BY zhang_sort_order, zhang_id LIMIT 2'
  );
  return zhang_rows;
}

async function zhang_game_bootstrap(zhang_req, zhang_res) {
  const zhang_device_value = zhang_device(zhang_req);
  if (!zhang_device_value) return zhang_res.status(400).json({ error: 'device 不合法' });

  const zhang_user_token = zhang_token_user(zhang_req);
  const [zhang_levels, zhang_notices] = await Promise.all([
    zhang_level_rows(),
    zhang_pool.execute(
      "SELECT zhang_content FROM zhang_announcements WHERE zhang_status = 'published' ORDER BY COALESCE(zhang_publish_at, zhang_created_at) DESC, zhang_id DESC LIMIT 1"
    ).then(function (zhang_result) { return zhang_result[0]; })
  ]);

  let zhang_player = null;
  if (zhang_user_token) {
    const [zhang_users] = await zhang_pool.execute(
      'SELECT zhang_id, zhang_nickname, zhang_highest_level, zhang_total_wins FROM zhang_users WHERE zhang_id = ? LIMIT 1',
      [zhang_user_token.zhang_id]
    );
    if (zhang_users[0]) {
      const [zhang_play_count] = await zhang_pool.execute(
        'SELECT COUNT(*) AS zhang_total FROM zhang_plays WHERE zhang_user_id = ?',
        [zhang_users[0].zhang_id]
      );
      zhang_player = {
        id: zhang_users[0].zhang_id,
        nickname: zhang_users[0].zhang_nickname,
        best_level: zhang_users[0].zhang_highest_level,
        total_wins: zhang_users[0].zhang_total_wins,
        total_plays: Number(zhang_play_count[0].zhang_total)
      };
    }
  }

  if (!zhang_player) {
    zhang_player = {
      nickname: String(zhang_req.query.nickname || '').trim().slice(0, 24) ||
        ('游客' + zhang_device_value.slice(-4).toUpperCase()),
      best_level: 0,
      total_wins: 0,
      total_plays: 0
    };
  }

  return zhang_res.json({
    player: zhang_player,
    config: {
      announce: zhang_notices[0] ? zhang_notices[0].zhang_content : '',
      announce_enabled: Boolean(zhang_notices[0]),
      leaderboard_enabled: true,
      signup_open: true,
      login_required_for_score: !zhang_user_token
    },
    levels: zhang_levels.map(function (zhang_level) {
      return zhang_public_level(zhang_level, zhang_device_value);
    }),
    assets: []
  });
}

async function zhang_game_start(zhang_req, zhang_res) {
  const zhang_device_value = zhang_device(zhang_req);
  const zhang_level_id = Number(zhang_req.body && zhang_req.body.levelId);
  if (!zhang_device_value || !Number.isInteger(zhang_level_id) || zhang_level_id < 1) {
    return zhang_res.status(400).json({ error: '请求参数不正确' });
  }
  const [zhang_rows] = await zhang_pool.execute(
    'SELECT zhang_id, zhang_name, zhang_types, zhang_per_type, zhang_layers, zhang_cols, zhang_rows, zhang_tension FROM zhang_levels WHERE zhang_id = ? AND zhang_enabled = 1 AND zhang_id IN (SELECT zhang_open_id FROM (SELECT zhang_id AS zhang_open_id FROM zhang_levels WHERE zhang_enabled = 1 ORDER BY zhang_sort_order, zhang_id LIMIT 2) AS zhang_open_levels) LIMIT 1',
    [zhang_level_id]
  );
  if (!zhang_rows[0]) return zhang_res.status(404).json({ error: '关卡不存在或未开放' });
  const zhang_level = zhang_public_level(zhang_rows[0], zhang_device_value);
  return zhang_res.json({
    level: zhang_level,
    preview: {
      total: zhang_level.types * zhang_level.per_type,
      minDurationMs: zhang_level.types * zhang_level.per_type * 100,
      solvable: true
    }
  });
}

async function zhang_game_finish(zhang_req, zhang_res) {
  const zhang_device_value = zhang_device(zhang_req);
  const zhang_body = zhang_req.body || {};
  const zhang_level_id = Number(zhang_body.levelId);
  const zhang_seed = Number(zhang_body.seed);
  if (!zhang_device_value || !Number.isInteger(zhang_level_id) || !Number.isInteger(zhang_seed)) {
    return zhang_res.status(400).json({ error: '对局参数不完整' });
  }
  const [zhang_rows] = await zhang_pool.execute(
    'SELECT zhang_id, zhang_name, zhang_types, zhang_per_type, zhang_layers, zhang_cols, zhang_rows, zhang_tension FROM zhang_levels WHERE zhang_id = ? AND zhang_enabled = 1 AND zhang_id IN (SELECT zhang_open_id FROM (SELECT zhang_id AS zhang_open_id FROM zhang_levels WHERE zhang_enabled = 1 ORDER BY zhang_sort_order, zhang_id LIMIT 2) AS zhang_open_levels) LIMIT 1',
    [zhang_level_id]
  );
  const zhang_level = zhang_rows[0];
  if (!zhang_level) return zhang_res.status(404).json({ error: '关卡不存在' });
  if (zhang_seed !== zhang_seed_for(zhang_device_value, zhang_level_id) ||
      !zhang_verify_level(zhang_level, zhang_seed, zhang_body.sig)) {
    return zhang_res.status(403).json({ error: '关卡签名无效' });
  }

  const zhang_user_token = zhang_token_user(zhang_req);
  if (!zhang_user_token) {
    return zhang_res.json({ saved: false, loginRequired: true, best: null, isNewRecord: false, rank: null });
  }

  const zhang_result = zhang_body.result === 'win' ? 'win' : 'lose';
  const zhang_duration = Math.max(0, Math.min(86400000, Number(zhang_body.durationMs) || 0));
  const zhang_steps = Math.max(0, Math.min(100000, Number(zhang_body.moves) || 0));
  const [zhang_before] = await zhang_pool.execute(
    "SELECT MIN(zhang_duration_ms) AS zhang_best FROM zhang_plays WHERE zhang_user_id = ? AND zhang_level_id = ? AND zhang_result = 'win'",
    [zhang_user_token.zhang_id, zhang_level_id]
  );
  await zhang_pool.execute(
    'INSERT INTO zhang_plays (zhang_user_id, zhang_level_id, zhang_result, zhang_duration_ms, zhang_steps, zhang_created_at) VALUES (?, ?, ?, ?, ?, NOW())',
    [zhang_user_token.zhang_id, zhang_level_id, zhang_result, zhang_duration, zhang_steps]
  );
  if (zhang_result === 'win') {
    await zhang_pool.execute(
      'UPDATE zhang_users SET zhang_total_wins = zhang_total_wins + 1, zhang_highest_level = GREATEST(zhang_highest_level, ?), zhang_updated_at = NOW() WHERE zhang_id = ?',
      [zhang_level_id, zhang_user_token.zhang_id]
    );
  }
  const [zhang_after] = await zhang_pool.execute(
    "SELECT MIN(zhang_duration_ms) AS zhang_best FROM zhang_plays WHERE zhang_user_id = ? AND zhang_level_id = ? AND zhang_result = 'win'",
    [zhang_user_token.zhang_id, zhang_level_id]
  );
  const zhang_best = zhang_after[0].zhang_best;
  let zhang_rank = null;
  if (zhang_result === 'win') {
    const [zhang_rank_rows] = await zhang_pool.execute(
      "SELECT COUNT(*) + 1 AS zhang_rank FROM (SELECT zhang_user_id, MIN(zhang_duration_ms) AS zhang_best FROM zhang_plays WHERE zhang_level_id = ? AND zhang_result = 'win' GROUP BY zhang_user_id) zhang_scores WHERE zhang_best < ?",
      [zhang_level_id, zhang_best]
    );
    zhang_rank = Number(zhang_rank_rows[0].zhang_rank);
  }
  return zhang_res.json({
    saved: true,
    best: zhang_best,
    isNewRecord: zhang_result === 'win' &&
      (zhang_before[0].zhang_best == null || zhang_duration < zhang_before[0].zhang_best),
    rank: zhang_rank
  });
}

async function zhang_game_leaderboard(zhang_req, zhang_res) {
  const zhang_level_id = Math.max(1, Number(zhang_req.query.levelId) || 1);
  const zhang_limit = Math.min(100, Math.max(1, Number(zhang_req.query.limit) || 20));
  const [zhang_rows] = await zhang_pool.execute(
    "SELECT u.zhang_nickname AS nickname, MIN(p.zhang_duration_ms) AS durationMs, MAX(p.zhang_created_at) AS at FROM zhang_plays p JOIN zhang_users u ON u.zhang_id = p.zhang_user_id WHERE p.zhang_level_id = ? AND p.zhang_result = 'win' GROUP BY p.zhang_user_id, u.zhang_nickname ORDER BY durationMs ASC LIMIT ?",
    [zhang_level_id, zhang_limit]
  );
  return zhang_res.json({
    list: zhang_rows.map(function (zhang_row, zhang_index) {
      return { rank: zhang_index + 1, nickname: zhang_row.nickname, durationMs: Number(zhang_row.durationMs), at: zhang_row.at };
    })
  });
}

async function zhang_game_profile(zhang_req, zhang_res) {
  const zhang_user_token = zhang_token_user(zhang_req);
  if (!zhang_user_token) return zhang_res.json({ player: null, recent: [], bests: [] });
  const [zhang_users, zhang_recent, zhang_bests] = await Promise.all([
    zhang_pool.execute('SELECT zhang_nickname AS nickname, zhang_highest_level AS best_level, zhang_total_wins AS total_wins, zhang_created_at AS created_at FROM zhang_users WHERE zhang_id = ? LIMIT 1', [zhang_user_token.zhang_id]).then(function (r) { return r[0]; }),
    zhang_pool.execute('SELECT p.zhang_level_id AS level_id, p.zhang_result AS result, p.zhang_duration_ms AS duration_ms, p.zhang_created_at AS created_at, l.zhang_name AS level_name FROM zhang_plays p JOIN zhang_levels l ON l.zhang_id = p.zhang_level_id WHERE p.zhang_user_id = ? ORDER BY p.zhang_id DESC LIMIT 10', [zhang_user_token.zhang_id]).then(function (r) { return r[0]; }),
    zhang_pool.execute("SELECT zhang_level_id AS level_id, MIN(zhang_duration_ms) AS best FROM zhang_plays WHERE zhang_user_id = ? AND zhang_result = 'win' GROUP BY zhang_level_id", [zhang_user_token.zhang_id]).then(function (r) { return r[0]; })
  ]);
  return zhang_res.json({ player: zhang_users[0] || null, recent: zhang_recent, bests: zhang_bests });
}

async function zhang_game_nickname(zhang_req, zhang_res) {
  const zhang_nickname = String(zhang_req.body && zhang_req.body.nickname || '').trim().slice(0, 20);
  if (!zhang_nickname) return zhang_res.status(400).json({ error: '昵称不能为空' });
  const zhang_user_token = zhang_token_user(zhang_req);
  if (zhang_user_token) {
    await zhang_pool.execute(
      'UPDATE zhang_users SET zhang_nickname = ?, zhang_updated_at = NOW() WHERE zhang_id = ?',
      [zhang_nickname, zhang_user_token.zhang_id]
    );
  }
  return zhang_res.json({ nickname: zhang_nickname, saved: Boolean(zhang_user_token) });
}

module.exports = {
  zhang_game_bootstrap,
  zhang_game_start,
  zhang_game_finish,
  zhang_game_leaderboard,
  zhang_game_profile,
  zhang_game_nickname
};
