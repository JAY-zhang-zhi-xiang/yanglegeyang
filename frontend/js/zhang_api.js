/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

(function () {
  'use strict';

  async function zhang_request(zhang_path, zhang_options) {
    var zhang_config = zhang_options || {};
    var zhang_headers = { 'Content-Type': 'application/json' };
    var zhang_token = localStorage.getItem(window.zhang_app.tokenKey);
    if (zhang_token) zhang_headers.Authorization = 'Bearer ' + zhang_token;
    var zhang_response = await fetch('/api' + zhang_path, {
      method: zhang_config.method || 'GET',
      headers: zhang_headers,
      body: zhang_config.body ? JSON.stringify(zhang_config.body) : undefined
    });
    var zhang_payload = await zhang_response.json().catch(function () {
      return { code: 50001, msg: '服务器返回了无法解析的数据', data: {} };
    });
    if (!zhang_response.ok || zhang_payload.code !== 0) {
      console.error('接口请求失败', zhang_path, zhang_payload);
      var zhang_error = new Error(zhang_payload.msg || '请求失败');
      zhang_error.zhang_status = zhang_response.status;
      throw zhang_error;
    }
    console.log('接口请求成功', zhang_path, zhang_payload);
    return zhang_payload.data;
  }

  window.zhang_api = { request: zhang_request };
})();
