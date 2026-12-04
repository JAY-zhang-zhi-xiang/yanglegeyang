/* 管理端 UI 联调：headless Chrome 里真登录 + 遍历所有视图 */
'use strict';

const { spawn, execFileSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

const PORT = 8803;
const BASE = 'http://127.0.0.1:' + PORT;
const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'sheep-admin-test-'));
const ROOT = path.join(__dirname, '..');
const TEST_PAGE = path.join(ROOT, 'admin', '_e2e.html');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const PAGE = [
  '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body style="background:#111;color:#eee;font:12px monospace">',
  '<pre id="log">running…</pre>',
  '<iframe id="f" src="/admin/" style="width:1100px;height:700px;border:0"></iframe>',
  '<script>',
  'var out = [];',
  'function log(s){ out.push(s); document.getElementById("log").textContent = out.join("\\n"); }',
  'var f = document.getElementById("f"), win, doc, errs = [];',
  'f.onload = function () {',
  '  win = f.contentWindow; doc = win.document;',
  '  win.addEventListener("error", function(e){ errs.push(e.message); });',
  '  setTimeout(login, 400);',
  '};',
  'function login(){',
  '  try {',
  '    var u = doc.getElementById("lgUser"), p = doc.getElementById("lgPass");',
  '    log("login_form=" + (!!u && !!p));',
  '    u.value = "admin"; p.value = "definitely-wrong";',
  '    doc.getElementById("lgBtn").click();',
  '    setTimeout(function(){',
  '      log("wrongpass_msg=" + doc.getElementById("lgErr").textContent);',
  '      log("still_on_login=" + (doc.getElementById("login").style.display !== "none"));',
  '      doc.getElementById("lgPass").value = "admin123";',
  '      doc.getElementById("lgBtn").click();',
  '      setTimeout(afterLogin, 1400);',
  '    }, 900);',
  '  } catch (e) { log("EXC: " + e.message); done(); }',
  '}',
  'function afterLogin(){',
  '  var app = doc.getElementById("app");',
  '  log("app_on=" + (app && app.classList.contains("on")));',
  '  log("whoname=" + doc.getElementById("whoName").textContent);',
  '  var cards = doc.querySelectorAll("#main .card").length;',
  '  log("dash_cards=" + cards);',
  '  log("dash_tables=" + doc.querySelectorAll("#main table").length);',
  '  log("dash_bars=" + doc.querySelectorAll("#main .bars .b").length);',
  '  next("levels", 1);',
  '}',
  'var views = [',
  '  ["levels", function(){ return doc.querySelectorAll("#main tbody tr").length; }, "level_rows"],',
  '  ["assets", function(){ return doc.querySelectorAll("#main .asset").length; }, "asset_tiles"],',
  '  ["rank",   function(){ return doc.querySelectorAll("#main table").length; }, "rank_table"],',
  '  ["players",function(){ return doc.querySelectorAll("#main tbody tr").length; }, "player_rows"],',
  '  ["plays",  function(){ return doc.querySelectorAll("#main tbody tr").length; }, "play_rows"],',
  '  ["config", function(){ return doc.querySelectorAll("#main textarea").length; }, "cfg_textarea"]',
  '];',
  'function next(view, i){',
  '  var btn = doc.querySelector(\'aside button[data-view="\' + view + \'"]\');',
  '  if (!btn) { log("miss_nav_" + view); return finishViews(); }',
  '  btn.click();',
  '  setTimeout(function(){',
  '    var row = views.filter(function(v){ return v[0] === view; })[0];',
  '    var n = 0;',
  '    try { n = row ? row[1]() : 0; } catch(e){ n = -1; }',
  '    log(row[2] + "=" + n);',
  '    var html = doc.getElementById("main").innerHTML;',
  '    log("err_" + view + "=" + (/加载失败|加载中/.test(html) ? "YES" : "no"));',
  '    var idx = views.map(function(v){ return v[0]; }).indexOf(view);',
  '    if (idx + 1 < views.length) next(views[idx + 1][0]); else finishViews();',
  '  }, 700);',
  '}',
  'function finishViews(){',
  '  log("jserrors=" + (errs.length ? errs.join(";") : "none"));',
  '  log("JSOK");',
  '  done();',
  '}',
  'function done(){ log("DONE"); }',
  '</scr' + 'ipt></body></html>'
].join('\n');

let pass = 0, fail = 0;
const failures = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; failures.push(name); console.log('  ✗ ' + name + (extra !== undefined ? ' → ' + JSON.stringify(extra) : '')); }
}

