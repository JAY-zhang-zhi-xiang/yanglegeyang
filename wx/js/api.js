/* 小游戏端 API 适配层 */
'use strict';

const CFG = require('./config.js');
const BASE = (CFG.API_BASE || '').replace(/\/+$/, '');
const LS_DEVICE = 'sheep.device';
const LS_NICK = 'sheep.nickname';

function device() {
  let d = null;
  try { d = wx.getStorageSync(LS_DEVICE); } catch (e) {}
  if (!d || !/^[A-Za-z0-9_-]{6,64}$/.test(d)) {
    d = 'wx' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    try { wx.setStorageSync(LS_DEVICE, d); } catch (e) {}
  }
  return d;
}

function nickname() {
  try { return wx.getStorageSync(LS_NICK) || ''; } catch (e) { return ''; }
}
function setNickname(n) {
  try { wx.setStorageSync(LS_NICK, n || ''); } catch (e) {}
}

function request(method, path, data) {
  return new Promise(function (resolve, reject) {
    wx.request({
      url: BASE + path,
      method: method,
      data: data,
      header: { 'content-type': 'application/json' },
      timeout: 12000,
      success: function (res) {
        if (res.statusCode >= 200 && res.statusCode < 300 && res.data && res.data.ok !== false) {
          resolve(res.data);
        } else {
          const msg = (res.data && res.data.error) || ('HTTP ' + res.statusCode);
          const err = new Error(msg);
          err.status = res.statusCode;
          err.data = res.data;
          reject(err);
        }
      },
      fail: function (e) { reject(new Error(e.errMsg || '网络错误')); }
    });
  });
}

module.exports = {
  base: BASE,
  device: device,
  nickname: nickname,
  setNickname: setNickname,

  bootstrap: function () {
    return request('GET', '/api/game/bootstrap?device=' + encodeURIComponent(device()) +
      '&platform=wx&nickname=' + encodeURIComponent(nickname()));
  },
  start: function (levelId) {
    return request('POST', '/api/game/start', { device: device(), levelId: levelId, platform: 'wx' });
  },
  finish: function (payload) {
    return request('POST', '/api/game/finish', Object.assign({ device: device() }, payload));
  },
  leaderboard: function (levelId, limit) {
    return request('GET', '/api/game/leaderboard?levelId=' + levelId + '&limit=' + (limit || 10));
  },
  setNicknameRemote: function (n) {
    return request('POST', '/api/game/nickname', { device: device(), nickname: n });
  }
};
