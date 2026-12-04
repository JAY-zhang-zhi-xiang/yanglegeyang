/* =========================================================
 *  羊了个羊 · 职业牌 —— 微信小游戏（全程 canvas 自绘，接后端）
 * ========================================================= */
'use strict';

const Core = require('./core.js');
const API = require('./api.js');
const SLOT_CAP = Core.SLOT_CAP;

/* ---------------- 系统信息 / 画布 ---------------- */
const sys = (wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync());
const W = sys.windowWidth || 375;
const H = sys.windowHeight || 667;
const DPR = Math.min(sys.pixelRatio || 2, 2.5);
const SAFE_BOTTOM = sys.safeArea ? Math.max(0, H - sys.safeArea.bottom) : 0;

const canvas = wx.createCanvas();
const ctx = canvas.getContext('2d');
canvas.width = Math.round(W * DPR);
canvas.height = Math.round(H * DPR);

/* ---------------- 布局 ---------------- */
const TOP_H = 56;
const DOCK_H = 118 + SAFE_BOTTOM;
const SLOT_H = 78;
const PAD = 14;

let boardCx = W / 2, boardCy = 0, pileY = 0, outY = 0, card = 48;
let slotSize = 40, slotGap = 4, slotY = 0;
let annH = 0;

function layout() {
  annH = (S.config && S.config.announce_enabled && S.config.announce && !S.announceDismissed) ? 30 : 0;
  const cfg = (S.levels && S.levels[S.levelIndex]) || {};
  const cols = cfg.cols || 7, rows = cfg.rows || 8;
  const visualCols = Math.max(7, cols), visualRows = Math.max(8, rows);
  const boardTop = TOP_H + 6 + annH;
  const boardW = W - PAD * 2;
  const pileSpace = Math.min(H * 0.11, boardW / (visualCols + 0.9) * 1.25);
  const boardBottom = H - DOCK_H - SLOT_H - pileSpace - 6;
  const boardH = boardBottom - boardTop;
  card = Math.max(20, Math.min(boardW / (visualCols + 0.9), boardH / (visualRows + 0.6)));
  boardCx = W / 2;
  boardCy = boardTop + boardH / 2;
  slotSize = Math.max(24, Math.min((W - PAD * 2 - 8) / SLOT_CAP - 5, card * 0.94));
  slotGap = slotSize * 0.10;
  slotY = H - DOCK_H - SLOT_H / 2 + 4;
  const trayTop = slotY - slotSize / 2 - 8;
  const naturalPileY = boardBottom + card * 0.78;
  pileY = Math.min(naturalPileY, trayTop - card * 0.45 - 10);
  outY = trayTop - card * 0.5 - 10;
  buildCache(card);
}

/* ---------------- 图片 ---------------- */
let ASSETS = [];
const images = [];

function defaultAssets() {
  const out = [];
  for (let i = 0; i < 26; i++) out.push({ name: '牌面 ' + (i + 1), src: 'images/img' + ('0' + (i + 1)).slice(-2) + '.jpg' });
  return out;
}

function assetSrc(file) {
  const m = /^img(\d{2})\.jpg$/.exec(file || '');
  if (m) return 'images/' + file;
  return API.base + '/img/' + file;
}

function buildAssetList(serverAssets) {
  const list = [];
  for (let i = 0; i < 26; i++) {
    const a = serverAssets && serverAssets[i];
    list.push(a ? { name: a.name, src: assetSrc(a.file) } : defaultAssets()[i]);
  }
  if (serverAssets) {
    for (let i = 26; i < serverAssets.length; i++) list.push({ name: serverAssets[i].name, src: assetSrc(serverAssets[i].file) });
  }
  return list;
}

function loadImages() {
  const list = ASSETS.length ? ASSETS : defaultAssets();
  images.length = 0;
  return new Promise(function (resolve) {
    let left = list.length;
    if (!left) return resolve();
    list.forEach(function (a, i) {
      const im = wx.createImage();
      im.onload = function () { images[i] = im; if (--left === 0) resolve(); };
      im.onerror = function () { images[i] = null; if (--left === 0) resolve(); };
      im.src = a.src;
    });
  });
}

/* ---------------- 圆角牌缓存 ---------------- */
let cache = [], cacheSize = 0, cacheReal = 0;

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function buildCache(s) {
  if (Math.abs(cacheSize - s) < 0.5 && cache.length === images.length && cache.length) return;
  const SZ = Math.max(16, Math.round(s * DPR));
  cache = []; cacheReal = 0;
  for (let i = 0; i < images.length; i++) {
    const c2 = wx.createCanvas();
    c2.width = SZ; c2.height = SZ;
    const g = c2.getContext('2d');
    const r = SZ * 0.17;
    roundRect(g, 1, 1, SZ - 2, SZ - 2, r);
    g.save(); g.clip();
    if (images[i]) { g.drawImage(images[i], 0, 0, SZ, SZ); cacheReal++; }
    else { g.fillStyle = '#3a4256'; g.fillRect(0, 0, SZ, SZ); }
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,.22)';
    g.lineWidth = Math.max(1, SZ * 0.014);
    roundRect(g, 1, 1, SZ - 2, SZ - 2, r);
    g.stroke();
    cache.push(c2);
  }
  cacheSize = s;
}

