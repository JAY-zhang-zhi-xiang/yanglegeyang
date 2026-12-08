/*
 * 姓名：张志翔 | 学号：24002060419
 * 时间：2026-12-07 | 大模型：GPT-5 Codex
 */

'use strict';

const zhang_express = require('express');
const zhang_auth_controller = require('../controllers/zhang_auth_controller');
const zhang_level_controller = require('../controllers/zhang_level_controller');
const zhang_profile_controller = require('../controllers/zhang_profile_controller');
const zhang_admin_controller = require('../controllers/zhang_admin_controller');
const zhang_ai_controller = require('../controllers/zhang_ai_controller');
const zhang_community_controller = require('../controllers/zhang_community_controller');
const { zhang_async } = require('../services/zhang_response');
const { zhang_require_auth, zhang_require_admin } = require('../middleware/zhang_auth_middleware');

const zhang_router = zhang_express.Router();

zhang_router.post('/auth/register', zhang_async(zhang_auth_controller.zhang_register));
zhang_router.post('/auth/login', zhang_async(zhang_auth_controller.zhang_login));
zhang_router.get('/auth/me', zhang_require_auth, zhang_async(zhang_auth_controller.zhang_me));
zhang_router.get('/levels', zhang_async(zhang_level_controller.zhang_list));
zhang_router.get('/levels/:zhang_id', zhang_async(zhang_level_controller.zhang_detail));
zhang_router.get('/profile', zhang_require_auth, zhang_async(zhang_profile_controller.zhang_profile));
zhang_router.get('/community', zhang_async(zhang_community_controller.zhang_list));
zhang_router.post('/ai/advice', zhang_require_auth, zhang_async(zhang_ai_controller.zhang_advice));
zhang_router.get('/admin/stats', zhang_require_admin, zhang_async(zhang_admin_controller.zhang_stats));
zhang_router.get('/admin/:zhang_entity', zhang_require_admin, zhang_async(zhang_admin_controller.zhang_list));
zhang_router.get('/admin/:zhang_entity/:zhang_id', zhang_require_admin, zhang_async(zhang_admin_controller.zhang_detail));
zhang_router.post('/admin/:zhang_entity', zhang_require_admin, zhang_async(zhang_admin_controller.zhang_create));
zhang_router.put('/admin/:zhang_entity/:zhang_id', zhang_require_admin, zhang_async(zhang_admin_controller.zhang_update));
zhang_router.delete('/admin/:zhang_entity/:zhang_id', zhang_require_admin, zhang_async(zhang_admin_controller.zhang_remove));

module.exports = zhang_router;
