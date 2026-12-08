/*
 * 姓名：张志翔 | 学号：24002060419
 * 日期：2026-12-08 | 开发模型：GPT-5 Codex
 */

'use strict';

const zhang_app = require('../backend/app');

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
    zhang_assert(zhang_result.zhang_payload.data.zhang_total >= 8, '关卡表至少有 8 条测试数据');
    zhang_assert(zhang_result.zhang_payload.data.zhang_list.length === 6, '关卡列表分页生效');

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

    for (const zhang_category of ['new', 'hot', 'official', 'intro']) {
      zhang_result = await zhang_json(zhang_base, '/api/community?zhang_category=' + zhang_category);
      zhang_assert(zhang_result.zhang_payload.code === 0, '社区 ' + zhang_category + ' 分类读取数据库成功');
    }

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

    zhang_result = await zhang_json(zhang_base, '/api/admin/stats', zhang_options('GET', null, zhang_token));
    zhang_assert(zhang_result.zhang_payload.data.zhang_daily instanceof Array, '仪表盘统计来自真实接口');

    const zhang_stamp = Date.now();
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
  process.exit(zhang_failed ? 1 : 0);
}

zhang_run().catch(function (zhang_error) {
  console.error('课程版接口测试失败', zhang_error);
  process.exitCode = 1;
});