/* ---------------- 音效 ---------------- */
let actx = null;
function audio() {
  if (!actx && wx.createWebAudioContext) {
    try { actx = wx.createWebAudioContext(); } catch (e) { actx = null; }
  }
  return actx;
}
function blip(freq, dur, type, vol, glideTo) {
  const a = audio(); if (!a) return;
  try {
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, a.currentTime);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, a.currentTime + dur);
    g.gain.setValueAtTime(0.0001, a.currentTime);
    g.gain.exponentialRampToValueAtTime(vol || 0.09, a.currentTime + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    o.connect(g); g.connect(a.destination);
    o.start(); o.stop(a.currentTime + dur + 0.02);
  } catch (e) {}
}

/* ---------------- 状态 ---------------- */
const S = {
  ready: false,
  online: false,
  levels: [],
  levelIndex: 0,
  board: null,
  tiles: [], blockers: [],
  types: 0, total: 0,
  slot: [], out: [], effects: [],
  props: { shuffle: 1, out: 1, undo: 1 },
  history: [], holyLight: false, seeRandom: false,
  status: 'playing',
  shake: null,
  startedAt: 0, winTime: 0, moves: 0,
  player: {},
  config: {},
  announceDismissed: false,
  rankOpen: false, rankLoading: false, rankList: [],
  lastReport: null,
  bootErr: null
};

function localLevels() {
  const out = [];
  for (let i = 1; i <= 2; i++) {
    const c = Core.levelConfig(i);
    out.push({
      id: 'local' + i, name: '第 ' + i + ' 关',
      types: c.types, per_type: c.perType, layers: c.layers,
      cols: c.cols, rows: c.rows, tension: c.tension,
      seed: (i * 2654435761) >>> 0, sig: '', local: true
    });
  }
  return out;
}

/* ---------------- 启动流程 ---------------- */
function boot() {
  return API.bootstrap().then(function (d) {
    S.online = true;
    S.levels = (d.levels && d.levels.length) ? d.levels : localLevels();
    S.config = d.config || {};
    S.player = d.player || {};
    ASSETS = buildAssetList(d.assets);
    return true;
  }).catch(function (e) {
    S.online = false;
    S.bootErr = e.message;
    S.levels = localLevels();
    S.config = {};
    ASSETS = defaultAssets();
    return false;
  });
}

/* ---------------- 关卡 ---------------- */
function startLevel(index) {
  if (!S.levels.length) return;
  if (index >= S.levels.length) index = 0;
  const cfg = S.levels[index];
  if (!cfg) return;

  let board = null;
  for (let t = 0; t < 6 && !board; t++) {
    board = Core.makeLevel({
      types: cfg.types,
      per_type: cfg.per_type != null ? cfg.per_type : cfg.perType,
      layers: cfg.layers,
      cols: cfg.cols || 7,
      rows: cfg.rows || 8,
      seed: (cfg.seed + t * 7919) >>> 0,
      tension: cfg.tension
    });
  }
  if (!board) { wx.showToast({ title: '关卡参数异常', icon: 'none' }); return; }

  S.levelIndex = index;
  S.board = board;
  S.tiles = board.tiles;
  S.blockers = board.blockers;
  S.types = cfg.types;
  S.total = board.total;
  S.slot = []; S.out = []; S.effects = []; S.moves = 0;
  S.status = 'playing'; S.shake = null;
  S.props = { shuffle: 1, out: 1, undo: 1 };
  S.history = []; S.holyLight = false; S.seeRandom = false;
  S.startedAt = Date.now(); S.winTime = 0;
  S.rankOpen = false; S.lastReport = null;
  layout();
  applyPileBlockers();
  S.board.seq = Core.reshuffle(S.board, new Array(S.types).fill(0), (cfg.seed ^ 0x51F15EED) >>> 0);

  if (S.online && !cfg.local) API.start(cfg.id).catch(function () {});
}

function aliveCount() {
  let n = 0;
  for (let i = 0; i < S.tiles.length; i++) if (!S.tiles[i].removed) n++;
  return n;
}

/* ---------------- 槽位 ---------------- */
function slotSlotX(i) {
  const totalW = SLOT_CAP * slotSize + (SLOT_CAP - 1) * slotGap;
  return W / 2 - totalW / 2 + slotSize / 2 + i * (slotSize + slotGap);
}

