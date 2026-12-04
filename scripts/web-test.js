/* 网页端联调测试：真后端 + headless Chrome，验证加载/通关/上报/排行榜 */
'use strict';

const { spawn, execFileSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

const PORT = 8802;
const BASE = 'http://127.0.0.1:' + PORT;
const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'sheep-web-test-'));
const CHROME_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'sheep-chrome-test-'));
const ROOT = path.join(__dirname, '..');
const TEST_PAGE = path.join(ROOT, 'web', '_e2e.html');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const HARNESS = [
  '<!DOCTYPE html><html><head><meta charset="utf-8"><title>e2e</title></head>',
  '<body style="background:#111;color:#eee;font:13px monospace">',
  '<pre id="log">running…</pre>',
  '<iframe id="f" src="/" style="width:420px;height:880px;border:0"></iframe>',
  '<script>',
  'var out = [];',
  'function log(s){ out.push(s); document.getElementById("log").textContent = out.join("\\n"); }',
  'var f = { contentWindow: window };',
  'var w = f.contentWindow, t0 = Date.now();',
  '  (function poll() {',
  '    var g = w.__sheep;',
  '    if (g && g.state.levels.length && g.state.tiles.length) {',
  '      try {',
  '      var home = !w.document.getElementById("homeScreen").hidden;',
  '      w.document.getElementById("homeSettings").click();',
  '      var settingsOpen = !w.document.getElementById("settingsOverlay").classList.contains("hidden");',
  '      var settingsPanel = w.document.querySelector("#settingsOverlay .panel");',
  '      var settingsTitle = settingsPanel.querySelector("h2");',
  '      var panelRect = settingsPanel.getBoundingClientRect(), titleRect = settingsTitle.getBoundingClientRect();',
  '      var plaqueStyle = w.getComputedStyle(settingsPanel, "::before");',
  '      var plaqueCenter = panelRect.top + parseFloat(plaqueStyle.top) + parseFloat(plaqueStyle.height) / 2;',
  '      var settingsTitleOffset = Math.abs((titleRect.top + titleRect.height / 2) - plaqueCenter);',
  '      var sound = w.document.getElementById("soundToggle"), motion = w.document.getElementById("motionToggle");',
  '      sound.click(); sound.click(); motion.click(); motion.click();',
  '      w.document.getElementById("settingsClose").click();',
  '      w.document.getElementById("btnStart").click();',
  '      w.document.getElementById("btnPause").click();',
  '      var paused = g.state.status === "paused";',
  '      w.document.getElementById("btnResume").click();',
  '      return setTimeout(function () { run(w, home, settingsOpen, paused, settingsTitleOffset); }, 0);',
  '      } catch (e) { log("EXCEPTION: " + e.message); return done(); }',
  '    }',
  '    if (Date.now() - t0 > 30000) { log("BOOTERROR=" + (w.__bootError || "none")); log("TIMEOUT"); return done(); }',
  '    setTimeout(poll, 100);',
  '  })();',
  'function done(){ log("DONE"); }',
  'function run(w, homeShown, settingsOpen, paused, settingsTitleOffset) {',
  '  try {',
  '    var g = w.__sheep, S = g.state;',
  '    log("home=" + homeShown);',
  '    log("started=" + (S.status === "playing"));',
  '    log("settings=" + settingsOpen);',
  '    log("settingstitleoffset=" + settingsTitleOffset.toFixed(2));',
  '    log("paused=" + paused);',
  '    log("online=" + S.online);',
  '    log("levels=" + S.levels.length);',
  '    log("tiles=" + S.tiles.length);',
  '    log("levname=" + S.levels[0].name);',
  '    var propButtons = Array.prototype.slice.call(w.document.querySelectorAll(".dock button"));',
  '    log("propbuttons=" + propButtons.length);',
  '    log("propnames=" + propButtons.map(function(btn){ return Array.prototype.filter.call(btn.childNodes, function(node){ return node.nodeType === 3; }).map(function(node){ return node.textContent.trim(); }).join(""); }).join(","));',
  '    log("proplimits=" + [S.props.undo, S.props.out, S.props.shuffle].join(","));',
  '    var undoPile = S.tiles[S.board.piles[0][0]], undoAlive = g.alive(), undoPos = g.screenOf(undoPile);',
  '    g.onTap(undoPos.x, undoPos.y);',
  '    w.document.getElementById("btnUndo").click();',
  '    log("pileundo=" + (!undoPile.removed && g.alive() === undoAlive && S.slot.length === 0 && S.props.undo === 0));',
  '    g.startLevel(0);',
  '    S.slot = [0,1,2,3].map(function(type, i){ return { type:type, tileId:S.tiles[i].id, t0:0, x0:0, y0:0 }; });',
  '    g.useOut();',
  '    log("outmoved=" + S.out.length);',
  '    log("outslotleft=" + S.slot.length);',
  '    log("outseparate=" + S.out.every(function(item){ return S.tiles[item.tileId].removed && S.tiles[item.tileId].outIndex >= 0; }));',
  '    g.startLevel(0);',
  '    S.slot = [0,1,2,3,4,5].map(function(type, i){ return { type:type, tileId:S.tiles[i].id, t0:0, x0:0, y0:0 }; });',
  '    var fullTile = S.tiles[6]; fullTile.type = 5; fullTile.removed = true; fullTile.outIndex = 0;',
  '    S.out = [{ type:5, tileId:fullTile.id }];',
  '    var fullPos = g.screenOf(fullTile); g.onTap(fullPos.x, fullPos.y);',
  '    log("fullstatus=" + S.status);',
  '    g.startLevel(0);',
  '    var layout = g.metrics();',
  '    var levelOneCard = layout.card;',
  '    g.startLevel(1);',
  '    var levelTwoCard = g.metrics().card;',
  '    log("cardratio=" + (levelOneCard / levelTwoCard).toFixed(3));',
  '    g.startLevel(0);',
  '    layout = g.metrics();',
  '    log("piletraygap=" + layout.pileTrayGap.toFixed(2));',
  '    var coveredPile = S.tiles.find(function(t){ return t.pile != null && !t.removed && !w.SheepCore.isFree(t, S.tiles, S.blockers); });',
  '    var exposedBoard = S.tiles.find(function(t){ return t.pile == null && !t.removed && w.SheepCore.isFree(t, S.tiles, S.blockers); });',
  '    var oldX = exposedBoard.x, oldY = exposedBoard.y, coveredPos = g.screenOf(coveredPile);',
  '    exposedBoard.x = (coveredPos.x - layout.cx) / layout.card; exposedBoard.y = (coveredPos.y - layout.cy) / layout.card;',
  '    log("pilecoverblocked=" + !g.isFree(exposedBoard));',
  '    exposedBoard.x = oldX; exposedBoard.y = oldY;',
  '    g.startLevel(0);',
  '    try {',
    '      var canvas = w.document.getElementById("cv"), u = canvas.toDataURL("image/png");',
    '      var pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data, colors = {};',
    '      var stepX = Math.max(1, Math.floor(canvas.width / 32)), stepY = Math.max(1, Math.floor(canvas.height / 32));',
    '      for (var py = 0; py < canvas.height; py += stepY) for (var px = 0; px < canvas.width; px += stepX) { var pi = (py * canvas.width + px) * 4; colors[pixels[pi] + "," + pixels[pi + 1] + "," + pixels[pi + 2]] = true; }',
    '      log("canvasbytes=" + Math.round(u.length * 0.75));',
    '      log("canvascolors=" + Object.keys(colors).length);',
  '    } catch (e) { log("canvastainted=" + e.name); }',
  '    log("free=" + S.tiles.filter(function(t){ return !t.removed && g.isFree(t); }).length);',
  '    var cnt = {};',
  '    S.tiles.forEach(function(t){ cnt[t.type] = (cnt[t.type]||0)+1; });',
  '    var bad = Object.keys(cnt).filter(function(k){ return cnt[k] % 3 !== 0; });',
  '    log("triples=" + (bad.length ? "FAIL" : "OK"));',
  '    var seq = S.board.seq.slice(), taps = 0, maxSlot = 0, blocked = 0;',
  '    for (var k = 0; k < seq.length; k++) {',
  '      var t = S.tiles[seq[k]];',
  '      if (t.removed) continue;',
  '      if (!g.isFree(t)) { blocked++; continue; }',
  '      var p = g.screenOf(t);',
  '      g.onTap(p.x, p.y);',
  '      taps++;',
  '      if (S.slot.length > maxSlot) maxSlot = S.slot.length;',
  '      if (S.status !== "playing") break;',
  '    }',
  '    log("taps=" + taps);',
  '    log("blocked=" + blocked);',
  '    log("maxslot=" + maxSlot);',
  '    log("status=" + S.status);',
  '    var ov = w.document.getElementById("overlay");',
  '    log("overlayshown=" + !ov.classList.contains("hidden"));',
  '    log("hudlv=" + w.document.getElementById("lvNum").textContent);',
  '    log("hudleft=" + w.document.getElementById("leftNum").textContent);',
  '    g.startLevel(1);',
  '    var seq2 = S.board.seq.slice();',
  '    for (var q = 0; q < seq2.length; q++) {',
  '      var t2 = S.tiles[seq2[q]];',
  '      if (t2.removed || !g.isFree(t2)) continue;',
  '      var p2 = g.screenOf(t2); g.onTap(p2.x, p2.y);',
  '      if (S.status !== "playing") break;',
  '    }',
  '    var rewardOverlay = w.document.getElementById("rewardOverlay");',
  '    var rewardCards = w.document.querySelectorAll("#rewardGrid .reward-card");',
  '    log("finalstatus=" + S.status);',
  '    log("rewardshown=" + !rewardOverlay.classList.contains("hidden"));',
  '    log("rewardcards=" + rewardCards.length);',
  '    return setTimeout(function () {',
  '      try {',
  '        log("rewardimages=" + Array.prototype.filter.call(rewardCards, function(card){ var img = card.querySelector("img"); return img && img.complete && img.naturalWidth > 0; }).length);',
  '        if (rewardCards[0]) rewardCards[0].click();',
  '        log("rewardselected=" + !w.document.getElementById("rewardConfirm").disabled);',
  '        w.document.getElementById("rewardConfirm").click();',
  '        var collection = JSON.parse(w.localStorage.getItem("dong-loong-collection") || "[]");',
  '        log("rewardstored=" + collection.length);',
  '        log("JSOK"); done();',
  '      } catch (e) { log("EXCEPTION: " + e.message); done(); }',
  '    }, 500);',
  '  } catch (e) {',
  '    log("EXCEPTION: " + e.message);',
  '    done();',
  '  }',
  '}',
  '</scr' + 'ipt></body></html>'
].join('\n');

