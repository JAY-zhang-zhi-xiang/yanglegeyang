# 三级项目评分佐证清单

姓名：张志翔  
学号：24002060419  
日期：2026-12-08  
开发模型：GPT-5 Codex

本文档用于定位代码与运行证据，方便学生自行撰写项目报告、录制视频和现场答辩；它不是项目报告。

## 页面与视觉

- 前台 8 页：`index.html`、`game.html`、`list.html`、`detail.html`、`login.html`、`register.html`、`profile.html`、`community.html`。
- 后台：`admin.html`，不计入前台 8 页。
- 高精度还原页：`community.html`。报告应并列放置用户提供的游戏社区参考截图和当前实现截图，并说明使用真实游戏数据替代参考图中的消费记录和虚构互动数字。
- 页面全部设置 viewport；普通信息页包含页头、主体和页脚，游戏页与社区页采用全屏应用结构。
- 本地图标：`frontend/images/community/` 中包含返回、搜索、用户、商城、礼包、点赞、评论、分享、箭头等 SVG，来源记录见同目录 README。

## JavaScript 效果（不少于 6 项）

| 效果 | 文件 | 用途与触发方式 |
| --- | --- | --- |
| Canvas 游戏交互 | `frontend/game.html` | 点击牌面进行三消，Canvas 实时绘制盘面 |
| 设置本地存储 | `frontend/game.html` | 设置变化时写入 localStorage，刷新后恢复 |
| 收藏本地存储 | `frontend/game.html` | 通关选择奖励后保存职业收藏 |
| 关卡搜索过滤 | `frontend/js/zhang_list.js` | 提交搜索表单后携带关键词请求接口 |
| 难度筛选 | `frontend/js/zhang_list.js` | 选择难度并提交后请求筛选结果 |
| 列表分页 | `frontend/js/zhang_list.js` | 点击页码加载对应数据库分页 |
| 社区 Tab | `frontend/js/zhang_community.js` | 点击最热、最新、官方、游戏介绍切换数据库内容 |
| 表单校验 | `frontend/login.html`、`register.html` | submit 前使用 HTML 约束和 JS 校验 |
| 登录态保持 | `frontend/js/zhang_api.js`、`zhang_common.js` | Token 写入 localStorage，请求自动携带 |
| URL 参数详情 | `frontend/js/zhang_detail.js` | 从 `location.search` 解析 id 并调用详情接口 |
| AI 闯关建议 | `frontend/js/zhang_profile.js` | 登录后点击按钮，后端结合真实战绩调用模型 |

## 动画（不少于 3 项）

| 动画 | 技术 | 触发、时长与缓动 |
| --- | --- | --- |
| 游戏画布与牌面变化 | Canvas + JavaScript | 游戏操作触发，按帧重绘 |
| 首页吉祥物浮动 | CSS `@keyframes zhang_float` | 页面加载自动运行，3.4 秒，ease-in-out，无限循环 |
| 按钮反馈 | CSS transition | hover/active 触发，130 毫秒，ease |
| 游戏进度与弹层 | CSS transition | 状态变化触发，约 0.12–0.3 秒，ease 或 cubic-bezier |

所有动画都支持 `prefers-reduced-motion`，减少动态偏好开启时禁用非必要动画。

## 数据、接口和后台

- 路径 A：Express + MySQL，服务端口 419。
- 统一响应：`{ code, msg, data }`。
- 列表、详情、搜索、注册、登录、个人中心、社区、AI、后台统计与 CRUD 接口详见 `backend/zhang_interface.md`。
- 详情页使用 `detail.html?id=1` 形式，并请求 `GET /api/levels/:id`。
- 后台管理 3 个实体：关卡、职业牌、公告；每个实体有列表、关键词搜索、分页、新增、编辑、删除。
- 后台统计图读取 `GET /api/admin/stats` 的 MySQL 真实数据。
- 管理接口统一经过 `zhang_require_admin`；未登录返回 401。
- 数据库共有 6 张业务表，每张初始至少 8 条业务测试数据；社区扩展迁移将挑战记录增加到 24 条。

## 登录、AI 与安全

- 登录、注册分别有页面和接口。
- Token 保存在 localStorage，刷新后保持登录状态。
- 密码由 Node.js `crypto.scrypt` 加盐哈希存储，不保存明文密码。
- DeepSeek/OpenAI 兼容调用只在后端执行，密钥仅放入被 Git 忽略的 `backend/.env`。
- AI 建议使用玩家真实最高关卡、通关数和最近对局作为上下文。

## 测试与截图建议

运行：

```powershell
npm run course:check
npm run test:course
npm test
```

报告建议截图：

1. 游戏首页与实际通关流程。
2. 关卡列表搜索、分页及 `detail.html?id=1`。
3. 登录、注册、个人中心与 AI 建议结果。
4. 社区参考图和实现图。
5. 后台仪表盘、三个实体列表及任意一次新增/编辑。
6. 浏览器 Network 中列表、详情、搜索、统计和 AI 接口响应。
7. MySQL 六张表与测试数据。
8. Git 提交记录和远程仓库首页。

## 创新和扩展

- 反向构造可解盘面，生成时提供真实可通关路径。
- 关卡签名、最短用时与限流组成反作弊流程。
- 网页、微信小游戏和服务端共享核心规则。
- 通关后随机展示职业东小龙并保存收藏。
- 社区将真实挑战记录组合成高还原度信息流。
- AI 根据玩家真实战绩生成个性化闯关建议。
