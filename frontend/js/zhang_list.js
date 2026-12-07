/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

(function () {
  'use strict';

  var zhang_page = 1;

  function zhang_level_card(zhang_level) {
    var zhang_image = zhang_level.zhang_cover_image || 'images/ui/mascot-win.png';
    return '<article class="zhang_card zhang_level_card">' +
      '<img src="' + window.zhang_app.escapeHtml(zhang_image) + '" alt="' + window.zhang_app.escapeHtml(zhang_level.zhang_name) + '">' +
      '<div><span class="zhang_tag">' + window.zhang_app.escapeHtml(zhang_level.zhang_difficulty) + '</span></div>' +
      '<h2>' + window.zhang_app.escapeHtml(zhang_level.zhang_name) + '</h2>' +
      '<p>' + window.zhang_app.escapeHtml(zhang_level.zhang_summary) + '</p>' +
      '<div class="zhang_level_meta"><span>' + zhang_level.zhang_types + ' 种图案</span><span>' + zhang_level.zhang_layers + ' 层叠牌</span></div>' +
      '<a class="zhang_button" href="detail.html?id=' + zhang_level.zhang_id + '">查看详情</a>' +
      '</article>';
  }

  function zhang_render_pagination(zhang_data) {
    var zhang_pages = Math.max(1, Math.ceil(zhang_data.zhang_total / zhang_data.zhang_size));
    var zhang_html = '<nav class="zhang_pagination" aria-label="关卡分页">';
    for (var zhang_i = 1; zhang_i <= zhang_pages; zhang_i++) {
      zhang_html += '<button type="button" data-zhang-page="' + zhang_i + '"' +
        (zhang_i === zhang_data.zhang_page ? ' aria-current="page"' : '') + '>' + zhang_i + '</button>';
    }
    zhang_html += '</nav>';
    document.getElementById('zhang_level_list').insertAdjacentHTML('afterend', zhang_html);
    document.querySelectorAll('[data-zhang-page]').forEach(function (zhang_button) {
      zhang_button.addEventListener('click', function () {
        zhang_page = Number(zhang_button.getAttribute('data-zhang-page'));
        zhang_load_levels();
      });
    });
  }

  async function zhang_load_levels() {
    var zhang_old = document.querySelector('.zhang_pagination');
    if (zhang_old) zhang_old.remove();
    var zhang_keyword = document.getElementById('zhang_keyword').value.trim();
    var zhang_difficulty = document.getElementById('zhang_difficulty').value;
    var zhang_query = '?zhang_page=' + zhang_page + '&zhang_size=6&zhang_keyword=' + encodeURIComponent(zhang_keyword) + '&zhang_difficulty=' + encodeURIComponent(zhang_difficulty);
    var zhang_status = document.getElementById('zhang_list_status');
    zhang_status.textContent = '正在加载关卡...';
    try {
      var zhang_data = await window.zhang_api.request('/levels' + zhang_query);
      document.getElementById('zhang_level_list').innerHTML = zhang_data.zhang_list.map(zhang_level_card).join('');
      zhang_status.textContent = '共找到 ' + zhang_data.zhang_total + ' 个关卡。';
      zhang_render_pagination(zhang_data);
    } catch (zhang_error) {
      zhang_status.textContent = zhang_error.message;
      zhang_status.classList.add('zhang_status_error');
    }
  }

  document.getElementById('zhang_filter_form').addEventListener('submit', function (zhang_event) {
    zhang_event.preventDefault();
    zhang_page = 1;
    zhang_load_levels();
  });

  zhang_load_levels();
})();
