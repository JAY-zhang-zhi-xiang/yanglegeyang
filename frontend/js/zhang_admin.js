/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

(function () {
  'use strict';

  var zhang_state = { zhang_view: 'dashboard', zhang_page: 1, zhang_keyword: '', zhang_editing: null };
  var zhang_labels = { levels: '关卡', cards: '职业牌', announcements: '公告' };
  var zhang_fields = {
    levels: [
      ['zhang_name', '关卡名称', 'text'], ['zhang_summary', '摘要', 'text'], ['zhang_description', '详细说明', 'textarea'],
      ['zhang_difficulty', '难度 easy/normal/hard/expert', 'text'], ['zhang_types', '图案种类', 'number'], ['zhang_per_type', '每种张数', 'number'],
      ['zhang_layers', '层数', 'number'], ['zhang_cols', '列数', 'number'], ['zhang_rows', '行数', 'number'], ['zhang_tension', '张力', 'number'],
      ['zhang_cover_image', '封面路径', 'text'], ['zhang_enabled', '启用 1/0', 'number'], ['zhang_sort_order', '排序', 'number']
    ],
    cards: [
      ['zhang_name', '名称', 'text'], ['zhang_category', '分类', 'text'], ['zhang_image', '图片路径', 'text'],
      ['zhang_description', '说明', 'textarea'], ['zhang_enabled', '启用 1/0', 'number']
    ],
    announcements: [
      ['zhang_title', '标题', 'text'], ['zhang_content', '内容', 'textarea'], ['zhang_status', '状态 draft/published/archived', 'text'],
      ['zhang_publish_at', '发布时间', 'datetime-local']
    ]
  };

  function zhang_show_login(zhang_message) {
    document.getElementById('zhang_admin_login').hidden = false;
    document.getElementById('zhang_admin_app').hidden = true;
    document.getElementById('zhang_admin_login_status').textContent = zhang_message || '';
  }

  function zhang_show_app() {
    document.getElementById('zhang_admin_login').hidden = true;
    document.getElementById('zhang_admin_app').hidden = false;
    zhang_render_view();
  }

  function zhang_logout() {
    localStorage.removeItem(window.zhang_app.tokenKey);
    localStorage.removeItem(window.zhang_app.userKey);
    zhang_show_login('已退出登录');
  }

  async function zhang_check_admin() {
    var zhang_user = window.zhang_app.getUser();
    if (!zhang_user || zhang_user.zhang_role !== 'admin' || !localStorage.getItem(window.zhang_app.tokenKey)) {
      zhang_show_login('');
      return;
    }
    try {
      var zhang_data = await window.zhang_api.request('/auth/me');
      if (zhang_data.zhang_user.zhang_role !== 'admin') throw new Error('当前账号不是管理员');
      zhang_show_app();
    } catch (zhang_error) {
      zhang_logout();
    }
  }

  async function zhang_render_dashboard() {
    var zhang_content = document.getElementById('zhang_admin_content');
    zhang_content.innerHTML = '<h1>仪表盘</h1><p>正在加载真实统计数据...</p>';
    try {
      var zhang_data = await window.zhang_api.request('/admin/stats');
      var zhang_max = Math.max.apply(null, zhang_data.zhang_daily.map(function (zhang_day) { return zhang_day.zhang_count; }).concat([1]));
      zhang_content.innerHTML = '<div class="zhang_admin_toolbar"><div><p class="zhang_eyebrow">实时数据</p><h1>仪表盘</h1></div><a class="zhang_button zhang_button_secondary" href="index.html">查看前台</a></div>' +
        '<div class="zhang_stats"><article class="zhang_stat"><span>注册玩家</span><strong>' + zhang_data.zhang_users + '</strong></article>' +
        '<article class="zhang_stat"><span>累计对局</span><strong>' + zhang_data.zhang_plays + '</strong></article>' +
        '<article class="zhang_stat"><span>通关率</span><strong>' + zhang_data.zhang_win_rate + '%</strong></article>' +
        '<article class="zhang_stat"><span>上线关卡</span><strong>' + zhang_data.zhang_levels + '</strong></article></div>' +
        '<h2>近七天对局趋势</h2><div class="zhang_chart" aria-label="近七天对局柱状图">' +
        (zhang_data.zhang_daily.length ? zhang_data.zhang_daily.map(function (zhang_day) {
          var zhang_height = Math.max(4, Math.round(zhang_day.zhang_count / zhang_max * 180));
          return '<div class="zhang_chart_column"><div class="zhang_chart_bar" style="height:' + zhang_height + 'px" title="' + zhang_day.zhang_count + ' 局"></div><span>' + window.zhang_app.escapeHtml(String(zhang_day.zhang_date).slice(5, 10)) + '</span></div>';
        }).join('') : '<p>暂无对局数据</p>') + '</div>';
    } catch (zhang_error) {
      zhang_content.innerHTML = '<h1>仪表盘</h1><p class="zhang_status_error">' + window.zhang_app.escapeHtml(zhang_error.message) + '</p>';
    }
  }

  function zhang_table_headers(zhang_entity) {
    if (zhang_entity === 'levels') return ['ID', '名称', '难度', '图案', '层数', '启用'];
    if (zhang_entity === 'cards') return ['ID', '名称', '分类', '图片', '启用', '说明'];
    return ['ID', '标题', '状态', '发布时间', '创建时间', '内容'];
  }

  function zhang_table_cells(zhang_entity, zhang_item) {
    if (zhang_entity === 'levels') return [zhang_item.zhang_id, zhang_item.zhang_name, zhang_item.zhang_difficulty, zhang_item.zhang_types, zhang_item.zhang_layers, zhang_item.zhang_enabled ? '是' : '否'];
    if (zhang_entity === 'cards') return [zhang_item.zhang_id, zhang_item.zhang_name, zhang_item.zhang_category, zhang_item.zhang_image, zhang_item.zhang_enabled ? '是' : '否', zhang_item.zhang_description];
    return [zhang_item.zhang_id, zhang_item.zhang_title, zhang_item.zhang_status, zhang_item.zhang_publish_at || '-', zhang_item.zhang_created_at, zhang_item.zhang_content];
  }

  async function zhang_render_entity() {
    var zhang_entity = zhang_state.zhang_view;
    var zhang_content = document.getElementById('zhang_admin_content');
    zhang_content.innerHTML = '<h1>' + zhang_labels[zhang_entity] + '管理</h1><p>正在加载...</p>';
    try {
      var zhang_query = '?zhang_page=' + zhang_state.zhang_page + '&zhang_size=8&zhang_keyword=' + encodeURIComponent(zhang_state.zhang_keyword);
      var zhang_data = await window.zhang_api.request('/admin/' + zhang_entity + zhang_query);
      var zhang_headers = zhang_table_headers(zhang_entity);
      zhang_content.innerHTML = '<div class="zhang_admin_toolbar"><div><p class="zhang_eyebrow">完整 CRUD · 搜索 · 分页</p><h1>' + zhang_labels[zhang_entity] + '管理</h1></div><button class="zhang_button" id="zhang_add_item">新增' + zhang_labels[zhang_entity] + '</button></div>' +
        '<form class="zhang_admin_toolbar" id="zhang_admin_search"><input class="zhang_input" id="zhang_admin_keyword" value="' + window.zhang_app.escapeHtml(zhang_state.zhang_keyword) + '" placeholder="搜索' + zhang_labels[zhang_entity] + '"><button class="zhang_button zhang_button_secondary">搜索</button></form>' +
        '<div class="zhang_table_wrap"><table class="zhang_table"><thead><tr>' + zhang_headers.map(function (zhang_header) { return '<th>' + zhang_header + '</th>'; }).join('') + '<th>操作</th></tr></thead><tbody>' +
        zhang_data.zhang_list.map(function (zhang_item) {
          return '<tr>' + zhang_table_cells(zhang_entity, zhang_item).map(function (zhang_cell) { return '<td>' + window.zhang_app.escapeHtml(zhang_cell) + '</td>'; }).join('') +
            '<td><div class="zhang_table_actions"><button class="zhang_icon_button" type="button" data-zhang-edit="' + zhang_item.zhang_id + '" title="编辑">编辑</button><button class="zhang_icon_button" type="button" data-zhang-delete="' + zhang_item.zhang_id + '" title="删除">删除</button></div></td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="zhang_status">共 ' + zhang_data.zhang_total + ' 条，第 ' + zhang_data.zhang_page + ' 页。</p>' +
        '<div class="zhang_pagination"><button type="button" id="zhang_prev_page">上一页</button><button type="button" id="zhang_next_page">下一页</button></div>';
      document.getElementById('zhang_add_item').onclick = function () { zhang_open_form(null); };
      document.getElementById('zhang_admin_search').onsubmit = function (zhang_event) { zhang_event.preventDefault(); zhang_state.zhang_keyword = document.getElementById('zhang_admin_keyword').value.trim(); zhang_state.zhang_page = 1; zhang_render_entity(); };
      document.getElementById('zhang_prev_page').onclick = function () { if (zhang_state.zhang_page > 1) { zhang_state.zhang_page--; zhang_render_entity(); } };
      document.getElementById('zhang_next_page').onclick = function () { if (zhang_state.zhang_page * zhang_data.zhang_size < zhang_data.zhang_total) { zhang_state.zhang_page++; zhang_render_entity(); } };
      document.querySelectorAll('[data-zhang-edit]').forEach(function (zhang_button) { zhang_button.onclick = function () { zhang_open_form(zhang_data.zhang_list.find(function (zhang_item) { return String(zhang_item.zhang_id) === zhang_button.getAttribute('data-zhang-edit'); })); }; });
      document.querySelectorAll('[data-zhang-delete]').forEach(function (zhang_button) { zhang_button.onclick = function () { zhang_delete_item(zhang_button.getAttribute('data-zhang-delete')); }; });
    } catch (zhang_error) {
      zhang_content.innerHTML = '<h1>' + zhang_labels[zhang_entity] + '管理</h1><p class="zhang_status_error">' + window.zhang_app.escapeHtml(zhang_error.message) + '</p>';
    }
  }

  function zhang_open_form(zhang_item) {
    zhang_state.zhang_editing = zhang_item;
    var zhang_entity = zhang_state.zhang_view;
    var zhang_form = document.getElementById('zhang_admin_form');
    zhang_form.innerHTML = '<h2>' + (zhang_item ? '编辑' : '新增') + zhang_labels[zhang_entity] + '</h2>' +
      zhang_fields[zhang_entity].map(function (zhang_field) {
        var zhang_value = zhang_item && zhang_item[zhang_field[0]] != null ? zhang_item[zhang_field[0]] : '';
        var zhang_control = zhang_field[2] === 'textarea'
          ? '<textarea class="zhang_input" id="' + zhang_field[0] + '" rows="4">' + window.zhang_app.escapeHtml(zhang_value) + '</textarea>'
          : '<input class="zhang_input" id="' + zhang_field[0] + '" type="' + zhang_field[2] + '" value="' + window.zhang_app.escapeHtml(zhang_value) + '">';
        return '<div class="zhang_field"><label for="' + zhang_field[0] + '">' + zhang_field[1] + '</label>' + zhang_control + '</div>';
      }).join('') + '<p class="zhang_status" id="zhang_admin_form_status"></p><div class="zhang_dialog_actions"><button type="button" class="zhang_button zhang_button_secondary" id="zhang_cancel_form">取消</button><button class="zhang_button" type="submit">保存</button></div>';
    document.getElementById('zhang_cancel_form').onclick = function () { document.getElementById('zhang_admin_dialog').close(); };
    zhang_form.onsubmit = zhang_save_item;
    document.getElementById('zhang_admin_dialog').showModal();
  }

  async function zhang_save_item(zhang_event) {
    zhang_event.preventDefault();
    var zhang_entity = zhang_state.zhang_view;
    var zhang_body = {};
    zhang_fields[zhang_entity].forEach(function (zhang_field) {
      var zhang_element = document.getElementById(zhang_field[0]);
      var zhang_value = zhang_element.value;
      if (zhang_field[2] === 'number' && zhang_value !== '') zhang_value = Number(zhang_value);
      if (zhang_value !== '') zhang_body[zhang_field[0]] = zhang_value;
    });
    var zhang_path = '/admin/' + zhang_entity + (zhang_state.zhang_editing ? '/' + zhang_state.zhang_editing.zhang_id : '');
    try {
      await window.zhang_api.request(zhang_path, { method: zhang_state.zhang_editing ? 'PUT' : 'POST', body: zhang_body });
      document.getElementById('zhang_admin_dialog').close();
      zhang_render_entity();
    } catch (zhang_error) {
      document.getElementById('zhang_admin_form_status').textContent = zhang_error.message;
      document.getElementById('zhang_admin_form_status').classList.add('zhang_status_error');
    }
  }

  async function zhang_delete_item(zhang_id) {
    if (!confirm('确定删除这条记录吗？')) return;
    try {
      await window.zhang_api.request('/admin/' + zhang_state.zhang_view + '/' + zhang_id, { method: 'DELETE' });
      zhang_render_entity();
    } catch (zhang_error) {
      alert(zhang_error.message);
    }
  }

  function zhang_render_view() {
    document.querySelectorAll('[data-zhang-view]').forEach(function (zhang_button) {
      zhang_button.setAttribute('aria-current', zhang_button.getAttribute('data-zhang-view') === zhang_state.zhang_view ? 'page' : 'false');
    });
    if (zhang_state.zhang_view === 'dashboard') zhang_render_dashboard(); else zhang_render_entity();
  }

  document.getElementById('zhang_admin_login_form').addEventListener('submit', async function (zhang_event) {
    zhang_event.preventDefault();
    try {
      var zhang_data = await window.zhang_api.request('/auth/login', { method: 'POST', body: {
        zhang_username: document.getElementById('zhang_admin_username').value.trim(),
        zhang_password: document.getElementById('zhang_admin_password').value
      }});
      if (zhang_data.zhang_user.zhang_role !== 'admin') throw new Error('该账号没有管理权限');
      localStorage.setItem(window.zhang_app.tokenKey, zhang_data.zhang_token);
      localStorage.setItem(window.zhang_app.userKey, JSON.stringify(zhang_data.zhang_user));
      zhang_show_app();
    } catch (zhang_error) {
      zhang_show_login(zhang_error.message);
    }
  });

  document.querySelectorAll('[data-zhang-view]').forEach(function (zhang_button) {
    zhang_button.addEventListener('click', function () {
      zhang_state.zhang_view = zhang_button.getAttribute('data-zhang-view');
      zhang_state.zhang_page = 1;
      zhang_state.zhang_keyword = '';
      zhang_render_view();
    });
  });
  document.getElementById('zhang_admin_logout').onclick = zhang_logout;
  zhang_check_admin();
})();
