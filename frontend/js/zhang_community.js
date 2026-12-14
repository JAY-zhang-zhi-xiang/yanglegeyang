/*
 * 姓名：张志翔 | 学号：24002060419
 * 日期：2026-12-13 | 开发模型：GPT-5 Codex
 */

(function () {
  'use strict';

  var zhang_cache = {};
  var zhang_summary = document.getElementById('zhang_circle_summary');
  var zhang_comment_dialog = document.getElementById('zhang_comment_dialog');
  var zhang_comment_list = document.getElementById('zhang_comment_list');
  var zhang_comment_form = document.getElementById('zhang_comment_form');
  var zhang_comment_input = document.getElementById('zhang_comment_input');
  var zhang_comment_submit = document.getElementById('zhang_comment_submit');
  var zhang_comment_login = document.getElementById('zhang_comment_login');
  var zhang_comment_play_id = 0;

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

  function zhang_token() {
    return localStorage.getItem('zhang_access_token') || '';
  }

  function zhang_auth_headers() {
    var zhang_headers = { 'Content-Type': 'application/json' };
    var zhang_value = zhang_token();
    if (zhang_value) zhang_headers.Authorization = 'Bearer ' + zhang_value;
    return zhang_headers;
  }

  async function zhang_json_request(zhang_url, zhang_options) {
    var zhang_response = await fetch(zhang_url, zhang_options || { headers: zhang_auth_headers() });
    var zhang_payload = await zhang_response.json();
    if (!zhang_response.ok || zhang_payload.code !== 0) {
      console.error('社区互动接口请求失败', zhang_url, zhang_payload);
      var zhang_error = new Error(zhang_payload.msg || '请求失败');
      zhang_error.zhang_status = zhang_response.status;
      throw zhang_error;
    }
    console.log('社区互动接口响应成功', zhang_url, zhang_payload.data);
    return zhang_payload.data;
  }

  function zhang_update_summary(zhang_data) {
    var zhang_meta = zhang_data.zhang_summary || {};
    zhang_summary.textContent = (zhang_meta.zhang_user_count || 0) + ' 名玩家 · ' + (zhang_meta.zhang_play_count || 0) + ' 次挑战 ›';
  }

  function zhang_render_activity(zhang_items, zhang_category) {
    if (!zhang_items.length) return '<p class="zhang_empty_state">数据库中还没有挑战记录。</p>';
    return zhang_items.map(function (zhang_item, zhang_index) {
      var zhang_result = zhang_item.zhang_result === 'win' ? '通关' : '未通关';
      var zhang_badge = zhang_category === 'hot' && zhang_index === 0 ? '<span class="zhang_hot_badge">最佳战绩</span>' : '';
      var zhang_post_copy = zhang_item.zhang_result === 'win'
        ? '完成《' + zhang_escape(zhang_item.zhang_level_name) + '》，用时 ' +
          zhang_format_duration(zhang_item.zhang_duration_ms) + '，共操作 ' + Number(zhang_item.zhang_steps || 0) + ' 步。'
        : '挑战《' + zhang_escape(zhang_item.zhang_level_name) + '》暂未通关，本局记录 ' +
          Number(zhang_item.zhang_steps || 0) + ' 步。';
      var zhang_comment = zhang_item.zhang_result === 'win'
        ? '用时 ' + zhang_format_duration(zhang_item.zhang_duration_ms) + '，' + Number(zhang_item.zhang_steps || 0) + ' 步完成。'
        : '未通关 · ' + Number(zhang_item.zhang_steps || 0) + ' 步';
      var zhang_record_content = zhang_index === 0
        ? '<div class="zhang_post_game_scene"><img src="' + zhang_escape(zhang_item.zhang_level_image) + '" alt="《' + zhang_escape(zhang_item.zhang_level_name) + '》关卡封面">' +
          '<span class="zhang_play_stamp" aria-hidden="true">▶</span><div><strong>《' + zhang_escape(zhang_item.zhang_level_name) + '》' + zhang_result + '</strong><span>' +
          zhang_format_duration(zhang_item.zhang_duration_ms) + ' · ' + Number(zhang_item.zhang_steps || 0) + ' 步 · ' + zhang_format_date(zhang_item.zhang_created_at) + '</span></div></div>'
        : '<div class="zhang_compact_result"><img src="' + zhang_escape(zhang_item.zhang_level_image) + '" alt="">' +
          '<div><strong>' + zhang_escape(zhang_item.zhang_level_name) + '</strong><p>' +
          zhang_result + ' · ' + zhang_format_duration(zhang_item.zhang_duration_ms) + ' · ' +
          Number(zhang_item.zhang_steps || 0) + ' 步</p></div></div>';
      return '<article class="zhang_community_post' + (zhang_index ? ' zhang_compact_post' : ' zhang_featured_post') + '" id="play-' + Number(zhang_item.zhang_id) + '">' +
        '<header class="zhang_post_author"><img src="' + zhang_escape(zhang_item.zhang_avatar) + '" alt="">' +
        '<div><h2>' + zhang_escape(zhang_item.zhang_nickname) + ' ' + zhang_badge + '</h2><p>' +
        zhang_format_date(zhang_item.zhang_created_at) + '　历史通关 ' + Number(zhang_item.zhang_total_wins || 0) + ' 次</p></div>' +
        '<a class="zhang_follow_button" href="login.html">关注</a></header>' +
        '<p class="zhang_post_copy">' + zhang_post_copy + '</p>' +
        zhang_record_content +
        '<p class="zhang_featured_comment"><b>战绩</b><span>|</span>' + zhang_comment + '</p>' +
        '<div class="zhang_post_metrics" data-zhang-post-actions="' + Number(zhang_item.zhang_id) + '">' +
        '<button class="zhang_metric_like' + (Number(zhang_item.zhang_is_liked) ? ' zhang_is_liked' : '') + '" type="button" data-zhang-action="like" aria-pressed="' + Boolean(Number(zhang_item.zhang_is_liked)) + '">' +
        '<img src="images/community/zhang_like.svg" alt=""><span>点赞</span><b data-zhang-like-count>' + Number(zhang_item.zhang_like_count || 0) + '</b></button>' +
        '<button type="button" data-zhang-action="comment"><img src="images/community/zhang_comment.svg" alt=""><span>评论</span><b data-zhang-comment-count>' + Number(zhang_item.zhang_comment_count || 0) + '</b></button>' +
        '<button type="button" data-zhang-action="share"><img src="images/community/zhang_share.svg" alt=""><span>分享</span></button></div>' +
        '</article>';
    }).join('');
  }

  function zhang_render_official(zhang_items) {
    if (!zhang_items.length) return '<p class="zhang_empty_state">数据库中没有已发布公告。</p>';
    return zhang_items.map(function (zhang_item) {
      return '<article class="zhang_community_post zhang_official_post">' +
        '<header class="zhang_post_author"><img src="images/cards/img01.jpg" alt=""><div><h2>东小龙官方 <span class="zhang_official_badge">官方</span></h2>' +
        '<p>' + zhang_format_date(zhang_item.zhang_publish_at || zhang_item.zhang_created_at) + '</p></div></header>' +
        '<div class="zhang_official_gallery" aria-label="游戏内职业牌素材"><img src="images/cards/img03.jpg" alt="游戏职业牌素材"><img src="images/cards/img08.jpg" alt="游戏职业牌素材"><img src="images/cards/img14.jpg" alt="游戏职业牌素材"></div>' +
        '<div class="zhang_official_notice"><strong>' + zhang_escape(zhang_item.zhang_title) + '</strong><p>' +
        zhang_escape(zhang_item.zhang_content) + '</p><a class="zhang_notice_read" href="announcement.html?id=' + Number(zhang_item.zhang_id) + '">阅读全文 →</a></div></article>';
    }).join('');
  }

  function zhang_render_intro(zhang_intro) {
    var zhang_meta = zhang_intro.zhang_summary || {};
    var zhang_levels = zhang_intro.zhang_levels || [];
    var zhang_gallery = zhang_levels.slice(0, 3).map(function (zhang_level) {
      return '<img src="' + zhang_escape(zhang_level.zhang_cover_image) + '" alt="《' + zhang_escape(zhang_level.zhang_name) + '》关卡封面">';
    }).join('');
    return '<article class="zhang_community_post zhang_intro_post">' +
      '<div class="zhang_intro_gallery" aria-label="当前关卡封面">' + zhang_gallery + '</div><div class="zhang_intro_card">' +
      '<div class="zhang_intro_brand"><img src="images/ui/logo.png" alt=""><div><h2>东小龙消消乐：星球</h2><p>三张相同牌即可消除</p></div></div>' +
      '<div class="zhang_intro_facts"><span>' + Number(zhang_meta.zhang_level_count || 0) + ' 个关卡</span><span>' +
      Number(zhang_meta.zhang_card_count || 0) + ' 张职业牌</span><span>' + Number(zhang_meta.zhang_play_count || 0) + ' 次真实挑战</span></div>' +
      '<p class="zhang_intro_description">在层层叠放的牌面中寻找相同图案，凑齐三张即可消除。规划每一步的选择，避免暂存槽被占满，并挑战不同难度的关卡。</p>' +
      '<ul class="zhang_intro_rules"><li><b>消除目标</b><span>选取三张相同图案的牌完成消除</span></li><li><b>策略要点</b><span>先观察遮挡关系，再决定可选牌的顺序</span></li><li><b>关卡内容</b><span>以下列表读取当前数据库中的启用关卡</span></li></ul>' +
      '<ul class="zhang_level_list">' + zhang_levels.map(function (zhang_level) {
        return '<li><img src="' + zhang_escape(zhang_level.zhang_cover_image) + '" alt=""><div><strong>' +
          zhang_escape(zhang_level.zhang_name) + '</strong><p>' + zhang_escape(zhang_level.zhang_summary) + '</p></div><span>' +
          zhang_escape(zhang_level.zhang_difficulty) + '</span></li>';
      }).join('') + '</ul><a class="zhang_intro_play" href="game.html">立即玩</a></div></article>';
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
      var zhang_response = await fetch('/api/community?zhang_category=' + encodeURIComponent(zhang_category), { headers: zhang_auth_headers() });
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

  function zhang_open_login() {
    window.location.href = 'login.html?returnTo=' + encodeURIComponent(window.location.pathname + window.location.search + window.location.hash);
  }

  function zhang_render_comments(zhang_data) {
    var zhang_items = zhang_data.zhang_list || [];
    if (!zhang_items.length) {
      zhang_comment_list.innerHTML = '<p class="zhang_comment_empty">还没有评论，来聊聊这条动态吧。</p>';
    } else {
      zhang_comment_list.innerHTML = zhang_items.map(function (zhang_item) {
        return '<article class="zhang_comment_item"><img src="' + zhang_escape(zhang_item.zhang_avatar) + '" alt=""><div><strong>' +
          zhang_escape(zhang_item.zhang_nickname) + '</strong><time>' + zhang_format_date(zhang_item.zhang_created_at) + '</time><p>' +
          zhang_escape(zhang_item.zhang_content) + '</p></div></article>';
      }).join('');
    }
  }

  async function zhang_load_comments(zhang_play_id) {
    zhang_comment_list.innerHTML = '<p class="zhang_comment_empty">正在加载评论…</p>';
    try {
      var zhang_data = await zhang_json_request('/api/community/' + zhang_play_id + '/comments');
      zhang_render_comments(zhang_data);
      var zhang_count = document.querySelector('[data-zhang-post-actions="' + zhang_play_id + '"] [data-zhang-comment-count]');
      if (zhang_count) zhang_count.textContent = zhang_data.zhang_total;
    } catch (zhang_error) {
      zhang_comment_list.innerHTML = '<p class="zhang_comment_empty zhang_error_state">' + zhang_escape(zhang_error.message) + '</p>';
    }
  }

  function zhang_open_comments(zhang_play_id) {
    zhang_comment_play_id = zhang_play_id;
    var zhang_is_logged_in = Boolean(zhang_token());
    zhang_comment_form.hidden = !zhang_is_logged_in;
    zhang_comment_login.hidden = zhang_is_logged_in;
    zhang_comment_input.value = '';
    zhang_comment_dialog.showModal();
    zhang_load_comments(zhang_play_id);
  }

  async function zhang_toggle_like(zhang_button, zhang_play_id) {
    if (!zhang_token()) return zhang_open_login();
    zhang_button.disabled = true;
    try {
      var zhang_data = await zhang_json_request('/api/community/' + zhang_play_id + '/like', {
        method: 'POST', headers: zhang_auth_headers(), body: '{}'
      });
      var zhang_count = zhang_button.querySelector('[data-zhang-like-count]');
      zhang_count.textContent = zhang_data.zhang_like_count;
      zhang_button.classList.toggle('zhang_is_liked', zhang_data.zhang_is_liked);
      zhang_button.setAttribute('aria-pressed', String(zhang_data.zhang_is_liked));
      var zhang_lists = Object.values(zhang_cache);
      zhang_lists.forEach(function (zhang_data_set) {
        (zhang_data_set.zhang_items || []).forEach(function (zhang_item) {
          if (Number(zhang_item.zhang_id) === zhang_play_id) {
            zhang_item.zhang_like_count = zhang_data.zhang_like_count;
            zhang_item.zhang_is_liked = zhang_data.zhang_is_liked;
          }
        });
      });
    } catch (zhang_error) {
      window.alert(zhang_error.message);
    } finally {
      zhang_button.disabled = false;
    }
  }

  async function zhang_share_post(zhang_play_id) {
    var zhang_share_url = new URL('community.html#play-' + zhang_play_id, window.location.href).href;
    var zhang_share_data = { title: '东小龙消消乐社区动态', text: '来看看这条挑战记录', url: zhang_share_url };
    try {
      if (navigator.share) await navigator.share(zhang_share_data);
      else if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(zhang_share_url);
        window.alert('动态链接已复制');
      } else {
        window.prompt('复制动态链接', zhang_share_url);
      }
    } catch (zhang_error) {
      if (zhang_error.name !== 'AbortError') {
        console.error('分享动态失败', zhang_error);
        window.alert('分享失败，请重试');
      }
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
  document.querySelectorAll('[data-zhang-panel]').forEach(function (zhang_panel) {
    zhang_panel.addEventListener('click', function (zhang_event) {
      var zhang_button = zhang_event.target.closest('[data-zhang-action]');
      if (!zhang_button) return;
      var zhang_container = zhang_button.closest('[data-zhang-post-actions]');
      var zhang_play_id = Number(zhang_container && zhang_container.dataset.zhangPostActions);
      if (!zhang_play_id) return;
      if (zhang_button.dataset.zhangAction === 'like') zhang_toggle_like(zhang_button, zhang_play_id);
      else if (zhang_button.dataset.zhangAction === 'comment') zhang_open_comments(zhang_play_id);
      else if (zhang_button.dataset.zhangAction === 'share') zhang_share_post(zhang_play_id);
    });
  });
  document.querySelector('[data-zhang-close-comments]').addEventListener('click', function () { zhang_comment_dialog.close(); });
  zhang_comment_dialog.addEventListener('click', function (zhang_event) {
    if (zhang_event.target === zhang_comment_dialog) zhang_comment_dialog.close();
  });
  zhang_comment_form.addEventListener('submit', async function (zhang_event) {
    zhang_event.preventDefault();
    if (!zhang_token()) return zhang_open_login();
    var zhang_content = zhang_comment_input.value.trim();
    if (!zhang_content) return;
    zhang_comment_submit.disabled = true;
    try {
      await zhang_json_request('/api/community/' + zhang_comment_play_id + '/comments', {
        method: 'POST', headers: zhang_auth_headers(), body: JSON.stringify({ zhang_content: zhang_content })
      });
      zhang_comment_input.value = '';
      await zhang_load_comments(zhang_comment_play_id);
    } catch (zhang_error) {
      window.alert(zhang_error.message);
    } finally {
      zhang_comment_submit.disabled = false;
    }
  });
  zhang_load('new');
}());
