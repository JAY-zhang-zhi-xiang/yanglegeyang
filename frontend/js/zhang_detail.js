/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

(async function () {
  'use strict';

  var zhang_params = new URLSearchParams(location.search);
  var zhang_id = Number(zhang_params.get('id'));
  var zhang_title = document.getElementById('zhang_detail_title');
  var zhang_summary = document.getElementById('zhang_detail_summary');
  var zhang_content = document.getElementById('zhang_detail_content');
  if (!Number.isInteger(zhang_id) || zhang_id <= 0) {
    zhang_title.textContent = '缺少有效的关卡 id';
    zhang_summary.textContent = '请从关卡列表进入详情页。';
    return;
  }
  try {
    var zhang_data = await window.zhang_api.request('/levels/' + zhang_id);
    var zhang_level = zhang_data.zhang_level;
    zhang_title.textContent = zhang_level.zhang_name;
    zhang_summary.textContent = zhang_level.zhang_summary;
    zhang_content.innerHTML = '<h2>关卡说明</h2><p>' + window.zhang_app.escapeHtml(zhang_level.zhang_description) + '</p>' +
      '<div class="zhang_level_meta"><span class="zhang_tag">' + window.zhang_app.escapeHtml(zhang_level.zhang_difficulty) + '</span>' +
      '<span>' + zhang_level.zhang_types + ' 种图案</span><span>每种 ' + zhang_level.zhang_per_type + ' 张</span>' +
      '<span>' + zhang_level.zhang_layers + ' 层</span><span>张力 ' + zhang_level.zhang_tension + '</span></div>';
  } catch (zhang_error) {
    zhang_title.textContent = '关卡加载失败';
    zhang_summary.textContent = zhang_error.message;
  }
})();
