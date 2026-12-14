/*
 * 姓名：张志翔 | 学号：24002060419
 * 日期：2026-12-08 | 开发模型：GPT-5 Codex
 */

'use strict';

const zhang_app = require('../backend/app');
const { zhang_pool } = require('../backend/config/zhang_db');

let zhang_passed = 0;
let zhang_failed = 0;

function zhang_assert(zhang_condition, zhang_message) {
  if (zhang_condition) {
    zhang_passed += 1;
    console.log('  ✓ ' + zhang_message);
    return;
  }
  zhang_failed += 1;
  console.error('  ✗ ' + zhang_message);
}

async function zhang_json(zhang_base, zhang_path, zhang_options) {
  const zhang_response = await fetch(zhang_base + zhang_path, zhang_options);
  const zhang_payload = await zhang_response.json();
  return { zhang_response, zhang_payload };
}

function zhang_options(zhang_method, zhang_body, zhang_token) {
  const zhang_headers = { 'Content-Type': 'application/json' };
  if (zhang_token) zhang_headers.Authorization = 'Bearer ' + zhang_token;
  return {
    method: zhang_method,
    headers: zhang_headers,
    body: zhang_body == null ? undefined : JSON.stringify(zhang_body)
  };
}

async function zhang_run() {
  const zhang_server = zhang_app.listen(0, '127.0.0.1');
  await new Promise(function (zhang_resolve) {
    zhang_server.once('listening', zhang_resolve);
  });
  const zhang_port = zhang_server.address().port;
  const zhang_base = 'http://127.0.0.1:' + zhang_port;

  try {
    console.log('\n【课程版接口】');
    let zhang_result = await zhang_json(zhang_base, '/api/health');
    zhang_assert(zhang_result.zhang_response.status === 200, 'MySQL 健康检查返回 200');
    zhang_assert(zhang_result.zhang_payload.code === 0, '健康检查使用统一响应格式');

    zhang_result = await zhang_json(zhang_base, '/api/levels?zhang_page=1&zhang_size=6');
    zhang_assert(zhang_result.zhang_payload.code === 0, '关卡列表接口成功');
    zhang_assert(zhang_result.zhang_payload.data.zhang_total === 2, '关卡表严格保留两关');
    zhang_assert(
      zhang_result.zhang_payload.data.zhang_list.length === Math.min(6, zhang_result.zhang_payload.data.zhang_total),
      '关卡列表分页生效'
    );

    zhang_result = await zhang_json(zhang_base, '/api/levels?zhang_keyword=职业');
    zhang_assert(zhang_result.zhang_payload.data.zhang_list.every(function (zhang_item) {
      return zhang_item.zhang_name.includes('职业') || zhang_item.zhang_summary.includes('职业');
    }), '关卡关键词搜索生效');

    zhang_result = await zhang_json(zhang_base, '/api/levels?zhang_difficulty=expert');
    zhang_assert(zhang_result.zhang_payload.data.zhang_list.every(function (zhang_item) {
      return zhang_item.zhang_difficulty === 'expert';
    }), '关卡难度筛选生效');

    zhang_result = await zhang_json(zhang_base, '/api/levels/1');
    zhang_assert(zhang_result.zhang_payload.data.zhang_level.zhang_description.length > 0, 'URL 参数详情接口返回完整说明');

    const zhang_legacy_level_page = await fetch(zhang_base + '/list.html', { redirect: 'manual' });
    zhang_assert(
      zhang_legacy_level_page.status === 302 && zhang_legacy_level_page.headers.get('location') === '/game.html',
      '已删除的关卡页面重定向到游戏页'
    );

    zhang_result = await zhang_json(
      zhang_base,
      '/api/game/bootstrap?device=course_test_device&platform=web&nickname=课程测试玩家'
    );
    zhang_assert(
      zhang_result.zhang_response.status === 200 && zhang_result.zhang_payload.levels.length === 2,
      '游戏页从课程后端严格加载两关'
    );
    zhang_assert(
      zhang_result.zhang_payload.levels[0].types === 3 && zhang_result.zhang_payload.levels[0].per_type === 3 &&
      zhang_result.zhang_payload.levels[1].types === 15 && zhang_result.zhang_payload.levels[1].per_type === 6 &&
      zhang_result.zhang_payload.levels[1].layers === 5 && zhang_result.zhang_payload.levels[1].tension === 0.25,
      '第二关保持 90 张五层终局难度'
    );
    zhang_result = await zhang_json(zhang_base, '/api/game/start', zhang_options('POST', { device: 'course_test_device', levelId: 3 }));
    zhang_assert(zhang_result.zhang_response.status === 404, '第三关无法直接启动');

    zhang_result = await zhang_json(zhang_base, '/api/game/leaderboard?levelId=1&limit=20');
    zhang_assert(
      zhang_result.zhang_response.status === 200 && Array.isArray(zhang_result.zhang_payload.list),
      '游戏排行榜接口可用'
    );

    let zhang_community_play_id = 0;
    for (const zhang_category of ['new', 'hot', 'official', 'intro']) {
      zhang_result = await zhang_json(zhang_base, '/api/community?zhang_category=' + zhang_category);
      zhang_assert(zhang_result.zhang_payload.code === 0, '社区 ' + zhang_category + ' 分类读取数据库成功');
      if (zhang_category === 'new' && zhang_result.zhang_payload.data.zhang_items.length) {
        zhang_community_play_id = Number(zhang_result.zhang_payload.data.zhang_items[0].zhang_id);
        const zhang_post = zhang_result.zhang_payload.data.zhang_items[0];
        zhang_assert(Number.isInteger(zhang_post.zhang_like_count) && Number.isInteger(zhang_post.zhang_comment_count) && zhang_post.zhang_is_liked === false,
          '社区动态互动数与访客点赞状态来自 MySQL');
      }
    }
    zhang_result = await zhang_json(zhang_base, '/api/community/' + zhang_community_play_id + '/comments');
    zhang_assert(zhang_result.zhang_payload.code === 0 && Number.isInteger(zhang_result.zhang_payload.data.zhang_total), '社区评论列表公开读取');
    zhang_result = await zhang_json(zhang_base, '/api/community/999999999/comments');
    zhang_assert(zhang_result.zhang_response.status === 404, '不存在的社区动态评论返回 404');
    const zhang_login_script = await (await fetch(zhang_base + '/js/zhang_auth_page.js')).text();
    zhang_assert(
      zhang_login_script.includes('zhang_login_return_target') && zhang_login_script.includes("zhang_target.pathname === '/community.html'") && zhang_login_script.includes("return 'profile.html'"),
      '社区点赞登录后返回原社区页，且返回地址限制为本站社区路径'
    );
    let zhang_community_page = await fetch(zhang_base + '/community.html');
    const zhang_community_markup = await zhang_community_page.text();
    zhang_assert(zhang_community_page.status === 200 && zhang_community_markup.includes('zhang_comment_dialog'), '社区页包含实际评论弹层与本地互动资源入口');
    zhang_community_page = await fetch(zhang_base + '/js/zhang_community.js?v=20261213-3');
    const zhang_community_script = await zhang_community_page.text();
    zhang_assert(zhang_community_script.includes('/api/community/') && zhang_community_script.includes('zhang_toggle_like') && zhang_community_script.includes('zhang_open_comments'), '社区前端脚本连接点赞、评论接口');
    zhang_assert(!zhang_community_script.includes("document.querySelector('[data-zhang-open-tab=\"official\"]')"), '社区初始化不绑定已移除的官方快捷按钮');
    for (const zhang_icon of ['zhang_like.svg', 'zhang_comment.svg', 'zhang_share.svg']) {
      zhang_assert((await fetch(zhang_base + '/images/community/' + zhang_icon)).status === 200, 'iconfont 本地图标 ' + zhang_icon + ' 可访问');
    }
    zhang_result = await zhang_json(zhang_base, '/api/community/' + zhang_community_play_id + '/like', zhang_options('POST', {}));
    zhang_assert(zhang_result.zhang_response.status === 401, '未登录用户不能点赞');
    zhang_result = await zhang_json(zhang_base, '/api/community/' + zhang_community_play_id + '/comments', zhang_options('POST', { zhang_content: '访客评论' }));
    zhang_assert(zhang_result.zhang_response.status === 401, '未登录用户不能发表评论');

    zhang_result = await zhang_json(zhang_base, '/api/admin/stats');
    zhang_assert(zhang_result.zhang_response.status === 401, '未登录访问管理统计接口被拦截');
    zhang_assert(zhang_result.zhang_payload.code !== 0, '鉴权失败仍使用统一响应格式');

    const zhang_admin_password = process.env.ZHANG_TEST_ADMIN_PASSWORD || 'Admin123456';
    zhang_result = await zhang_json(zhang_base, '/api/auth/login', zhang_options('POST', {
      zhang_username: 'admin',
      zhang_password: zhang_admin_password
    }));
    zhang_assert(zhang_result.zhang_payload.code === 0, '管理员可以登录课程后台');
    const zhang_token = zhang_result.zhang_payload.data.zhang_token;

    let zhang_player_result = await zhang_json(zhang_base, '/api/auth/login', zhang_options('POST', {
      zhang_username: 'player01',
      zhang_password: 'Zhang123456'
    }));
    zhang_assert(zhang_player_result.zhang_payload.code === 0, '普通玩家可以登录社区互动');
    const zhang_player_token = zhang_player_result.zhang_payload.data.zhang_token;
    let zhang_temporary_comment_id = 0;
    try {
      zhang_result = await zhang_json(zhang_base, '/api/community/' + zhang_community_play_id + '/like', zhang_options('POST', {}, zhang_player_token));
      zhang_assert(zhang_result.zhang_payload.code === 0 && Boolean(zhang_result.zhang_payload.data.zhang_is_liked), '登录用户点赞后写入 MySQL');
      zhang_result = await zhang_json(zhang_base, '/api/community?zhang_category=new', zhang_options('GET', null, zhang_player_token));
      zhang_assert(zhang_result.zhang_payload.data.zhang_items.some(zhang_item => Number(zhang_item.zhang_id) === zhang_community_play_id && zhang_item.zhang_is_liked), '点赞状态回读并按当前账号区分');
      zhang_result = await zhang_json(zhang_base, '/api/community/' + zhang_community_play_id + '/like', zhang_options('POST', {}, zhang_player_token));
      zhang_assert(zhang_result.zhang_payload.code === 0 && !Boolean(zhang_result.zhang_payload.data.zhang_is_liked), '重复点击可取消点赞且数量回减');

      zhang_result = await zhang_json(zhang_base, '/api/community/' + zhang_community_play_id + '/comments', zhang_options('POST', {
        zhang_content: '<课程互动测试 ' + Date.now() + '>'
      }, zhang_player_token));
      zhang_temporary_comment_id = Number(zhang_result.zhang_payload.data.zhang_comment_id || 0);
      zhang_assert(zhang_result.zhang_payload.code === 0 && zhang_temporary_comment_id > 0, '登录用户发表评论并保存到 MySQL');
      zhang_result = await zhang_json(zhang_base, '/api/community/' + zhang_community_play_id + '/comments');
      zhang_assert(zhang_result.zhang_payload.data.zhang_list.some(zhang_item => Number(zhang_item.zhang_id) === zhang_temporary_comment_id), '评论列表可读取刚保存的记录');
      zhang_result = await zhang_json(zhang_base, '/api/community/' + zhang_community_play_id + '/comments', zhang_options('POST', {
        zhang_content: '   '
      }, zhang_player_token));
      zhang_assert(zhang_result.zhang_response.status === 400, '空评论被拒绝');
    } finally {
      if (zhang_temporary_comment_id) {
        await zhang_pool.query('DELETE FROM zhang_community_comments WHERE zhang_id = ?', [zhang_temporary_comment_id]);
      }
      if (zhang_player_result.zhang_payload.code === 0) {
        await zhang_pool.query('DELETE FROM zhang_community_likes WHERE zhang_play_id = ? AND zhang_user_id = ?', [zhang_community_play_id, zhang_player_result.zhang_payload.data.zhang_user.zhang_id]);
      }
    }

    zhang_result = await zhang_json(zhang_base, '/api/admin/stats', zhang_options('GET', null, zhang_token));
    zhang_assert(zhang_result.zhang_payload.data.zhang_daily instanceof Array, '仪表盘统计来自真实接口');

    const zhang_stamp = Date.now();

    console.log('\n【新增前台页面与内容接口】');
    for (const zhang_page of ['announcements.html', 'announcement.html', 'album.html']) {
      const zhang_page_response = await fetch(zhang_base + '/' + zhang_page);
      zhang_assert(zhang_page_response.status === 200 && (await zhang_page_response.text()).includes('zhang_discover.js'), zhang_page + ' 可访问并加载页面逻辑');
    }
    zhang_result = await zhang_json(zhang_base, '/api/announcements?zhang_size=2');
    const zhang_notices = zhang_result.zhang_payload.data.zhang_list;
    zhang_assert(zhang_notices.length === 2 && zhang_result.zhang_payload.data.zhang_total >= 2, '公告列表返回数据库内容与分页总数');
    zhang_result = await zhang_json(zhang_base, '/api/announcements?zhang_size=2&zhang_page=2');
    zhang_assert(zhang_result.zhang_payload.data.zhang_list.every(zhang_item => !zhang_notices.some(zhang_notice => zhang_notice.zhang_id === zhang_item.zhang_id)), '公告第二页不重复第一页');
    zhang_result = await zhang_json(zhang_base, '/api/announcements/' + zhang_notices[0].zhang_id);
    zhang_assert(zhang_result.zhang_payload.data.zhang_item.zhang_title === zhang_notices[0].zhang_title && zhang_result.zhang_payload.data.zhang_item.zhang_content === zhang_notices[0].zhang_content, '公告 ID 详情与列表记录一致');
    zhang_result = await zhang_json(zhang_base, '/api/announcements?zhang_keyword=' + encodeURIComponent(zhang_notices[0].zhang_title));
    zhang_assert(zhang_result.zhang_payload.data.zhang_list.some(zhang_item => zhang_item.zhang_id === zhang_notices[0].zhang_id), '公告关键词搜索命中真实记录');
    zhang_result = await zhang_json(zhang_base, '/api/announcements?zhang_keyword=missing_' + zhang_stamp);
    zhang_assert(zhang_result.zhang_payload.data.zhang_total === 0 && zhang_result.zhang_payload.data.zhang_list.length === 0, '公告搜索无结果返回空列表');
    zhang_result = await zhang_json(zhang_base, '/api/announcements/999999999');
    zhang_assert(zhang_result.zhang_response.status === 404, '不存在的公告返回 404');
    zhang_result = await zhang_json(zhang_base, '/api/announcements/invalid');
    zhang_assert(zhang_result.zhang_response.status === 400, '非法公告编号返回 400');
    zhang_result = await zhang_json(zhang_base, '/api/announcements?zhang_page=1.5');
    zhang_assert(zhang_result.zhang_response.status === 400, '非法分页被拒绝');
    zhang_result = await zhang_json(zhang_base, '/api/cards?zhang_size=2');
    const zhang_cards = zhang_result.zhang_payload.data.zhang_list;
    zhang_assert(zhang_cards.length === 2 && zhang_result.zhang_payload.data.zhang_categories.length > 0, '图鉴返回卡牌、分类与分页');
    zhang_result = await zhang_json(zhang_base, '/api/cards?zhang_category=' + encodeURIComponent(zhang_cards[0].zhang_category));
    zhang_assert(zhang_result.zhang_payload.data.zhang_list.length > 0 && zhang_result.zhang_payload.data.zhang_list.every(zhang_item => zhang_item.zhang_category === zhang_cards[0].zhang_category), '图鉴分类筛选生效');
    zhang_result = await zhang_json(zhang_base, '/api/cards?zhang_keyword=' + encodeURIComponent(zhang_cards[0].zhang_name));
    zhang_assert(zhang_result.zhang_payload.data.zhang_list.some(zhang_item => zhang_item.zhang_id === zhang_cards[0].zhang_id), '图鉴关键词搜索生效');
    const zhang_created = [];
    const zhang_samples = {
      levels: {
        zhang_name: '自动测试关卡' + zhang_stamp,
        zhang_summary: '用于验证课程后台 CRUD 的临时关卡。',
        zhang_description: '自动测试结束后删除。',
        zhang_difficulty: 'easy',
        zhang_types: 3,
        zhang_per_type: 3,
        zhang_layers: 1,
        zhang_cols: 3,
        zhang_rows: 3,
        zhang_tension: 0.75,
        zhang_cover_image: 'images/cards/img01.jpg',
        zhang_enabled: 0,
        zhang_sort_order: 99
      },
      cards: {
        zhang_name: '自动测试职业牌' + zhang_stamp,
        zhang_category: '测试',
        zhang_image: 'images/rewards/medic.jpg',
        zhang_description: '用于验证课程后台 CRUD 的临时职业牌。',
        zhang_enabled: 0
      },
      announcements: {
        zhang_title: '自动测试公告' + zhang_stamp,
        zhang_content: '用于验证课程后台 CRUD 的临时公告。',
        zhang_status: 'draft'
      }
    };

    try {
      for (const zhang_entity of Object.keys(zhang_samples)) {
        zhang_result = await zhang_json(
          zhang_base,
          '/api/admin/' + zhang_entity,
          zhang_options('POST', zhang_samples[zhang_entity], zhang_token)
        );
        const zhang_item = zhang_result.zhang_payload.data.zhang_item;
        zhang_assert(zhang_result.zhang_payload.code === 0 && zhang_item.zhang_id, zhang_entity + ' 新增成功');
        zhang_created.push({ zhang_entity, zhang_id: zhang_item.zhang_id });

        if (zhang_entity === 'announcements') {
          zhang_result = await zhang_json(zhang_base, '/api/announcements/' + zhang_item.zhang_id);
          zhang_assert(zhang_result.zhang_response.status === 404, '草稿公告不能通过公开详情读取');
          zhang_result = await zhang_json(zhang_base, '/api/announcements?zhang_keyword=' + zhang_stamp);
          zhang_assert(zhang_result.zhang_payload.data.zhang_total === 0, '草稿公告不出现在前台搜索');
          await zhang_json(zhang_base, '/api/admin/announcements/' + zhang_item.zhang_id, zhang_options('PUT', { zhang_status: 'published' }, zhang_token));
          zhang_result = await zhang_json(zhang_base, '/api/announcements/' + zhang_item.zhang_id);
          zhang_assert(zhang_result.zhang_response.status === 200, '后台发布公告后前台详情立即可读');
        }
        if (zhang_entity === 'cards') {
          zhang_result = await zhang_json(zhang_base, '/api/cards?zhang_keyword=' + zhang_stamp);
          zhang_assert(zhang_result.zhang_payload.data.zhang_total === 0, '停用卡牌不出现在前台图鉴');
          await zhang_json(zhang_base, '/api/admin/cards/' + zhang_item.zhang_id, zhang_options('PUT', { zhang_enabled: 1 }, zhang_token));
          zhang_result = await zhang_json(zhang_base, '/api/cards?zhang_keyword=' + zhang_stamp);
          zhang_assert(zhang_result.zhang_payload.data.zhang_list.some(zhang_card => zhang_card.zhang_id === zhang_item.zhang_id), '后台启用卡牌后前台图鉴立即可读');
        }

        zhang_result = await zhang_json(
          zhang_base,
          '/api/admin/' + zhang_entity + '?zhang_page=1&zhang_size=8&zhang_keyword=' + zhang_stamp,
          zhang_options('GET', null, zhang_token)
        );
        zhang_assert(zhang_result.zhang_payload.data.zhang_total === 1, zhang_entity + ' 搜索与分页成功');

        const zhang_update = zhang_entity === 'announcements'
          ? { zhang_content: '自动测试已完成修改验证。' }
          : { zhang_description: '自动测试已完成修改验证。' };
        zhang_result = await zhang_json(
          zhang_base,
          '/api/admin/' + zhang_entity + '/' + zhang_item.zhang_id,
          zhang_options('PUT', zhang_update, zhang_token)
        );
        zhang_assert(zhang_result.zhang_payload.code === 0, zhang_entity + ' 修改成功');
      }
    } finally {
      for (const zhang_item of zhang_created.reverse()) {
        zhang_result = await zhang_json(
          zhang_base,
          '/api/admin/' + zhang_item.zhang_entity + '/' + zhang_item.zhang_id,
          zhang_options('DELETE', null, zhang_token)
        );
        zhang_assert(zhang_result.zhang_payload.code === 0, zhang_item.zhang_entity + ' 删除成功');
      }
    }

    zhang_result = await zhang_json(zhang_base, '/api/not-exist');
    zhang_assert(zhang_result.zhang_response.status === 404, '未知课程接口返回 404');
  } finally {
    await new Promise(function (zhang_resolve, zhang_reject) {
      zhang_server.close(function (zhang_error) {
        if (zhang_error) zhang_reject(zhang_error);
        else zhang_resolve();
      });
    });
  }

  console.log('\n课程版接口测试：通过 ' + zhang_passed + '，失败 ' + zhang_failed);
  await zhang_pool.end();
  process.exit(zhang_failed ? 1 : 0);
}

zhang_run().catch(function (zhang_error) {
  console.error('课程版接口测试失败', zhang_error);
  process.exitCode = 1;
});