function slotInsert(tile, sx, sy) {
  const item = { type: tile.type, tileId: tile.id, t0: Date.now(), x0: sx, y0: sy };
  let idx = -1;
  for (let i = S.slot.length - 1; i >= 0; i--) if (S.slot[i].type === item.type) { idx = i; break; }
  if (idx >= 0) S.slot.splice(idx + 1, 0, item); else S.slot.push(item);
}

function tryEliminate(type) {
  const idxs = [];
  for (let i = 0; i < S.slot.length; i++) if (S.slot[i].type === type) idxs.push(i);
  if (idxs.length < 3) return false;
  for (let k = 2; k >= 0; k--) {
    S.effects.push({ x: slotSlotX(idxs[k]), y: slotY, t0: Date.now() });
    S.slot.splice(idxs[k], 1);
  }
  blip(880, 0.09, 'triangle', 0.10);
  setTimeout(function () { blip(1180, 0.10, 'triangle', 0.09); }, 55);
  setTimeout(function () { blip(1560, 0.13, 'triangle', 0.085); }, 115);
  return true;
}

/* ---------------- 交互 ---------------- */
function screenOf(tile) {
  if (tile.outIndex != null && tile.outIndex >= 0) return { x: W / 2 + (tile.outIndex - 1) * card * 0.9, y: outY };
  if (tile.pile != null) return { x: W / 2 + (tile.pile === 0 ? -1 : 1) * card * 2.45, y: pileY - tile.pileDepth * card * 0.15 };
  return { x: boardCx + tile.x * card, y: boardCy + tile.y * card };
}

function applyPileBlockers() {
  const piles = S.tiles.filter(tile => tile.pile != null);
  for (let i = 0; i < S.tiles.length; i++) {
    const tile = S.tiles[i];
    if (tile.pile != null) continue;
    const blockers = S.blockers[tile.id].filter(id => S.tiles[id].pile == null);
    const p = screenOf(tile);
    for (let j = 0; j < piles.length; j++) {
      const cp = screenOf(piles[j]);
      if (Math.abs(p.x - cp.x) < card * 0.95 && Math.abs(p.y - cp.y) < card * 0.95) blockers.push(piles[j].id);
    }
    S.blockers[tile.id] = blockers;
  }
}

function hitTestOut(px, py) {
  for (let i = S.out.length - 1; i >= 0; i--) {
    const tile = S.tiles[S.out[i].tileId], p = screenOf(tile);
    if (Math.abs(px - p.x) < card * 0.5 && Math.abs(py - p.y) < card * 0.5) return i;
  }
  return -1;
}

function isSelectable(tile) {
  if (!Core.isFree(tile, S.tiles, S.blockers)) return false;
  if (tile.pile != null) return true;
  const p = screenOf(tile);
  for (let i = 0; i < S.tiles.length; i++) {
    const cover = S.tiles[i];
    if (cover.removed || cover.pile == null) continue;
    const cp = screenOf(cover);
    if (Math.abs(p.x - cp.x) < card * 0.95 && Math.abs(p.y - cp.y) < card * 0.95) return false;
  }
  return true;
}

function hitTest(px, py) {
  let best = -1, bestLayer = 1e9;
  for (let i = 0; i < S.tiles.length; i++) {
    const t = S.tiles[i];
    if (t.removed) continue;
    if (!isSelectable(t)) continue;
    const p = screenOf(t);
    if (Math.abs(px - p.x) < card * 0.5 && Math.abs(py - p.y) < card * 0.5) {
      if (t.layer < bestLayer) { bestLayer = t.layer; best = i; }
    }
  }
  return best;
}

function tapTile(px, py) {
  if (!S.board || S.status !== 'playing') return false;
  const outIndex = hitTestOut(px, py);
  if (outIndex >= 0) { takeOutTile(outIndex); return true; }
  const idx = hitTest(px, py);
  if (idx < 0) return false;
  return takeTile(idx, false);
}

function takeTile(idx, force) {
  const tile = S.tiles[idx], p = screenOf(tile);

  if (!isSelectable(tile) && !force && !S.holyLight) {
    S.shake = { id: idx, t0: Date.now() };
    blip(180, 0.10, 'square', 0.05);
    return false;
  }
  S.holyLight = false;

  tile.removed = true;
  S.moves++;
  slotInsert(tile, p.x, p.y);
  blip(620, 0.055, 'sine', 0.06);
  const eliminated = tryEliminate(tile.type);
  if (eliminated) S.history.length = 0;
  else S.history.push({ tileId: tile.id });

  if (Core.isSlotFailed(S.slot.length)) { gameOver(false); return true; }
  if (aliveCount() === 0 && S.out.length === 0) { gameOver(S.slot.length === 0); return true; }
  return true;
}

function refreshOutIndexes() {
  for (let i = 0; i < S.out.length; i++) S.tiles[S.out[i].tileId].outIndex = i;
}

