/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

'use strict';

const zhang_user_model = require('../models/zhang_user_model');
const { zhang_success, zhang_failure } = require('../services/zhang_response');

async function zhang_advice(zhang_req, zhang_res) {
  const zhang_api_key = process.env.ZHANG_LLM_API_KEY;
  if (!zhang_api_key) {
    return zhang_failure(zhang_res, 503, 50302, '尚未配置大模型 API Key');
  }
  const zhang_user = await zhang_user_model.zhang_find_user_by_id(zhang_req.zhang_user.zhang_id);
  const zhang_plays = await zhang_user_model.zhang_get_recent_plays(zhang_req.zhang_user.zhang_id);
  const zhang_prompt = [
    '你是东小龙消消乐的闯关教练。',
    '请根据玩家真实战绩给出三条简短、具体、可执行的中文建议。',
    '不要编造未提供的数据，不要承诺必然通关。',
    '玩家：' + zhang_user.zhang_nickname,
    '最高关卡：' + zhang_user.zhang_highest_level,
    '累计通关：' + zhang_user.zhang_total_wins,
    '最近对局：' + JSON.stringify(zhang_plays)
  ].join('\n');
  const zhang_base = String(process.env.ZHANG_LLM_BASE_URL || 'https://api.deepseek.com').replace(/\/$/, '');
  const zhang_response = await fetch(zhang_base + '/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + zhang_api_key },
    body: JSON.stringify({
      model: process.env.ZHANG_LLM_MODEL || 'deepseek-chat',
      messages: [{ role: 'user', content: zhang_prompt }],
      temperature: 0.4,
      max_tokens: 400
    })
  });
  const zhang_payload = await zhang_response.json();
  if (!zhang_response.ok) {
    console.error('大模型调用失败', zhang_payload);
    return zhang_failure(zhang_res, 502, 50201, '大模型服务调用失败');
  }
  const zhang_content = zhang_payload.choices && zhang_payload.choices[0] && zhang_payload.choices[0].message
    ? zhang_payload.choices[0].message.content
    : '';
  return zhang_success(zhang_res, {
    zhang_advice: zhang_content,
    zhang_model: process.env.ZHANG_LLM_MODEL || 'deepseek-chat'
  }, 'AI 建议生成成功');
}

module.exports = { zhang_advice };
