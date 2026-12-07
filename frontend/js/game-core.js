/* 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 * =========================================================
 *  羊了个羊 · 职业牌  ——  核心规则引擎
 *  纯逻辑，无 DOM 依赖，node 与浏览器通用
 * ========================================================= */
(function (global) {
  'use strict';

  const SLOT_CAP = 7;

  function isSlotFailed(slotUsed) {
    return slotUsed >= SLOT_CAP;
  }

  /* ---------- 随机数 ---------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rnd) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function pick(arr, rnd) { return arr[Math.floor(rnd() * arr.length)]; }

  /* ---------- 1. 几何布局：分层网格 + 半格错位 ----------
   * layer 0 = 最上层（后绘制、优先点击、压住下层）
   * 同层永不互相遮挡；跨层靠 0.5 格错位形成遮挡
   */
  function buildBoard(opts) {
    const layers = opts.layers;
    const total = opts.total;
    const baseCols = opts.cols || 7;
    const baseRows = opts.rows || 8;
    if (!Number.isFinite(total) || total <= 0) return null;
    if (!Number.isFinite(layers) || layers < 1) return null;
    const rnd = mulberry32(opts.seed >>> 0);

    const infos = [];
    let capSum = 0;
    for (let L = 0; L < layers; L++) {
      const cols = Math.max(2, baseCols - L);
      const rows = Math.max(2, baseRows - L);
      infos.push({ cols: cols, rows: rows, cap: cols * rows });
      capSum += cols * rows;
    }
    if (capSum < total) return null;

    const counts = infos.map(function (i) { return Math.floor(total * i.cap / capSum); });
    let sum = counts.reduce(function (a, b) { return a + b; }, 0);
    let guard = 0;
    while (sum < total && guard++ < 5000) {
      const i = guard % layers;
      if (counts[i] < infos[i].cap) { counts[i]++; sum++; }
    }

    const tiles = [];
    for (let L = 0; L < layers; L++) {
      const inf = infos[L];
      const cells = [];
      for (let r = 0; r < inf.rows; r++) {
        for (let c = 0; c < inf.cols; c++) cells.push([c, r]);
      }
      shuffle(cells, rnd);
      const offX = (L % 2) ? 0.5 : 0;
      const offY = (L % 2) ? 0.30 : 0;
      const ox = -(inf.cols - 1) / 2;
      const oy = -(inf.rows - 1) / 2;
      for (let n = 0; n < counts[L]; n++) {
        const cell = cells[n];
        tiles.push({
          id: tiles.length,
          layer: L,
          x: ox + cell[0] + offX,
          y: oy + cell[1] + offY,
          type: -1,
          removed: false
        });
      }
    }

    // 预计算：谁压住了我。牌面只要存在正面积相交，就视为被遮挡。
    const blockers = buildBlockers(tiles);

    return { tiles: tiles, blockers: blockers, infos: infos };
  }

  function buildBlockers(tiles) {
    return tiles.map(function (t) {
      const list = [];
      for (let j = 0; j < tiles.length; j++) {
        const o = tiles[j];
        if (o.layer < t.layer &&
            Math.abs(o.x - t.x) < 1 &&
            Math.abs(o.y - t.y) < 1) list.push(o.id);
      }
      return list;
    });
  }

  /* ---------- 2. 核心：构造式分配（保证有解） ----------
   * 把生成过程当成"模拟一个完美玩家在打这盘"：
   *   每步从【当前可点】的牌里取一张并指定图案，槽位计数真实维护，
   *   槽位始终少于 7 格 → 这条序列就是一条 100% 可通关路线。
   * 副产品：图案天然分散在不同层，同层同图案不会恰好三张。
   */
  function construct(tiles, blockers, rnd, opt) {
    const quota = opt.quota.slice();
    const types = quota.length;
    const slot = opt.slot ? opt.slot.slice() : new Array(types).fill(0);
    const removed = tiles.map(function (t) { return !!t.removed; });
    let slotUsed = 0;
    for (let i = 0; i < types; i++) slotUsed += slot[i];
    let left = 0;
    for (let i = 0; i < removed.length; i++) if (!removed[i]) left++;
    const tension = opt.tension == null ? 0.55 : opt.tension;
    const seq = [];

    function freeList() {
      const out = [];
      for (let i = 0; i < tiles.length; i++) {
        if (removed[i]) continue;
        let ok = true;
        const bl = blockers[i];
        for (let b = 0; b < bl.length; b++) {
          if (!removed[bl[b]]) { ok = false; break; }
        }
        if (ok) out.push(i);
      }
      return out;
    }

    while (left > 0) {
      const free = freeList();
      if (!free.length) throw new Error('布局自锁：无可点牌');

      const complete = [], grow = [], fresh = [];
      for (let t = 0; t < types; t++) {
        if (quota[t] <= 0) continue;
        if (slot[t] === 2) complete.push(t);
        else if (slot[t] === 1) grow.push(t);
        else fresh.push(t);
      }

      let type;
      if (complete.length) {
        type = pick(complete, rnd);                  // 必须消掉，否则槽位只涨不跌
      } else if (slotUsed <= SLOT_CAP - 3 && fresh.length && rnd() > tension) {
        type = pick(fresh, rnd);                     // 开新坑，制造槽位压力
      } else if (grow.length) {
        type = pick(grow, rnd);
      } else if (fresh.length) {
        type = pick(fresh, rnd);
      } else {
        throw new Error('配额耗尽但仍有牌');
      }

      const ti = pick(free, rnd);
      const tile = tiles[ti];
      tile.type = type;
      quota[type] -= 1;
      removed[ti] = true;
      seq.push(ti);

      slot[type] += 1;
      slotUsed += 1;
      if (slot[type] === 3) { slot[type] = 0; slotUsed -= 3; }
      if (isSlotFailed(slotUsed)) throw new Error('构造失败：槽位占满 ' + slotUsed);
      left--;
    }
    return seq;
  }

  /* ---------- 3. 生成一关 ---------- */
  function makeLevel(cfg) {
    const types = cfg.types;
    // 兼容两种命名：perType（前端）/ per_type（服务端数据库字段）
    const perType = cfg.perType != null ? cfg.perType : cfg.per_type;
    const total = types * perType;
    const layers = cfg.layers;
    const seed = cfg.seed >>> 0;
    const tension = cfg.tension == null ? 0.55 : cfg.tension;
    const pileSize = cfg.pileSize == null
      ? Math.max(2, Math.min(8, Math.floor(total * 0.18)))
      : Math.max(1, Math.floor(cfg.pileSize));
    const pileCount = Math.min(2, Math.floor(total / (pileSize + 1)));
    const pileTotal = pileCount * pileSize;

    let lastErr = null;
    for (let attempt = 0; attempt < 16; attempt++) {
      const s = (seed + attempt * 0x9E3779B1) >>> 0;
      const board = buildBoard({
        seed: s, total: total - pileTotal, layers: layers,
        cols: cfg.cols, rows: cfg.rows
      });
      if (!board) return null;
      const piles = [];
      for (let p = 0; p < pileCount; p++) {
        const pile = [];
        for (let d = 0; d < pileSize; d++) {
          const id = board.tiles.length;
          board.tiles.push({ id: id, layer: -1, x: 0, y: 0, type: -1, removed: false, pile: p, pileDepth: d });
          board.blockers.push(d > 0 ? [id - 1] : []);
          pile.push(id);
        }
        piles.push(pile);
      }
      const rnd = mulberry32((s ^ 0x5F3759DF) >>> 0);
      try {
        const quota = new Array(types).fill(perType);
        const seq = construct(board.tiles, board.blockers, rnd, { quota: quota, tension: tension });
        return {
          tiles: board.tiles,
          blockers: board.blockers,
          piles: piles,
          seq: seq,
          total: total,
          types: types,
          tension: tension
        };
      } catch (e) {
        lastErr = e;
      }
    }
    throw lastErr || new Error('生成失败');
  }

  /* ---------- 4. 洗牌：对剩余牌重新分配图案，依旧保证有解 ---------- */
  function reshuffle(level, slotCount, seed) {
    const tiles = level.tiles, blockers = level.blockers, types = level.types;
    const cnt = new Array(types).fill(0);
    const original = tiles.map(function (tile) { return tile.type; });
    for (let i = 0; i < tiles.length; i++) {
      if (!tiles[i].removed) cnt[tiles[i].type] += 1;
    }
    let lastErr = null;
    for (let attempt = 0; attempt < 16; attempt++) {
      for (let i = 0; i < tiles.length; i++) {
        if (!tiles[i].removed) tiles[i].type = -1;
      }
      const rnd = mulberry32((((seed >>> 0) || 12345) + attempt * 0x9E3779B1) >>> 0);
      try {
        return construct(tiles, blockers, rnd, {
          quota: cnt,
          slot: slotCount,
          tension: level.tension
        });
      } catch (e) {
        lastErr = e;
      }
    }
    for (let i = 0; i < tiles.length; i++) tiles[i].type = original[i];
    throw lastErr || new Error('洗牌失败');
  }

  /* ---------- 5. 判定 ---------- */
  function isFree(tile, tiles, blockers) {
    if (tile.removed) return false;
    const bl = blockers[tile.id];
    for (let i = 0; i < bl.length; i++) if (!tiles[bl[i]].removed) return false;
    return true;
  }

  /* ---------- 6. 关卡配置 ---------- */
  // 两关制，与 server/db.js 的 DEFAULT_LEVELS 保持一致
  // tension 越低越难：越低越爱开新坑，槽位压力越大
  var LEVELS = [
    { types: 3, perType: 3, layers: 1, cols: 3, rows: 3, tension: 1.00 },   // 9 张，熟悉规则
    { types: 15, perType: 6, layers: 5, cols: 7, rows: 8, tension: 0.25 }   // 90 张，终局挑战
  ];

  function levelConfig(level) {
    var n = Math.min(Math.max((level | 0) || 1, 1), LEVELS.length);
    var c = LEVELS[n - 1];
    return {
      types: c.types, perType: c.perType, layers: c.layers,
      cols: c.cols, rows: c.rows,
      total: c.types * c.perType,
      tension: c.tension
    };
  }

  const api = {
    SLOT_CAP: SLOT_CAP,
    isSlotFailed: isSlotFailed,
    mulberry32: mulberry32,
    shuffle: shuffle,
    makeLevel: makeLevel,
    reshuffle: reshuffle,
    buildBlockers: buildBlockers,
    isFree: isFree,
    levelConfig: levelConfig
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.SheepCore = api;
})(typeof GameGlobal !== 'undefined' ? GameGlobal
  : (typeof globalThis !== 'undefined' ? globalThis
  : (typeof window !== 'undefined' ? window : this)));