function takeOutTile(index) {
  const item = S.out[index], tile = S.tiles[item.tileId], p = screenOf(tile);
  S.out.splice(index, 1);
  tile.outIndex = -1;
  refreshOutIndexes();
  slotInsert(tile, p.x, p.y);
  const eliminated = tryEliminate(tile.type);
  if (Core.isSlotFailed(S.slot.length)) { gameOver(false); return; }
  if (aliveCount() === 0 && S.out.length === 0) { gameOver(S.slot.length === 0); return; }
  if (eliminated) S.history.length = 0;
}

function gameOver(win) {
  S.status = win ? 'win' : 'lose';
  S.winTime = Date.now();
  const duration = S.winTime - S.startedAt;

  if (win) {
    blip(660, 0.12, 'triangle', 0.1);
    setTimeout(function () { blip(880, 0.12, 'triangle', 0.1); }, 110);
    setTimeout(function () { blip(1320, 0.28, 'triangle', 0.1); }, 230);
  } else {
    blip(320, 0.22, 'sawtooth', 0.07, 140);
  }

  const cfg = S.levels[S.levelIndex];
  if (S.online && cfg && !cfg.local) {
    API.finish({
      levelId: cfg.id, sig: cfg.sig, seed: cfg.seed, result: win ? 'win' : 'lose',
      durationMs: duration, moves: S.moves
    }).then(function (r) { S.lastReport = r; }).catch(function () {});
  }
}

/* ---------------- 道具 ---------------- */
function propShuffle() {
  if (!S.board || S.status !== 'playing' || S.props.shuffle <= 0) return;
  const slotCount = new Array(S.types).fill(0);
  for (let i = 0; i < S.slot.length; i++) slotCount[S.slot[i].type]++;
  try { Core.reshuffle(S.board, slotCount, (Math.random() * 0xFFFFFFFF) >>> 0); } catch (e) { return; }
  S.props.shuffle--;
  S.history.length = 0;
  blip(520, 0.08, 'sine', 0.07);
}

function propOut() {
  if (!S.board || S.status !== 'playing' || S.props.out <= 0 || !S.slot.length) return;
  const count = Math.min(3, S.slot.length);
  for (let moved = 0; moved < count; moved++) {
    const item = S.slot.shift(), tile = S.tiles[item.tileId];
    tile.removed = true;
    tile.outIndex = S.out.length;
    S.out.push({ type: item.type, tileId: item.tileId });
  }
  S.history.length = 0;
  S.props.out--;
  blip(420, 0.14, 'square', 0.06, 260);
}

function propUndo() {
  if (!S.board || S.status !== 'playing' || S.props.undo <= 0 || !S.history.length) return;
  const action = S.history.pop();
  const idx = S.slot.findIndex(item => item.tileId === action.tileId);
  if (idx < 0) return;
  S.slot.splice(idx, 1);
  S.tiles[action.tileId].removed = false;
  S.moves = Math.max(0, S.moves - 1);
  S.props.undo--;
  blip(300, 0.08, 'sine', 0.06, 420);
}

/* ---------------- 排行榜 ---------------- */
function openRank() {
  S.rankOpen = true;
  S.rankLoading = true;
  S.rankList = [];
  const cfg = S.levels[S.levelIndex];
  if (!S.online || !cfg || cfg.local) {
    S.rankLoading = false;
    return;
  }
  API.leaderboard(cfg.id, 10).then(function (r) {
    S.rankList = r.list || [];
    S.rankLoading = false;
  }).catch(function () {
    S.rankLoading = false;
  });
}

/* ---------------- 按钮 ---------------- */
let buttons = [];
function addButton(id, x, y, w, h, disabled) {
  buttons.push({ id: id, x: x, y: y, w: w, h: h, disabled: !!disabled });
}

function onTouch(px, py) {
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (b.disabled) continue;
    if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
      handleButton(b.id);
      return;
    }
  }
  if (S.rankOpen) return;
  if (S.status !== 'playing') return;
  tapTile(px, py);
}

function handleButton(id) {
  if (id === 'announce') { S.announceDismissed = true; layout(); return; }
  if (id === 'rankOpen') { openRank(); return; }
  if (id === 'rankClose') { S.rankOpen = false; return; }
  if (id === 'restart') { startLevel(S.levelIndex); return; }
  if (id === 'next') { startLevel(S.levelIndex + 1); return; }
  if (id === 'retry') { startLevel(S.levelIndex); return; }
  if (id === 'first') { startLevel(0); return; }
  if (id === 'undo') { propUndo(); return; }
  if (id === 'out') { propOut(); return; }
  if (id === 'shuffle') { propShuffle(); return; }
}