(async function main() {
  const srv = spawn(process.execPath, [path.join(ROOT, 'server', 'index.js')], {
    env: Object.assign({}, process.env, {
      PORT: String(PORT), HOST: '127.0.0.1', DATA_DIR,
      ADMIN_USER: 'admin', ADMIN_PASS: 'admin123',
      JWT_SECRET: 'a1', SIGN_SECRET: 'a2'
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

  // 造点数据，让各视图都有内容
  const dev = 'admintest' + Date.now().toString(36);
  const bs = await fetch(BASE + '/api/game/bootstrap?device=' + dev).then(r => r.json());
  const lv = bs.levels[0];
  await fetch(BASE + '/api/game/finish', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ device: dev, levelId: lv.id, sig: lv.sig, seed: lv.seed, result: 'win', durationMs: 45000, moves: 60 })
  });

  fs.writeFileSync(TEST_PAGE, PAGE, 'utf8');

  try {
    console.log('=== headless Chrome 打开管理后台 ===');
    let dom = '';
    try {
      dom = execFileSync(CHROME, [
        '--headless=new', '--disable-gpu', '--no-sandbox',
        '--window-size=1200,900', '--virtual-time-budget=25000',
        '--dump-dom', BASE + '/admin/_e2e.html'
      ], { encoding: 'utf8', timeout: 90000, maxBuffer: 8 * 1024 * 1024 });
    } catch (e) {
      dom = String(e.stdout || '') + String(e.stderr || '');
    }

    const m = /<pre id="log">([\s\S]*?)<\/pre>/.exec(dom);
    const text = m ? m[1] : '';
    console.log('\n【页面输出】');
    console.log(text.split('\n').map(l => '  ' + l).join('\n'));

    const get = (k) => {
      const mm = new RegExp('^' + k + '=(.*)$', 'm').exec(text);
      return mm ? mm[1].trim() : null;
    };

    console.log('\n【断言】');
    ok('登录表单渲染', get('login_form') === 'true');
    ok('错密码提示"账号或密码错误"', /账号或密码错误/.test(String(get('wrongpass_msg'))), get('wrongpass_msg'));
    ok('错密码不会被说成未登录', !/未登录/.test(String(get('wrongpass_msg'))), get('wrongpass_msg'));
    ok('错密码后仍停在登录页', get('still_on_login') === 'true', get('still_on_login'));
    ok('登录成功进入后台', get('app_on') === 'true', get('app_on'));
    ok('显示管理员名', get('whoname') === 'admin', get('whoname'));
    ok('仪表盘有数据卡片', parseInt(get('dash_cards'), 10) >= 4, get('dash_cards'));
    ok('仪表盘有表格', parseInt(get('dash_tables'), 10) >= 1, get('dash_tables'));
    ok('近 7 天趋势图有柱子', parseInt(get('dash_bars'), 10) >= 1, get('dash_bars'));
    ok('关卡管理列出 2 关', parseInt(get('level_rows'), 10) === 2, get('level_rows'));
    ok('素材管理显示 26 张', parseInt(get('asset_tiles'), 10) === 26, get('asset_tiles'));
    ok('排行榜视图有表格', parseInt(get('rank_table'), 10) >= 1, get('rank_table'));
    ok('玩家列表有数据', parseInt(get('player_rows'), 10) >= 1, get('player_rows'));
    ok('对局列表有数据', parseInt(get('play_rows'), 10) >= 1, get('play_rows'));
    ok('设置页有配置表单', parseInt(get('cfg_textarea'), 10) >= 1, get('cfg_textarea'));
    ok('所有视图无加载失败', !Object.keys({ levels: 1, assets: 1, rank: 1, players: 1, plays: 1, config: 1 })
      .some(v => get('err_' + v) === 'YES'), [
        get('err_levels'), get('err_assets'), get('err_rank'), get('err_players'), get('err_plays'), get('err_config')
      ]);
    ok('页面无 JS 异常', get('jserrors') === 'none', get('jserrors'));
    ok('跑完全程', /JSOK/.test(text));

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
  }

  console.log('\n═══════════════════════════════════');
  console.log('  通过 ' + pass + ' / ' + (pass + fail));
  if (fail) { console.log('  失败：'); failures.forEach(f => console.log('   - ' + f)); }
  console.log('═══════════════════════════════════\n');
  process.exit(fail ? 1 : 0);
})();
