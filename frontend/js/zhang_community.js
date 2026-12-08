/*
 * 姓名：张志翔 | 学号：24002060419
 * 日期：2026-12-07 | 开发模型：GPT-5 Codex
 */

(function () {
  'use strict';

  var zhang_cache = {};
  var zhang_summary = document.getElementById('zhang_circle_summary');

  function zhang_escape(zhang_value) {
    return String(zhang_value == null ? '' : zhang_value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function zhang_format_date(zhang_value) {
    if (!zhang_value) return '时间未记录';
    return new Date(zhang_value).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function zhang_format_duration(zhang_ms) {
    var zhang_seconds = Math.round(Number(zhang_ms || 0) / 1000);
    var zhang_minutes = Math.floor(zhang_seconds / 60);
    var zhang_rest = zhang_seconds % 60;
    return zhang_minutes ? zhang_minutes + '分' + zhang_rest + '秒' : zhang_rest + '秒';
  }

  function zhang_update_summary(zhang_data) {
    var zhang_meta = zhang_data.zhang_summary || {};
    zhang_summary.textContent = (zhang_meta.zhang_user_count || 0) + ' 名玩家 · ' + (zhang_meta.zhang_play_count || 0) + ' 次挑战 ›';
  }

  function zhang_render_record_rows(zhang_items) {
    var zhang_records = zhang_items.slice(0, 18);
    var zhang_middle = Math.ceil(zhang_records.length / 2);
    var zhang_columns = [zhang_records.slice(0, zhang_middle), zhang_records.slice(zhang_middle)];
    return '<div class="zhang_receipt_board">' + zhang_columns.map(function (zhang_column) {
      return '<div class="zhang_receipt_column">' + zhang_column.map(function (zhang_record) {
        return '<div class="zhang_receipt_row"><img src="images/cards/img01.jpg" alt="">' +
          '<div><strong>' + zhang_escape(zhang_record.zhang_level_name) + '</strong><small>' +
          zhang_format_date(zhang_record.zhang_created_at) + '</small></div><b>' +
          zhang_format_duration(zhang_record.zhang_duration_ms) + '</b></div>';
      }).join('') + '</div>';
    }).join('') + '</div>';
  }

  function zhang_render_activity(zhang_items, zhang_category) {
    if (!zhang_items.length) return '<p class="zhang_empty_state">数据库中还没有挑战记录。</p>';
    return zhang_items.map(function (zhang_item, zhang_index) {
      var zhang_result = zhang_item.zhang_result === 'win' ? '通关' : '未通关';
      var zhang_badge = zhang_category === 'hot' && zhang_index === 0 ? '<span class="zhang_hot_badge">最佳战绩</span>' : '';
      var zhang_post_copy = zhang_item.zhang_result === 'win'
        ? '最近挑战记录越来越多，这次完成《' + zhang_escape(zhang_item.zhang_level_name) + '》用时 ' +
          zhang_format_duration(zhang_item.zhang_duration_ms) + '，共操作 ' + Number(zhang_item.zhang_steps || 0) + ' 步。'
        : '挑战《' + zhang_escape(zhang_item.zhang_level_name) + '》暂未通关，本次记录了 ' +
          Number(zhang_item.zhang_steps || 0) + ' 步，调整消除顺序后再来一次。';
      var zhang_comment = zhang_item.zhang_result === 'win'
        ? '本局用时 ' + zhang_format_duration(zhang_item.zhang_duration_ms) + '，共操作 ' + Number(zhang_item.zhang_steps || 0) + ' 步。'
        : '本局保留了真实失败记录，可以根据步数继续优化消除路线。';
      var zhang_record_content = zhang_index === 0
        ? zhang_render_record_rows(zhang_items)
        : '<div class="zhang_compact_result"><img src="' + zhang_escape(zhang_item.zhang_level_image) + '" alt="">' +
          '<div><strong>' + zhang_escape(zhang_item.zhang_level_name) + '</strong><p>' +
          zhang_result + ' · ' + zhang_format_duration(zhang_item.zhang_duration_ms) + ' · ' +
          Number(zhang_item.zhang_steps || 0) + ' 步</p></div></div>';
      return '<article class="zhang_community_post' + (zhang_index ? ' zhang_compact_post' : ' zhang_featured_post') + '">' +
        '<header class="zhang_post_author"><img src="' + zhang_escape(zhang_item.zhang_avatar) + '" alt="">' +
        '<div><h2>' + zhang_escape(zhang_item.zhang_nickname) + ' ' + zhang_badge + '</h2><p>' +
        zhang_format_date(zhang_item.zhang_created_at) + '　历史通关 ' + Number(zhang_item.zhang_total_wins || 0) + ' 次</p></div>' +
        '<a class="zhang_follow_button" href="login.html">关注</a></header>' +
        '<p class="zhang_post_copy">' + zhang_post_copy + '</p>' +
        zhang_record_content +
        '<p class="zhang_featured_comment"><b>大神</b><span>|</span>' + zhang_comment + '</p>' +
        '<div class="zhang_post_metrics"><button type="button"><img src="images/community/zhang_like.svg" alt=""><b>点赞</b></button>' +
        '<button type="button"><img src="images/community/zhang_comment.svg" alt=""><b>评论</b></button>' +
        '<button type="button"><img src="images/community/zhang_share.svg" alt=""><b>分享</b></button></div>' +
        '</article>';
    }).join('');
  }

  function zhang_render_official(zhang_items) {
    if (!zhang_items.length) return '<p class="zhang_empty_state">数据库中没有已发布公告。</p>';
    return zhang_items.map(function (zhang_item) {
      return '<article class="zhang_community_post zhang_official_post">' +
        '<header class="zhang_post_author"><img src="images/cards/img01.jpg" alt=""><div><h2>东小龙官方 <span class="zhang_official_badge">官方</span></h2>' +
        '<p>' + zhang_format_date(zhang_item.zhang_publish_at || zhang_item.zhang_created_at) + '</p></div></header>' +
        '<div class="zhang_official_notice"><strong>' + zhang_escape(zhang_item.zhang_title) + '</strong><p>' +
        zhang_escape(zhang_item.zhang_content) + '</p></div></article>';
    }).join('');
  }

  function zhang_render_intro(zhang_intro) {
    var zhang_meta = zhang_intro.zhang_summary || {};
    var zhang_levels = zhang_intro.zhang_levels || [];
    return '<article class="zhang_community_post zhang_intro_post">' +
      '<img class="zhang_intro_cover" src="images/ui/logo.png" alt="东小龙消消乐"><h2>游戏介绍</h2>' +
      '<p>以下内容来自当前数据库：平台现有 ' + Number(zhang_meta.zhang_level_count || 0) + ' 个启用关卡、' +
      Number(zhang_meta.zhang_card_count || 0) + ' 张职业卡牌，共记录 ' + Number(zhang_meta.zhang_play_count || 0) + ' 次挑战。</p>' +
      '<ul class="zhang_level_list">' + zhang_levels.map(function (zhang_level) {
        return '<li><img src="' + zhang_escape(zhang_level.zhang_cover_image) + '" alt=""><div><strong>' +
          zhang_escape(zhang_level.zhang_name) + '</strong><p>' + zhang_escape(zhang_level.zhang_summary) + '</p></div><span>' +
          zhang_escape(zhang_level.zhang_difficulty) + '</span></li>';
      }).join('') + '</ul><a class="zhang_intro_play" href="game.html">开始挑战</a></article>';
  }

  function zhang_render(zhang_category, zhang_data) {
    var zhang_panel = document.querySelector('[data-zhang-panel="' + zhang_category + '"]');
    zhang_update_summary(zhang_data);
    if (zhang_category === 'official') zhang_panel.innerHTML = zhang_render_official(zhang_data.zhang_items || []);
    else if (zhang_category === 'intro') zhang_panel.innerHTML = zhang_render_intro(zhang_data.zhang_intro || {});
    else zhang_panel.innerHTML = zhang_render_activity(zhang_data.zhang_items || [], zhang_category);
  }

  async function zhang_load(zhang_category) {
    var zhang_panel = document.querySelector('[data-zhang-panel="' + zhang_category + '"]');
    if (zhang_cache[zhang_category]) {
      zhang_render(zhang_category, zhang_cache[zhang_category]);
      return;
    }
    zhang_panel.innerHTML = '<p class="zhang_empty_state">正在读取数据库…</p>';
    try {
      var zhang_response = await fetch('/api/community?zhang_category=' + encodeURIComponent(zhang_category));
      var zhang_payload = await zhang_response.json();
      if (!zhang_response.ok || zhang_payload.code !== 0) throw new Error(zhang_payload.msg || '请求失败');
      zhang_cache[zhang_category] = zhang_payload.data;
      zhang_render(zhang_category, zhang_payload.data);
      console.log('社区数据库数据加载成功', zhang_category, zhang_payload.data);
    } catch (zhang_error) {
      console.error('社区数据库数据加载失败', zhang_error);
      zhang_panel.innerHTML = '<p class="zhang_empty_state zhang_error_state">数据库数据加载失败：' + zhang_escape(zhang_error.message) + '</p>';
      zhang_summary.textContent = '数据库暂不可用';
    }
  }

  function zhang_open_tab(zhang_target) {
    document.querySelectorAll('.zhang_circle_tab').forEach(function (zhang_item) {
      var zhang_active = zhang_item.dataset.zhangTab === zhang_target;
      zhang_item.classList.toggle('zhang_is_active', zhang_active);
      zhang_item.setAttribute('aria-selected', String(zhang_active));
    });
    document.querySelectorAll('[data-zhang-panel]').forEach(function (zhang_panel) {
      zhang_panel.hidden = zhang_panel.dataset.zhangPanel !== zhang_target;
    });
    zhang_load(zhang_target);
  }

  document.querySelectorAll('.zhang_circle_tab').forEach(function (zhang_tab) {
    zhang_tab.addEventListener('click', function () { zhang_open_tab(zhang_tab.dataset.zhangTab); });
  });
  document.querySelector('[data-zhang-open-tab="official"]').addEventListener('click', function () { zhang_open_tab('official'); });
  zhang_load('new');
}());