/* ---------------- 绘制 ---------------- */
function drawBg() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#151a26'); g.addColorStop(0.55, '#0e1119'); g.addColorStop(1, '#0a0d14');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const rg = ctx.createRadialGradient(boardCx, boardCy, 0, boardCx, boardCy, Math.max(W, H) * 0.55);
  rg.addColorStop(0, 'rgba(90,120,200,.10)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
}

function drawLoading() {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#93a0bb'; ctx.font = '14px sans-serif';
  ctx.fillText(S.bootErr ? ('离线模式：' + S.bootErr) : '加载中…', W / 2, H / 2 - 10);
  if (S.bootErr) {
    ctx.fillStyle = '#6b7691'; ctx.font = '12px sans-serif';
    ctx.fillText('本地关卡可正常游玩，但不上榜', W / 2, H / 2 + 14);
  }
  ctx.textAlign = 'left';
}

function drawTopBar() {
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';

  ctx.fillStyle = '#93a0bb'; ctx.font = '500 13px sans-serif';
  ctx.fillText('第', PAD, TOP_H / 2);
  const lvText = String(S.levelIndex + 1);
  ctx.font = 'bold 20px sans-serif';
  const lvW = ctx.measureText(lvText).width;
  ctx.fillStyle = '#ffd166';
  ctx.fillText(lvText, PAD + 15, TOP_H / 2);
  ctx.fillStyle = '#93a0bb'; ctx.font = '500 13px sans-serif';
  ctx.fillText('关', PAD + 18 + lvW, TOP_H / 2);

  // 右侧两个图标按钮
  const bSize = 30, gap = 6;
  const rx2 = W - PAD - bSize;
  const rx1 = rx2 - bSize - gap;
  const by = TOP_H / 2 - bSize / 2;

  function iconBtn(x, label, id) {
    roundRect(ctx, x, by, bSize, bSize, 10);
    ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#dfe6f3'; ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + bSize / 2, TOP_H / 2 + 1);
    ctx.textAlign = 'left';
    addButton(id, x, by, bSize, bSize, false);
  }
  iconBtn(rx2, '↻', 'restart');
  iconBtn(rx1, '榜', 'rankOpen');

  // 剩余数
  const alive = aliveCount();
  ctx.font = '500 12px sans-serif';
  ctx.fillStyle = '#93a0bb';
  const leftText = '剩 ' + alive;
  const lw = ctx.measureText(leftText).width;
  ctx.textAlign = 'right';
  ctx.fillText(leftText, rx1 - 8, TOP_H / 2);
  ctx.textAlign = 'left';

  // 进度条
  const barX = PAD + 72;
  const barW = Math.max(30, rx1 - 8 - lw - 8 - barX);
  const barY = TOP_H / 2 - 3;
  roundRect(ctx, barX, barY, barW, 6, 3);
  ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fill();
  const pct = S.total ? (1 - alive / S.total) : 0;
  if (pct > 0.002) {
    const g2 = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    g2.addColorStop(0, '#4ade80'); g2.addColorStop(1, '#22d3ee');
    roundRect(ctx, barX, barY, Math.max(6, barW * pct), 6, 3);
    ctx.fillStyle = g2; ctx.fill();
  }
}

function drawAnnounce() {
  if (!annH) return;
  const y = TOP_H + 4;
  roundRect(ctx, PAD - 4, y, W - (PAD - 4) * 2, annH - 6, 9);
  ctx.fillStyle = 'rgba(255,209,102,.10)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.22)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.font = '11.5px sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  let txt = String(S.config.announce);
  while (ctx.measureText(txt).width > W - PAD * 2 - 20 && txt.length > 4) txt = txt.slice(0, -2);
  if (txt !== String(S.config.announce)) txt = txt.slice(0, -1) + '…';
  ctx.fillText(txt, PAD + 6, y + (annH - 6) / 2);
  addButton('announce', 0, y, W, annH - 6, false);
}

function drawTiles() {
  const now = Date.now();
  let maxLayer = 0;
  for (let i = 0; i < S.tiles.length; i++) {
    if (!S.tiles[i].removed && S.tiles[i].layer > maxLayer) maxLayer = S.tiles[i].layer;
  }
  for (let L = maxLayer; L >= 0; L--) {
    for (let j = 0; j < S.tiles.length; j++) {
      const tile = S.tiles[j];
      if (tile.removed || tile.layer !== L) continue;
      const pos = screenOf(tile);
      const free = isSelectable(tile);
      const s = card * (free ? 1 : 0.985);
      let shakeOff = 0;
      if (S.shake && S.shake.id === tile.id) {
        const sd = now - S.shake.t0;
        if (sd < 260) shakeOff = Math.sin(sd / 22) * 4 * (1 - sd / 260); else S.shake = null;
      }
      const x = pos.x + shakeOff - s / 2, y = pos.y - s / 2;
      if (cache[tile.type]) ctx.drawImage(cache[tile.type], x, y, s, s);
      else { roundRect(ctx, x, y, s, s, s * 0.17); ctx.fillStyle = '#3a4256'; ctx.fill(); }
      if (!free) {
        roundRect(ctx, x, y, s, s, s * 0.17);
        ctx.fillStyle = 'rgba(10,13,20,.58)'; ctx.fill();
      } else {
        roundRect(ctx, x + s * 0.04, y + s * 0.10, s, s, s * 0.17);
        ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill();
      }
    }
  }
}

