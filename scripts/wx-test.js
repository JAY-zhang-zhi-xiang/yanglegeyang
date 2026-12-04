/* 小程序端联调测试：真后端 + mock wx，跑通 bootstrap → 通关 → 上报 → 上榜 */
'use strict';

const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const Core = require('../shared/core.js');

const PORT = 8801;
const BASE = 'http://127.0.0.1:' + PORT;
const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'sheep-wx-test-'));
const ROOT = path.join(__dirname, '..');

let pass = 0, fail = 0;
const failures = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; failures.push(name); console.log('  ✗ ' + name + (extra !== undefined ? ' → ' + JSON.stringify(extra) : '')); }
}
const noop = function () {};

/* ---------------- mock canvas ---------------- */
function makeCtx() {
  return {
    globalAlpha: 1, fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '',
    save: noop, restore: noop, beginPath: noop, closePath: noop,
    moveTo: noop, lineTo: noop, arcTo: noop, arc: noop, rect: noop,
    fill: noop, stroke: noop, clip: noop,
    fillRect: noop, strokeRect: noop, clearRect: noop, drawImage: noop,
    fillText: noop, strokeText: noop,
    translate: noop, scale: noop, rotate: noop, setTransform: noop,
    measureText: function (s) { return { width: String(s).length * 7 }; },
    createLinearGradient: function () { return { addColorStop: noop }; },
    createRadialGradient: function () { return { addColorStop: noop }; }
  };
}
function makeCanvas() { return { width: 0, height: 0, getContext: makeCtx }; }

/* ---------------- mock wx ---------------- */
const storage = {};
let frameBudget = 120;
global.requestAnimationFrame = function (cb) {
  if (frameBudget-- <= 0) return 0;
  setTimeout(cb, 0);
  return 0;
};
global.GameGlobal = global;
global.wx = {
  createCanvas: makeCanvas,
  createImage: function () {
    const im = { onload: null, onerror: null, width: 256, height: 256 };
    let src = '';
    Object.defineProperty(im, 'src', {
      get: function () { return src; },
      set: function (v) { src = v; setTimeout(function () { im.onload && im.onload(); }, 0); }
    });
    return im;
  },
  getWindowInfo: function () {
    return { windowWidth: 390, windowHeight: 844, pixelRatio: 2, safeArea: { top: 0, left: 0, right: 390, bottom: 810 } };
  },
  onTouchStart: function (cb) { global.__touch = cb; },
  getStorageSync: function (k) { return storage[k]; },
  setStorageSync: function (k, v) { storage[k] = v; },
  showToast: noop,
  showShareMenu: noop,
  onShareAppMessage: noop,
  createWebAudioContext: undefined,
  request: function (opt) {
    const init = { method: opt.method || 'GET', headers: opt.header || {} };
    if (opt.method && opt.method !== 'GET') init.body = JSON.stringify(opt.data || {});
    fetch(opt.url, init)
      .then(function (r) { return r.text().then(function (t) {
        let data = null;
        try { data = JSON.parse(t); } catch (e) { data = t; }
        opt.success && opt.success({ statusCode: r.status, data: data });
      }); })
      .catch(function (e) { opt.fail && opt.fail({ errMsg: e.message }); });
  }
};

function waitReady(maxMs) {
  const t0 = Date.now();
  return new Promise(function (resolve, reject) {
    (function poll() {
      const g = global.GameGlobal.__sheep;
      if (g && g.state.ready) return resolve(g);
      if (Date.now() - t0 > maxMs) return reject(new Error('小游戏启动超时'));
      setTimeout(poll, 80);
    })();
  });
}

