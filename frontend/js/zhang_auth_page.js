/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

(function () {
  'use strict';

  var zhang_login_form = document.getElementById('zhang_login_form');
  var zhang_register_form = document.getElementById('zhang_register_form');

  function zhang_set_status(zhang_id, zhang_message, zhang_error) {
    var zhang_target = document.getElementById(zhang_id);
    zhang_target.textContent = zhang_message;
    zhang_target.classList.toggle('zhang_status_error', !!zhang_error);
  }

  function zhang_login_return_target() {
    var zhang_return_to = new URLSearchParams(window.location.search).get('returnTo');
    if (!zhang_return_to) return 'profile.html';
    try {
      var zhang_target = new URL(zhang_return_to, window.location.origin);
      if (zhang_target.origin === window.location.origin && zhang_target.pathname === '/community.html') {
        return zhang_target.pathname + zhang_target.search + zhang_target.hash;
      }
    } catch (zhang_error) {
      console.error('登录返回地址无效', zhang_error);
    }
    return 'profile.html';
  }

  if (zhang_login_form) {
    zhang_login_form.addEventListener('submit', async function (zhang_event) {
      zhang_event.preventDefault();
      zhang_set_status('zhang_login_status', '正在登录...', false);
      try {
        var zhang_data = await window.zhang_api.request('/auth/login', {
          method: 'POST',
          body: {
            zhang_username: document.getElementById('zhang_login_name').value.trim(),
            zhang_password: document.getElementById('zhang_login_password').value
          }
        });
        localStorage.setItem(window.zhang_app.tokenKey, zhang_data.zhang_token);
        localStorage.setItem(window.zhang_app.userKey, JSON.stringify(zhang_data.zhang_user));
        location.href = zhang_login_return_target();
      } catch (zhang_error) {
        zhang_set_status('zhang_login_status', zhang_error.message, true);
      }
    });
  }

  if (zhang_register_form) {
    zhang_register_form.addEventListener('submit', async function (zhang_event) {
      zhang_event.preventDefault();
      var zhang_password = document.getElementById('zhang_register_password').value;
      var zhang_confirm = document.getElementById('zhang_register_confirm').value;
      if (zhang_password !== zhang_confirm) {
        zhang_set_status('zhang_register_status', '两次输入的密码不一致', true);
        return;
      }
      zhang_set_status('zhang_register_status', '正在注册...', false);
      try {
        await window.zhang_api.request('/auth/register', {
          method: 'POST',
          body: {
            zhang_username: document.getElementById('zhang_register_name').value.trim(),
            zhang_nickname: document.getElementById('zhang_register_nickname').value.trim(),
            zhang_password: zhang_password
          }
        });
        location.href = 'login.html?registered=1';
      } catch (zhang_error) {
        zhang_set_status('zhang_register_status', zhang_error.message, true);
      }
    });
  }
})();