function drawPiles() {
  if (!S.board || !S.board.piles) return;
  for (let p = 0; p < S.board.piles.length; p++) {
    const pile = S.board.piles[p];
    let visible = -1;
    for (let vi = 0; vi < pile.length; vi++) {
      if (!S.tiles[pile[vi]].removed) { visible = vi; break; }
    }
    for (let d = pile.length - 1; d >= 0; d--) {
      const tile = S.tiles[pile[d]];
      if (tile.removed) continue;
      const pos = screenOf(tile), s = card * 0.9, x = pos.x - s / 2, y = pos.y - s / 2;
      roundRect(ctx, x + 1, y + 3, s, s, s * 0.12); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill();
      roundRect(ctx, x, y, s, s, s * 0.12); ctx.fillStyle = '#dce7d9'; ctx.fill();
      ctx.strokeStyle = '#85949a'; ctx.lineWidth = Math.max(1.4, s * 0.055); ctx.stroke();
      if (d === visible || S.seeRandom) {
        if (cache[tile.type]) ctx.drawImage(cache[tile.type], x + 3, y + 3, s - 6, s - 6);
      } else {
        ctx.strokeStyle = 'rgba(53,81,103,.4)'; ctx.lineWidth = 1;
        for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x + s * .18, y + s * (.34 + k * .16)); ctx.lineTo(x + s * .82, y + s * (.34 + k * .16)); ctx.stroke(); }
        ctx.fillStyle = '#536b80'; ctx.font = 'bold ' + Math.max(10, s * .26) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('?', pos.x, pos.y); ctx.textAlign = 'left';
      }
    }
  }
}

function drawOutArea() {
  for (let i = 0; i < S.out.length; i++) {
    const tile = S.tiles[S.out[i].tileId], pos = screenOf(tile), s = card * 0.9;
    const x = pos.x - s / 2, y = pos.y - s / 2;
    roundRect(ctx, x + 1, y + 3, s, s, s * 0.12); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill();
    if (cache[tile.type]) ctx.drawImage(cache[tile.type], x, y, s, s);
  }
}

function drawSlotArea() {
  const now = Date.now();
  const totalW = SLOT_CAP * slotSize + (SLOT_CAP - 1) * slotGap;
  const x0 = W / 2 - totalW / 2, y0 = slotY - slotSize / 2;
  roundRect(ctx, x0 - 8, y0 - 8, totalW + 16, slotSize + 16, (slotSize + 16) * 0.28);
  ctx.fillStyle = 'rgba(255,255,255,.045)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 1; ctx.stroke();

  for (let i = 0; i < SLOT_CAP; i++) {
    roundRect(ctx, slotSlotX(i) - slotSize / 2, y0, slotSize, slotSize, slotSize * 0.2);
    ctx.fillStyle = 'rgba(255,255,255,.035)'; ctx.fill();
  }
  const shown = Math.min(S.slot.length, SLOT_CAP);
  for (let k = 0; k < shown; k++) {
    const it = S.slot[k];
    let tx = slotSlotX(k), ty = slotY, p = 1;
    const dt = now - it.t0;
    if (dt < 170) {
      const e = 1 - Math.pow(1 - dt / 170, 3);
      tx = it.x0 + (tx - it.x0) * e; ty = it.y0 + (ty - it.y0) * e;
      p = 1 + (1 - e) * 0.35;
    }
    const s = slotSize * (0.9 + 0.1 * p);
    if (cache[it.type]) ctx.drawImage(cache[it.type], tx - s / 2, ty - s / 2, s, s);
  }
}