(async function main() {
  console.log('\n=== 启动后端 ===');
  const srv = spawn(process.execPath, [path.join(ROOT, 'server', 'index.js')], {
    env: Object.assign({}, process.env, {
      PORT: String(PORT), HOST: '127.0.0.1', DATA_DIR,
      ADMIN_USER: 'admin', ADMIN_PASS: 'admin123',
      JWT_SECRET: 't1', SIGN_SECRET: 't2', MIN_MS_PER_TILE: '0'
    }),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  const logs = [];
  srv.stdout.on('data', d => logs.push(String(d)));
  srv.stderr.on('data', d => logs.push(String(d)));

  // 等服务起来
  for (let i = 0; i < 100; i++) {
    try { const r = await fetch(BASE + '/api/healthz'); if (r.ok) break; } catch (e) {}
    await new Promise(r => setTimeout(r, 120));
  }

  try {
    // 让小游戏端的 config 指向测试后端（必须在 require main.js 之前）
    const cfgPath = require.resolve(path.join(ROOT, 'wx', 'js', 'config.js'));
    require(cfgPath).API_BASE = BASE;

    console.log('=== 启动小游戏（mock wx） ===');
    require(path.join(ROOT, 'wx', 'game.js'));

    const g = await waitReady(15000);
    const S = g.state;

    console.log('\n【启动与联网】');
    ok('小游戏启动完成', S.ready === true);
    ok('已连上后端', S.online === true, S.online);
    ok('拉到 2 个关卡', S.levels.length === 2, S.levels.length);
    ok('牌面缓存有真实图片', g.cacheReady() >= 20, g.cacheReady());
    ok('canvas 尺寸正确', g.metrics().W === 390 && g.metrics().H === 844, g.metrics());
    ok('暗牌堆与槽位托盘保持间距', g.metrics().pileTrayGap >= 10, g.metrics().pileTrayGap);
    ok('当前关是第 1 关', S.levelIndex === 0, S.levelIndex);
    const levelOneCard = g.metrics().card;

    console.log('\n【玩法】');
    const free = S.tiles.filter(t => !t.removed && g.isFree(t)).length;
    ok('开局有可点牌', free > 0, free);

    // 暗牌堆明牌也必须能撤销
    const first = S.tiles[S.board.piles[0][0]];
    const p0 = g.screenOf(first);
    const a0 = g.alive();
    g.tap(p0.x, p0.y);
    const a1 = g.alive();
    g.render();
    const undoBtn = g.buttons().find(b => b.id === 'undo' && !b.disabled);
    g.tap(undoBtn.x + undoBtn.w / 2, undoBtn.y + undoBtn.h / 2);
    ok('暗牌堆明牌可以撤回', a0 === g.alive() && a1 === a0 - 1 && !first.removed && S.slot.length === 0,
      [a0, a1, g.alive(), first.removed, S.slot.length]);
    g.startLevel(0);

    S.slot = [0, 1, 2, 3].map((type, i) => ({ type, tileId: S.tiles[i].id, t0: 0, x0: 0, y0: 0 }));
    g.useOut();
    ok('移出道具一次最多移出三张', S.out.length === 3 && S.slot.length === 1, [S.out.length, S.slot.length]);
    ok('移出的牌进入独立暂存区', S.out.every(item => S.tiles[item.tileId].removed && S.tiles[item.tileId].outIndex >= 0));
    g.startLevel(0);

    S.slot = [0, 1, 2, 3, 4, 5].map((type, i) => ({ type, tileId: S.tiles[i].id, t0: 0, x0: 0, y0: 0 }));
    const fullTile = S.tiles[6]; fullTile.type = 5; fullTile.removed = true; fullTile.outIndex = 0;
    S.out = [{ type: 5, tileId: fullTile.id }];
    const fullPos = g.screenOf(fullTile); g.tap(fullPos.x, fullPos.y);
    ok('第七格占满后立即失败', S.status === 'lose', S.status);
    g.startLevel(0);

    const coveredPile = S.tiles.find(t => t.pile != null && !t.removed && !Core.isFree(t, S.tiles, S.blockers));
    const exposedBoard = S.tiles.find(t => t.pile == null && !t.removed && Core.isFree(t, S.tiles, S.blockers));
    const coveredPos = g.screenOf(coveredPile);
    const oldBoardPos = { x: exposedBoard.x, y: exposedBoard.y };
    const metrics = g.metrics();
    exposedBoard.x = (coveredPos.x - metrics.cx) / metrics.card;
    exposedBoard.y = (coveredPos.y - metrics.cy) / metrics.card;
    ok('暗牌背面遮住的主牌不可选', !g.isFree(exposedBoard));
    exposedBoard.x = oldBoardPos.x;
    exposedBoard.y = oldBoardPos.y;
    g.startLevel(0);

    // 按解法序列通关
    let maxSlot = 0, taps = 0, blocked = 0;
    for (const id of S.board.seq) {
      const t = S.tiles[id];
      if (t.removed) continue;
      if (!g.isFree(t)) { blocked++; continue; }
      const p = g.screenOf(t);
      g.tap(p.x, p.y);
      taps++;
      if (S.slot.length > maxSlot) maxSlot = S.slot.length;
      if (S.status !== 'playing') break;
    }
    ok('按解法序列能通关', S.status === 'win', S.status);
    ok('无被挡住的步骤', blocked === 0, blocked);
    ok('可解路径不会占满 7 格', maxSlot < 7, maxSlot);

    // 等待上报完成
    await new Promise(r => setTimeout(r, 600));
    ok('通关上报拿到排名', !!(S.lastReport && S.lastReport.rank >= 1), S.lastReport);

    console.log('\n【排行榜】');
    const lb = await fetch(BASE + '/api/game/leaderboard?levelId=' + S.levels[0].id).then(r => r.json());
    ok('后端已记录这一局', lb.list && lb.list.length >= 1, lb.list && lb.list.length);

    g.startLevel(0);
    g.openRank();
    await new Promise(r => setTimeout(r, 500));
    ok('榜单面板能拉到数据', S.rankList.length >= 1, S.rankList.length);
    g.render();
    ok('榜单有关闭按钮', !!g.buttons().find(b => b.id === 'rankClose'));

    console.log('\n【切关】');
    g.startLevel(1);
    ok('切到更难的第 2 关（90 张、5 层）', S.levelIndex === 1 && S.tiles.length === 90 && S.levels[1].layers === 5,
      [S.levelIndex, S.tiles.length, S.levels[1].layers]);
    ok('两关牌面尺寸保持一致', Math.abs(levelOneCard / g.metrics().card - 1) <= 0.01,
      [levelOneCard, g.metrics().card]);
    ok('第 2 关有可点牌', S.tiles.filter(t => !t.removed && g.isFree(t)).length > 0);

  } catch (e) {
    fail++;
    failures.push('异常: ' + e.message);
    console.error('\n[异常]', e.stack);
    console.error(logs.join('').split('\n').slice(-12).join('\n'));
  } finally {
    srv.kill();
    await new Promise(r => setTimeout(r, 200));
    try { fs.rmSync(DATA_DIR, { recursive: true, force: true }); } catch (e) {}
  }

  console.log('\n═══════════════════════════════════');
  console.log('  通过 ' + pass + ' / ' + (pass + fail));
  if (fail) { console.log('  失败：'); failures.forEach(f => console.log('   - ' + f)); }
  console.log('═══════════════════════════════════\n');
  process.exit(fail ? 1 : 0);
})();

