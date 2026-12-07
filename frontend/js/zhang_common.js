/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

(function () {
  'use strict';

  var zhang_token_key = 'zhang_access_token';
  var zhang_user_key = 'zhang_user';

  function zhang_get_user() {
    try {
      return JSON.parse(localStorage.getItem(zhang_user_key) || 'null');
    } catch (zhang_error) {
      console.error('读取用户信息失败', zhang_error);
      return null;
    }
  }

  function zhang_render_auth() {
    var zhang_target = document.querySelector('[data-zhang-auth]');
    if (!zhang_target) return;
    var zhang_user = zhang_get_user();
    if (zhang_user) {
      zhang_target.innerHTML = '<a class="zhang_button zhang_button_secondary" href="profile.html">' +
        zhang_escape_html(zhang_user.nickname || zhang_user.username || '个人中心') + '</a>';
      return;
    }
    zhang_target.innerHTML = '<a class="zhang_button zhang_button_secondary" href="login.html">登录</a>' +
      '<a class="zhang_button" href="register.html">注册</a>';
  }

  function zhang_escape_html(zhang_value) {
    return String(zhang_value == null ? '' : zhang_value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  window.zhang_app = {
    tokenKey: zhang_token_key,
    userKey: zhang_user_key,
    getUser: zhang_get_user,
    escapeHtml: zhang_escape_html
  };

  document.addEventListener('DOMContentLoaded', zhang_render_auth);
})();