function drawDock() {
  const ids = ['undo', 'out', 'shuffle'];
  const labels = ['撤回', '移出', '洗牌'];
  const nums = [S.props.undo, S.props.out, S.props.shuffle];
  const btnW = Math.min(104, (W - PAD * 2 - 20) / 3);
  const btnH = 40, gap = 10;
  const totalW = btnW * 3 + gap * 2;
  let x = W / 2 - totalW / 2;
  const y = H - SAFE_BOTTOM - 104;

  for (let i = 0; i < 3; i++) {
    x = W / 2 - totalW / 2 + (i % 3) * (btnW + gap);
    const rowY = y;
    const disabled = nums[i] <= 0 || S.status !== 'playing' || (ids[i] === 'undo' && !S.history.length);
    roundRect(ctx, x, rowY, btnW, btnH, 14);
    ctx.fillStyle = disabled ? 'rgba(255,255,255,.03)' : 'rgba(255,255,255,.06)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1; ctx.stroke();

    ctx.globalAlpha = disabled ? 0.35 : 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#dfe6f3'; ctx.font = 'bold 14px sans-serif';
    ctx.fillText(labels[i], x + btnW / 2 - 8, rowY + btnH / 2 + 0.5);

    const bs = 17, bx = x + btnW - bs - 7, byy = rowY + btnH / 2 - bs / 2;
    ctx.beginPath(); ctx.arc(bx + bs / 2, byy + bs / 2, bs / 2, 0, Math.PI * 2);
    ctx.fillStyle = disabled ? '#6b7280' : '#ffd166'; ctx.fill();
    ctx.fillStyle = disabled ? '#cfd6e4' : '#23262f';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(nums[i] === Infinity ? '∞' : String(nums[i]), bx + bs / 2, byy + bs / 2 + 0.5);
    ctx.globalAlpha = 1; ctx.textAlign = 'left';

    addButton(ids[i], x, rowY, btnW, btnH, disabled);
  }
}

function drawEffects() {
  const now = Date.now();
  for (let i = S.effects.length - 1; i >= 0; i--) {
    const e = S.effects[i];
    const dt = now - e.t0;
    if (dt < 0) continue;
    const k = dt / 380;
    if (k >= 1) { S.effects.splice(i, 1); continue; }
    const r = card * (0.5 + k * 1.3);
    ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(120,235,255,' + (0.55 * (1 - k)).toFixed(3) + ')';
    ctx.lineWidth = 3 * (1 - k) + 0.6; ctx.stroke();
  }
}

function drawOverlay() {
  ctx.fillStyle = 'rgba(8,10,16,.72)';
  ctx.fillRect(0, 0, W, H);

  const pw = Math.min(300, W - 56), ph = 250;
  const px = (W - pw) / 2, py = (H - ph) / 2 - 20;
  roundRect(ctx, px, py, pw, ph, 22);
  ctx.fillStyle = '#1a1f2d'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.10)'; ctx.lineWidth = 1; ctx.stroke();

  const win = S.status === 'win';
  const isLast = S.levelIndex >= S.levels.length - 1;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '38px sans-serif';
  ctx.fillText(win ? (isLast ? '🏆' : '🎉') : '😵', W / 2, py + 50);
  ctx.fillStyle = '#e9edf6'; ctx.font = 'bold 19px sans-serif';
  ctx.fillText(win ? (isLast ? '两关全通！' : ('第 ' + (S.levelIndex + 1) + ' 关通关')) : '槽位满了', W / 2, py + 92);

  ctx.fillStyle = '#9aa7c2'; ctx.font = '12.5px sans-serif';
  const dur = (S.winTime - S.startedAt) / 1000;
  let line1 = win ? ('用时 ' + dur.toFixed(1) + ' 秒') : ('还差 ' + (aliveCount() + S.slot.length) + ' 张没消');
  if (win && S.lastReport && S.lastReport.rank) {
    line1 += ' · 第 ' + S.lastReport.rank + ' 名' + (S.lastReport.isNewRecord ? ' · 新纪录' : '');
  }
  ctx.fillText(line1, W / 2, py + 120);
  ctx.fillStyle = '#6b7691'; ctx.font = '11.5px sans-serif';
  ctx.fillText(win ? '分享给朋友来挑战' : '同图案凑三张，槽位只有 7 格', W / 2, py + 142);

  const bw = pw - 48, bh = 44, bx = px + 24, by = py + 166;
  roundRect(ctx, bx, by, bw, bh, 14);
  const g = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
  g.addColorStop(0, '#ffd166'); g.addColorStop(1, '#ffb347');
  ctx.fillStyle = g; ctx.fill();
  ctx.fillStyle = '#16202e'; ctx.font = 'bold 15px sans-serif';
  ctx.fillText(win ? (isLast ? '从头再玩' : '下一关 →') : '再来一次', bx + bw / 2, by + bh / 2 + 1);
  addButton(win ? 'next' : 'retry', bx, by, bw, bh, false);

  ctx.fillStyle = '#7d8aa5'; ctx.font = '13px sans-serif';
  ctx.fillText(win ? (isLast ? '留在本关' : '重玩本关') : '从第 1 关重来', W / 2, py + 234);
  addButton(win ? (isLast ? 'retry' : 'retry') : 'first', px + 40, py + 220, pw - 80, 28, false);

  ctx.textAlign = 'left';
}

