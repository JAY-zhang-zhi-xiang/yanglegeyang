/* 端到端测试：拉起真实服务 → 打全量 API → 关服务 */
'use strict';

const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

const PORT = 8799;
const BASE = 'http://127.0.0.1:' + PORT;
const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'sheep-test-'));
const ROOT = path.join(__dirname, '..');

let pass = 0, fail = 0;
const failures = [];

function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; failures.push(name + (extra ? ' → ' + JSON.stringify(extra) : '')); console.log('  ✗ ' + name + (extra ? ' → ' + JSON.stringify(extra) : '')); }
}

async function req(method, url, body, token) {
  const headers = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (token) headers['authorization'] = 'Bearer ' + token;
  const res = await fetch(BASE + url, {
    method, headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  let data = null;
  const text = await res.text();
  try { data = JSON.parse(text); } catch (e) { data = text; }
  return { status: res.status, data };
}

function waitReady(maxMs) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    (function poll() {
      fetch(BASE + '/api/healthz')
        .then(r => r.json())
        .then(j => { if (j.ok) resolve(); else throw new Error('not ok'); })
        .catch(() => {
          if (Date.now() - started > maxMs) return reject(new Error('服务启动超时'));
          setTimeout(poll, 120);
        });
    })();
  });
}

(async function main() {
  console.log('\n=== 启动服务 ===');
  const srv = spawn(process.execPath, [path.join(ROOT, 'server', 'index.js')], {
    env: Object.assign({}, process.env, {
      PORT: String(PORT), HOST: '127.0.0.1', DATA_DIR,
      ADMIN_USER: 'admin', ADMIN_PASS: 'admin123',
      JWT_SECRET: 'test-jwt', SIGN_SECRET: 'test-sign'
    }),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  const srvLog = [];
  srv.stdout.on('data', d => srvLog.push(String(d)));
  srv.stderr.on('data', d => srvLog.push(String(d)));

  try {
    await waitReady(15000);
    console.log('服务已就绪 →', BASE, '\n');

    /* ---------- 1. 健康检查 ---------- */
    console.log('【基础】');
    const h = await req('GET', '/api/healthz');
    ok('healthz 返回 200', h.status === 200 && h.data.ok === true, h.data);
    const nf = await req('GET', '/api/nope');
    ok('未知路由返回 404', nf.status === 404, nf.status);

    /* ---------- 2. 玩家端 bootstrap ---------- */
    console.log('\n【玩家端】');
    const device = 'e2etest' + Date.now().toString(36);
    const bs = await req('GET', '/api/game/bootstrap?device=' + device + '&platform=web');
    ok('bootstrap 成功', bs.status === 200 && bs.data.ok, bs.status);
    ok('下发 2 个关卡', bs.data.levels && bs.data.levels.length === 2, bs.data.levels && bs.data.levels.length);
    ok('下发 26 张素材', bs.data.assets && bs.data.assets.length === 26, bs.data.assets && bs.data.assets.length);
    ok('创建了玩家', !!bs.data.player && bs.data.player.total_wins === 0, bs.data.player);
    ok('关卡带签名', !!bs.data.levels[0].sig && bs.data.levels[0].sig.length > 8, bs.data.levels[0]);

    const badDev = await req('GET', '/api/game/bootstrap?device=a');
    ok('device 太短被拒', badDev.status === 400, badDev.status);

    /* ---------- 3. 开始关卡 ---------- */
    const lv = bs.data.levels[0];
    const st = await req('POST', '/api/game/start', { device, levelId: lv.id, platform: 'web' });
    ok('start 返回关卡与试算', st.status === 200 && st.data.preview && st.data.preview.solvable === true, st.data.preview);
    ok('试算出总牌数与最短用时', st.data.preview.total === lv.types * lv.per_type && st.data.preview.minDurationMs > 0, st.data.preview);

    /* ---------- 3.5 盘面隔离：每人一套，且不能互借 ---------- */
    console.log('\n【盘面隔离】');
    const otherDev = 'other' + Date.now().toString(36);
    const bsOther = await req('GET', '/api/game/bootstrap?device=' + otherDev);
    const lvOther = bsOther.data.levels[0];
    ok('不同玩家拿到不同 seed', lvOther.seed !== lv.seed, [lv.seed, lvOther.seed]);

    const bsAgain = await req('GET', '/api/game/bootstrap?device=' + device);
    ok('同一玩家当天盘面固定（重开刷不到）', bsAgain.data.levels[0].seed === lv.seed,
      [lv.seed, bsAgain.data.levels[0].seed]);

    const steal = await req('POST', '/api/game/finish', {
      device: otherDev, levelId: lv.id, sig: lv.sig, seed: lv.seed, result: 'win', durationMs: 60000
    });
    ok('拿别人的盘面签名上报被拒 403', steal.status === 403, steal.status);

    const noSeed = await req('POST', '/api/game/finish', {
      device, levelId: lv.id, sig: lv.sig, result: 'win', durationMs: 60000
    });
    ok('缺 seed 被拒 400', noSeed.status === 400, noSeed.status);

    /* ---------- 4. 上报成绩（含反作弊） ---------- */
    console.log('\n【上报与反作弊】');
    const forged = await req('POST', '/api/game/finish', {
      device, levelId: lv.id, sig: 'deadbeef', seed: lv.seed, result: 'win', durationMs: 60000
    });
    ok('伪造签名被拒 403', forged.status === 403, forged.status);

    const tooFast = await req('POST', '/api/game/finish', {
      device, levelId: lv.id, sig: lv.sig, seed: lv.seed, result: 'win', durationMs: 1000
    });
    ok('用时过短被拒 400', tooFast.status === 400, tooFast.status);

    const lose = await req('POST', '/api/game/finish', {
      device, levelId: lv.id, sig: lv.sig, seed: lv.seed, result: 'lose', durationMs: 50000, moves: 40
    });
    ok('失败记录可以上报', lose.status === 200, lose.status);

    const win1 = await req('POST', '/api/game/finish', {
      device, levelId: lv.id, sig: lv.sig, seed: lv.seed, result: 'win', durationMs: 60000, moves: 55
    });
    ok('通关上报成功', win1.status === 200 && win1.data.isNewRecord === true, win1.data);
    ok('返回排名', win1.data.rank >= 1, win1.data.rank);

    const win2 = await req('POST', '/api/game/finish', {
      device, levelId: lv.id, sig: lv.sig, seed: lv.seed, result: 'win', durationMs: 90000
    });
    ok('更慢的成绩不刷新纪录', win2.status === 200 && win2.data.isNewRecord === false, win2.data);
    ok('最佳成绩仍是最快那次', win2.data.best === 60000, win2.data.best);

    /* ---------- 5. 排行榜 ---------- */
    const lb = await req('GET', '/api/game/leaderboard?levelId=' + lv.id);
    ok('排行榜有数据', lb.status === 200 && lb.data.list.length >= 1, lb.data.list);
    ok('排行榜按用时升序', lb.data.list.length < 2 || lb.data.list[0].durationMs <= lb.data.list[1].durationMs);

    /* ---------- 6. 个人资料 ---------- */
    const prof = await req('GET', '/api/game/profile?device=' + device);
    ok('个人资料可查', prof.status === 200 && prof.data.player.total_wins >= 1, prof.data.player);
    ok('最近战绩有记录', prof.data.recent.length >= 3, prof.data.recent.length);

    /* ---------- 7. 管理端登录 ---------- */
    console.log('\n【管理端】');
    const badLogin = await req('POST', '/api/admin/login', { username: 'admin', password: 'wrong' });
    ok('错误密码被拒 401', badLogin.status === 401, badLogin.status);

    const login = await req('POST', '/api/admin/login', { username: 'admin', password: 'admin123' });
    ok('登录成功拿到 token', login.status === 200 && !!login.data.token, login.status);
    const token = login.data.token;

    const noAuth = await req('GET', '/api/admin/stats');
    ok('无 token 访问被拒 401', noAuth.status === 401, noAuth.status);

    const me = await req('GET', '/api/admin/me', undefined, token);
    ok('token 有效', me.status === 200 && me.data.username === 'admin', me.data);

    /* ---------- 8. 仪表盘 ---------- */
    const stats = await req('GET', '/api/admin/stats', undefined, token);
    ok('统计数据可用', stats.status === 200 && stats.data.players.total >= 1, stats.status);
    ok('统计到对局', stats.data.plays.total >= 3, stats.data.plays);
    ok('各关统计存在', stats.data.levels.length === 2, stats.data.levels.length);
    ok('通关率计算正确', stats.data.plays.winRate > 0, stats.data.plays.winRate);

    /* ---------- 9. 关卡 CRUD ---------- */
    const create = await req('POST', '/api/admin/levels', {
      name: '测试关 · 新', types: 8, per_type: 3, layers: 2, cols: 7, rows: 8, tension: 0.5
    }, token);
    ok('新建关卡成功', create.status === 200 && create.data.id > 0, create.data);
    ok('新建时自动试算可解', create.data.preview && create.data.preview.solvable === true, create.data.preview);
    const newId = create.data.id;

    const list = await req('GET', '/api/admin/levels', undefined, token);
    ok('关卡列表 3 条', list.data.list.length === 3, list.data.list.length);

    const upd = await req('PUT', '/api/admin/levels/' + newId, { name: '测试关 · 改名', enabled: 0 }, token);
    ok('修改关卡成功', upd.status === 200, upd.status);

    const bs2 = await req('GET', '/api/game/bootstrap?device=' + device);
    ok('停用后玩家端仍只有 2 关', bs2.data.levels.length === 2, bs2.data.levels.length);

    const badCfg = await req('POST', '/api/admin/levels', {
      name: '放不下的关', types: 26, per_type: 30, layers: 2, cols: 4, rows: 4
    }, token);
    ok('容量不足的参数被拒', badCfg.status === 400, badCfg.data && badCfg.data.error);

    const pv = await req('POST', '/api/admin/levels/preview', {
      types: 26, per_type: 6, layers: 6, cols: 7, rows: 8, tension: 0.7
    }, token);
    ok('试算接口返回可解性', pv.status === 200 && pv.data.solvable === true, pv.data);

    const seedRot = await req('POST', '/api/admin/levels/' + newId + '/seed', {}, token);
    ok('换种子成功', seedRot.status === 200 && seedRot.data.seed > 0, seedRot.data);

    const del = await req('DELETE', '/api/admin/levels/' + newId, undefined, token);
    ok('删除关卡成功', del.status === 200, del.status);

    /* ---------- 10. 素材 ---------- */
    const assets = await req('GET', '/api/admin/assets', undefined, token);
    ok('素材列表 26 张', assets.data.list.length === 26, assets.data.list.length);

    // 1x1 像素 PNG
    const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const up = await req('POST', '/api/admin/assets', { name: '测试图', dataUrl: png }, token);
    ok('上传素材成功', up.status === 200 && !!up.data.file, up.data);

    const badUp = await req('POST', '/api/admin/assets', { name: 'x', dataUrl: 'not-an-image' }, token);
    ok('非图片上传被拒', badUp.status === 400, badUp.status);

    const delAsset = await req('DELETE', '/api/admin/assets/' + up.data.id, undefined, token);
    ok('删除素材成功', delAsset.status === 200, delAsset.status);

    /* ---------- 11. 玩家 / 对局列表 ---------- */
    const players = await req('GET', '/api/admin/players?page=1&size=10', undefined, token);
    ok('玩家列表分页', players.status === 200 && players.data.total >= 1, players.data.total);

    const plays = await req('GET', '/api/admin/plays?page=1&size=10&result=win', undefined, token);
    ok('对局列表可筛选胜利', plays.status === 200 && plays.data.list.every(p => p.result === 'win'), plays.data.total);

    const adminLb = await req('GET', '/api/admin/leaderboard?levelId=' + lv.id, undefined, token);
    ok('管理端榜单可查', adminLb.status === 200 && adminLb.data.list.length >= 1, adminLb.data.list.length);

    /* ---------- 12. 配置 ---------- */
    const cfg0 = await req('GET', '/api/admin/config', undefined, token);
    ok('读取配置', cfg0.status === 200 && typeof cfg0.data.announce === 'string', cfg0.data);

    const cfg1 = await req('PUT', '/api/admin/config', { announce: '测试公告 123' }, token);
    ok('写入配置', cfg1.status === 200, cfg1.status);

    const bs3 = await req('GET', '/api/game/bootstrap?device=' + device);
    ok('配置下发给玩家端', bs3.data.config.announce === '测试公告 123', bs3.data.config.announce);

    const offLb = await req('PUT', '/api/admin/config', { leaderboard_enabled: false }, token);
    const lb2 = await req('GET', '/api/game/leaderboard?levelId=' + lv.id);
    ok('关闭榜单后玩家端拿不到', lb2.status === 200 && lb2.data.disabled === true, lb2.data);
    await req('PUT', '/api/admin/config', { leaderboard_enabled: true }, token);

    /* ---------- 13. 改密码 ---------- */
    const pw = await req('POST', '/api/admin/password', { oldPassword: 'admin123', newPassword: 'newpass123' }, token);
    ok('改密码成功', pw.status === 200, pw.status);
    const login2 = await req('POST', '/api/admin/login', { username: 'admin', password: 'newpass123' });
    ok('新密码可登录', login2.status === 200, login2.status);
    const login3 = await req('POST', '/api/admin/login', { username: 'admin', password: 'admin123' });
    ok('旧密码失效', login3.status === 401, login3.status);

    /* ---------- 14. 静态资源 ---------- */
    console.log('\n【静态资源】');
    const adminHtml = await fetch(BASE + '/admin/');
    ok('管理端首页 200', adminHtml.status === 200, adminHtml.status);
    const gameHtml = await fetch(BASE + '/');
    ok('游戏首页 200', gameHtml.status === 200, gameHtml.status);
    const img = await fetch(BASE + '/img/img01.jpg');
    ok('牌面图片 200', img.status === 200 && img.headers.get('content-type').includes('image'), img.status);
    const trav = await fetch(BASE + '/../package.json');
    ok('目录穿越被挡', trav.status === 404 || trav.status === 403, trav.status);

  } catch (e) {
    fail++;
    failures.push('异常: ' + e.message);
    console.error('\n[异常]', e.message);
    console.error(srvLog.join(''));
  } finally {
    srv.kill();
    await new Promise(r => setTimeout(r, 200));
    try { fs.rmSync(DATA_DIR, { recursive: true, force: true }); } catch (e) {}
  }

  console.log('\n═══════════════════════════════════');
  console.log('  通过 ' + pass + ' / ' + (pass + fail));
  if (fail) {
    console.log('  失败：');
    failures.forEach(f => console.log('   - ' + f));
    console.log('  服务日志尾部：');
    console.log(srvLog.join('').split('\n').slice(-15).join('\n'));
  }
  console.log('═══════════════════════════════════\n');
  process.exit(fail ? 1 : 0);
})();

