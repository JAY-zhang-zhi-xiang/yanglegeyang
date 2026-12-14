/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 * 网页端 API 适配层
 */
window.SheepAPI = (function () {
  'use strict';

  var BASE = (window.__API_BASE__ || '').replace(/\/+$/, '');
  var LS_DEVICE = 'sheep.device';
  var LS_NICK = 'sheep.nickname';

  function device() {
    var d = null;
    try { d = localStorage.getItem(LS_DEVICE); } catch (e) {}
    if (!d || !/^[A-Za-z0-9_-]{6,64}$/.test(d)) {
      d = 'web' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      try { localStorage.setItem(LS_DEVICE, d); } catch (e) {}
    }
    return d;
  }

  function nickname() {
    try { return localStorage.getItem(LS_NICK) || ''; } catch (e) { return ''; }
  }
  function setNickname(n) {
    try { localStorage.setItem(LS_NICK, n || ''); } catch (e) {}
  }

  function request(method, path, body) {
    var opt = { method: method, headers: {} };
    try {
      var token = localStorage.getItem('zhang_access_token');
      if (token) opt.headers.authorization = 'Bearer ' + token;
    } catch (e) {}
    if (body) {
      opt.headers['content-type'] = 'application/json';
      opt.body = JSON.stringify(body);
    }
    return fetch(BASE + path, opt).then(function (res) {
      return res.text().then(function (text) {
        var data = null;
        try { data = JSON.parse(text); } catch (e) { data = null; }
        if (!res.ok) {
          var err = new Error((data && (data.error || data.msg)) || ('HTTP ' + res.status));
          err.status = res.status;
          err.data = data;
          throw err;
        }
        return data;
      });
    });
  }

  return {
    base: BASE,
    device: device,
    nickname: nickname,
    setNickname: setNickname,

    bootstrap: function () {
      return request('GET', '/api/game/bootstrap?device=' + encodeURIComponent(device()) +
        '&platform=web&nickname=' + encodeURIComponent(nickname()));
    },
    start: function (levelId) {
      return request('POST', '/api/game/start', { device: device(), levelId: levelId, platform: 'web' });
    },
    finish: function (payload) {
      return request('POST', '/api/game/finish', Object.assign({ device: device() }, payload));
    },
    leaderboard: function (levelId, limit) {
      return request('GET', '/api/game/leaderboard?levelId=' + levelId + '&limit=' + (limit || 20));
    },
    profile: function () {
      return request('GET', '/api/game/profile?device=' + encodeURIComponent(device()));
    },
    saveNickname: function (value) {
      return request('POST', '/api/game/nickname', { device: device(), nickname: value });
    }
  };
})();