function drawRankPanel() {
  ctx.fillStyle = 'rgba(8,10,16,.78)';
  ctx.fillRect(0, 0, W, H);

  const pw = Math.min(320, W - 44), ph = Math.min(H * 0.72, 470);
  const px = (W - pw) / 2, py = (H - ph) / 2;
  roundRect(ctx, px, py, pw, ph, 20);
  ctx.fillStyle = '#1a1f2d'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.10)'; ctx.lineWidth = 1; ctx.stroke();

  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e9edf6'; ctx.font = 'bold 17px sans-serif';
  const cfg = S.levels[S.levelIndex];
  ctx.fillText('第 ' + (S.levelIndex + 1) + ' 关排行榜', W / 2, py + 30);

  const listTop = py + 58;
  const rowH = 30;
  ctx.textAlign = 'left';

  if (S.rankLoading) {
    ctx.fillStyle = '#6b7691'; ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('加载中…', W / 2, listTop + 40);
  } else if (!S.online) {
    ctx.fillStyle = '#6b7691'; ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('离线模式没有排行榜', W / 2, listTop + 40);
  } else if (!S.rankList.length) {
    ctx.fillStyle = '#6b7691'; ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('还没人通关，你可以是第一个', W / 2, listTop + 40);
  } else {
    S.rankList.forEach(function (it, i) {
      const y = listTop + i * rowH + rowH / 2;
      if (y > py + ph - 70) return;
      if (i % 2 === 0) {
        roundRect(ctx, px + 14, y - rowH / 2 + 2, pw - 28, rowH - 4, 8);
        ctx.fillStyle = 'rgba(255,255,255,.035)'; ctx.fill();
      }
      ctx.fillStyle = i === 0 ? '#ffd166' : (i === 1 ? '#cbd5e1' : (i === 2 ? '#d9a06b' : '#7d8aa5'));
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(String(it.rank), px + 24, y);
      ctx.fillStyle = '#dfe6f3'; ctx.font = '13px sans-serif';
      let nm = String(it.nickname || '');
      while (ctx.measureText(nm).width > pw - 150 && nm.length > 3) nm = nm.slice(0, -1);
      ctx.fillText(nm, px + 52, y);
      ctx.fillStyle = '#22d3ee'; ctx.textAlign = 'right';
      ctx.fillText((it.durationMs / 1000).toFixed(1) + 's', px + pw - 24, y);
      ctx.textAlign = 'left';
    });
  }

  const bh = 42, by = py + ph - bh - 18;
  roundRect(ctx, px + 24, by, pw - 48, bh, 13);
  ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#dfe6f3'; ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('关闭', W / 2, by + bh / 2 + 1);
  ctx.textAlign = 'left';
  addButton('rankClose', px + 24, by, pw - 48, bh, false);
}

function render() {
  buttons = [];
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);
  drawBg();

  if (!S.ready) {
    drawLoading();
    return;
  }

  drawTiles();
  drawPiles();
  drawOutArea();
  drawSlotArea();
  drawEffects();
  drawTopBar();
  drawAnnounce();
  drawDock();
  if (S.rankOpen) drawRankPanel();
  else if (S.status !== 'playing') drawOverlay();
}

function loop() {
  render();
  requestAnimationFrame(loop);
}

/* ---------------- 输入 ---------------- */
wx.onTouchStart(function (e) {
  if (!e.touches || !e.touches.length) return;
  const t = e.touches[0];
  onTouch(t.clientX, t.clientY);
});

/* ---------------- 分享 ---------------- */
if (wx.showShareMenu) wx.showShareMenu({ withShareTicket: false });
if (wx.onShareAppMessage) {
  wx.onShareAppMessage(function () {
    return {
      title: '第 ' + (S.levelIndex + 1) + ' 关过不去了，你来试试？',
      imageUrl: 'images/img05.jpg'
    };
  });
}

/* ---------------- 启动 ---------------- */
layout();
requestAnimationFrame(loop);

boot().then(function () {
  return loadImages();
}).then(function () {
  cacheSize = -1;
  layout();
  S.ready = true;
  startLevel(0);
});

/* ---------------- 调试出口 ---------------- */
if (typeof GameGlobal !== 'undefined') {
  GameGlobal.__sheep = {
    state: S,
    startLevel: startLevel,
    tap: onTouch,
    screenOf: screenOf,
    alive: aliveCount,
    buttons: function () { return buttons.slice(); },
    render: render,
    openRank: openRank,
    useOut: propOut,
    isFree: isSelectable,
    metrics: function () {
      const trayTop = slotY - slotSize / 2 - 8;
      const pileBottom = pileY + card * 0.45;
      return { card: card, cx: boardCx, cy: boardCy, W: W, H: H, dpr: DPR, pileY: pileY, trayTop: trayTop, pileTrayGap: trayTop - pileBottom };
    },
    imgLoaded: function () { let n = 0; for (let i = 0; i < images.length; i++) if (images[i]) n++; return n; },
    cacheReady: function () { return cacheReal; }
  };
}