const runnerMatch = /<script>([\s\S]*?)<\/script>/.exec(HARNESS);
if (!runnerMatch) throw new Error('e2e runner script missing');
const PAGE = fs.readFileSync(path.join(ROOT, 'web', 'index.html'), 'utf8')
  .replace('<script src="core.js"></script>', '<script>window.__SHEEP_TEST_SKIP_ASSETS__ = true;</script>\n<script src="core.js"></script>')
  .replace('</body>',
  '<pre id="log">running…</pre>\n' +
  '<script>' + runnerMatch[1] + '</script>\n</body>'
  );

let pass = 0, fail = 0;
const failures = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; failures.push(name); console.log('  ✗ ' + name + (extra !== undefined ? ' → ' + JSON.stringify(extra) : '')); }
}

(async function main() {
  console.log('\n=== 启动后端 ===');
  const srv = spawn(process.execPath, [path.join(ROOT, 'server', 'index.js')], {
    env: Object.assign({}, process.env, {
      PORT: String(PORT), HOST: '127.0.0.1', DATA_DIR,
      ADMIN_USER: 'admin', ADMIN_PASS: 'admin123',
      JWT_SECRET: 'w1', SIGN_SECRET: 'w2', MIN_MS_PER_TILE: '0'
    }),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  const logs = [];
  srv.stdout.on('data', d => logs.push(String(d)));
  srv.stderr.on('data', d => logs.push(String(d)));

  for (let i = 0; i < 100; i++) {
    try { const r = await fetch(BASE + '/api/healthz'); if (r.ok) break; } catch (e) {}
    await new Promise(r => setTimeout(r, 120));
  }

  fs.writeFileSync(TEST_PAGE, PAGE, 'utf8');

  try {
    console.log('=== headless Chrome 打开游戏 ===');
    let dom = '';
    try {
      dom = execFileSync(CHROME, [
        '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', '--disable-extensions',
        '--user-data-dir=' + CHROME_DIR,
        '--window-size=460,920', '--virtual-time-budget=40000',
        '--dump-dom', BASE + '/_e2e.html'
      ], { encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
    } catch (e) {
      dom = String(e.stdout || '') + String(e.stderr || '');
    }

    const m = /<pre id="log">([\s\S]*?)<\/pre>/.exec(dom);
    const text = m ? m[1] : '';
    console.log('\n【页面输出】');
    console.log(text.split('\n').map(l => '  ' + l).join('\n'));
    if (text === 'running…' && logs.length) console.log('\n【服务日志】\n' + logs.join(''));

    const get = (k) => {
      const mm = new RegExp('^' + k + '=(.*)$', 'm').exec(text);
      return mm ? mm[1].trim() : null;
    };

    console.log('\n【断言】');
    ok('首次进入显示首页', get('home') === 'true', get('home'));
    ok('首页设置可打开', get('settings') === 'true', get('settings'));
    ok('设置标题完成光学对齐', parseFloat(get('settingstitleoffset')) <= 5, get('settingstitleoffset'));
    ok('点击开始后进入关卡', get('started') === 'true', get('started'));
    ok('暂停后可继续', get('paused') === 'true', get('paused'));
    ok('页面无异常', !/EXCEPTION/.test(text), text.slice(0, 200));
    ok('连上后端', get('online') === 'true', get('online'));
    ok('拉到 2 个关卡', get('levels') === '2', get('levels'));
    ok('关卡名来自后端', /关/.test(String(get('levname'))), get('levname'));
    ok('只展示需求规定的 3 个道具', get('propbuttons') === '3', get('propbuttons'));
    ok('道具为撤回、移出、洗牌', get('propnames') === '撤回,移出,洗牌', get('propnames'));
    ok('每种道具每局最多 1 次', get('proplimits') === '1,1,1', get('proplimits'));
    ok('暗牌堆明牌可以撤回', get('pileundo') === 'true', get('pileundo'));
    ok('移出道具一次最多移出三张', get('outmoved') === '3' && get('outslotleft') === '1', [get('outmoved'), get('outslotleft')]);
    ok('移出的牌进入独立暂存区', get('outseparate') === 'true', get('outseparate'));
    ok('第七格占满后立即失败', get('fullstatus') === 'lose', get('fullstatus'));
    ok('两关牌面尺寸保持一致', Math.abs(parseFloat(get('cardratio')) - 1) <= 0.01, get('cardratio'));
    ok('暗牌堆与槽位托盘保持间距', parseFloat(get('piletraygap')) >= 10, get('piletraygap'));
    ok('暗牌背面遮住的主牌不可选', get('pilecoverblocked') === 'true', get('pilecoverblocked'));
    const cb = parseInt(get('canvasbytes'), 10);
    ok('画布内容非空', cb > 5000, cb);
    ok('开局有可点牌', parseInt(get('free'), 10) > 0, get('free'));
    ok('图案都是三张一组', get('triples') === 'OK', get('triples'));
    ok('按解法序列通关', get('status') === 'win', get('status'));
    ok('无被挡住的步骤', get('blocked') === '0', get('blocked'));
    ok('可解路径不会占满 7 格', parseInt(get('maxslot'), 10) < 7, get('maxslot'));
    ok('结算弹层已显示', get('overlayshown') === 'true', get('overlayshown'));
    ok('HUD 关卡正确', get('hudlv') === '1', get('hudlv'));
    ok('HUD 剩余为 0', get('hudleft') === '0', get('hudleft'));
    ok('最终关进入奖励选择', get('finalstatus') === 'reward', get('finalstatus'));
    ok('奖励弹层已显示', get('rewardshown') === 'true', get('rewardshown'));
    ok('随机展示 3 个东小龙', get('rewardcards') === '3', get('rewardcards'));
    ok('三张奖励图片加载成功', get('rewardimages') === '3', get('rewardimages'));
    ok('可选择一个奖励', get('rewardselected') === 'true', get('rewardselected'));
    ok('奖励已加入本地收藏', parseInt(get('rewardstored'), 10) >= 1, get('rewardstored'));
    ok('页面跑完无报错', /JSOK/.test(text));

  } catch (e) {
    fail++;
    failures.push('异常: ' + e.message);
    console.error(e.stack);
    console.error(logs.join('').split('\n').slice(-10).join('\n'));
  } finally {
    try { fs.unlinkSync(TEST_PAGE); } catch (e) {}
    srv.kill();
    await new Promise(r => setTimeout(r, 200));
    try { fs.rmSync(DATA_DIR, { recursive: true, force: true }); } catch (e) {}
    try { fs.rmSync(CHROME_DIR, { recursive: true, force: true }); } catch (e) {}
  }

  console.log('\n═══════════════════════════════════');
  console.log('  通过 ' + pass + ' / ' + (pass + fail));
  if (fail) { console.log('  失败：'); failures.forEach(f => console.log('   - ' + f)); }
  console.log('═══════════════════════════════════\n');
  process.exit(fail ? 1 : 0);
})();
