/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

(async function () {
  'use strict';

  var zhang_grid = document.getElementById('zhang_profile_grid');
  if (!localStorage.getItem(window.zhang_app.tokenKey)) {
    location.href = 'login.html?next=profile';
    return;
  }
  try {
    var zhang_data = await window.zhang_api.request('/profile');
    var zhang_user = zhang_data.zhang_user;
    var zhang_plays = zhang_data.zhang_plays || [];
    var zhang_collections = zhang_data.zhang_collections || [];
    zhang_grid.innerHTML = '<article class="zhang_card"><h2>玩家信息</h2><p class="zhang_profile_value">' +
      window.zhang_app.escapeHtml(zhang_user.zhang_nickname) + '</p><p>最高关卡：' + zhang_user.zhang_highest_level +
      '<br>累计通关：' + zhang_user.zhang_total_wins + '</p><button class="zhang_button zhang_button_secondary" id="zhang_logout">退出登录</button></article>' +
      '<article class="zhang_card"><h2>最近对局</h2><ul class="zhang_record_list">' +
      (zhang_plays.length ? zhang_plays.map(function (zhang_play) {
        return '<li class="zhang_record_item"><strong>' + window.zhang_app.escapeHtml(zhang_play.zhang_level_name) +
          '</strong><br>' + window.zhang_app.escapeHtml(zhang_play.zhang_result) + ' · ' +
          Math.round(zhang_play.zhang_duration_ms / 1000) + ' 秒</li>';
      }).join('') : '<li>暂无对局记录</li>') + '</ul></article>' +
      '<article class="zhang_card"><h2>职业收藏</h2><ul class="zhang_record_list">' +
      (zhang_collections.length ? zhang_collections.map(function (zhang_card) {
        return '<li class="zhang_record_item">' + window.zhang_app.escapeHtml(zhang_card.zhang_name) + '</li>';
      }).join('') : '<li>尚未领取职业东小龙</li>') + '</ul></article>' +
      '<article class="zhang_card"><h2>AI 闯关建议</h2><p>根据最高关卡、累计通关和最近对局生成个性化建议。</p><button class="zhang_button" id="zhang_ai_advice">生成建议</button><p class="zhang_status" id="zhang_ai_result"></p></article>';
    document.getElementById('zhang_logout').addEventListener('click', function () {
      localStorage.removeItem(window.zhang_app.tokenKey);
      localStorage.removeItem(window.zhang_app.userKey);
      location.href = 'index.html';
    });
    document.getElementById('zhang_ai_advice').addEventListener('click', async function () {
      var zhang_result = document.getElementById('zhang_ai_result');
      zhang_result.textContent = '正在分析最近战绩...';
      zhang_result.classList.remove('zhang_status_error');
      try {
        var zhang_ai = await window.zhang_api.request('/ai/advice', { method: 'POST', body: {} });
        zhang_result.textContent = zhang_ai.zhang_advice;
      } catch (zhang_error) {
        zhang_result.textContent = zhang_error.message;
        zhang_result.classList.add('zhang_status_error');
      }
    });
  } catch (zhang_error) {
    if (zhang_error.zhang_status === 401) {
      localStorage.removeItem(window.zhang_app.tokenKey);
      localStorage.removeItem(window.zhang_app.userKey);
      location.href = 'login.html?expired=1';
      return;
    }
    zhang_grid.innerHTML = '<article class="zhang_card"><h2>加载失败</h2><p>' + window.zhang_app.escapeHtml(zhang_error.message) + '</p></article>';
  }
})();
