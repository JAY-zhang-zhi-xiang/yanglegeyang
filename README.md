# 东小龙消消乐综合平台（高级网页设计 I 三级项目）

学生：张志翔（24002060419）

课程分支：`course-project`

技术路径：原生 HTML/CSS/JavaScript + Node.js/Express + MySQL

课程版在保留原游戏玩法和首页视觉的基础上，增加玩家账户、个人中心、社区、管理后台、MySQL 数据、在线排行榜和 AI 闯关建议。独立关卡列表与详情页已按产品方向移除，关卡由游戏内流程和后台统一管理。

## 运行要求

- Node.js 22.5 或更高版本
- MySQL 8
- Windows PowerShell 或兼容终端

## 首次启动

1. 安装 Node.js 依赖：

   ```powershell
   npm install
   ```

2. 复制 `backend/.env.example` 为 `backend/.env`，填写 MySQL 地址、账号、密码、数据库名及随机 JWT 密钥。该文件只保存在本机，不提交到 Git。

3. 创建课程数据库并导入建表和测试数据：

   ```powershell
   npm run course:sql
   ```

   使用 MySQL 客户端执行生成的 `backend/zhang_database.sql`。该脚本会重建课程业务表；不要在包含需要保留数据的数据库上执行。

4. 启动课程版：

   ```powershell
   npm run course:start
   ```

   Windows 也可以双击根目录的 `start.bat`。

5. 打开：

   - 游戏首页：[http://localhost:419/](http://localhost:419/)
   - 游戏社区：[http://localhost:419/community.html](http://localhost:419/community.html)
   - 游戏公告：[http://localhost:419/announcements.html](http://localhost:419/announcements.html)
   - 职业图鉴：[http://localhost:419/album.html](http://localhost:419/album.html)
   - 管理后台：[http://localhost:419/admin.html](http://localhost:419/admin.html)
   - 服务健康检查：[http://localhost:419/api/health](http://localhost:419/api/health)

## 测试账号

首次导入课程数据库后可使用：

- 玩家：`player01` / `Zhang123456`
- 管理员：`admin` / `Admin123456`

这些是本地课程测试账号。部署或公开发布前应更改账号密码、数据库凭据和 JWT 密钥。

## 页面与交互

前台功能页共 8 个：游戏首页/玩法、游戏社区、游戏公告列表、公告详情、职业图鉴、登录、注册、个人中心。`index.html` 仅为跳转入口，不计入 8 页；管理后台另计。独立关卡列表和详情保持删除。

公告提供数据库关键词搜索和分页，`announcement.html?id=公告ID` 加载同一公告表的已发布内容，返回列表时保留关键词与页码。图鉴提供职业名称搜索、类别筛选和可用键盘关闭的大图对话框。公告和卡牌均由既有后台维护，未发布公告和停用卡牌不会公开展示。三个新增页面适配 PC 与手机。

JavaScript 效果包括游戏操作与设置保存、在线关卡加载、真实排行榜、社区分类 Tab、点赞/取消点赞、评论弹层与发布、分享动态链接、登录注册校验、登录状态保持及 AI 闯关建议。点赞和评论按登录用户保存到 MySQL，列表数字来自数据库；访客可看评论，需登录后互动。分享优先调用设备系统分享，桌面端则复制动态地址。游戏通过 `/api/game/*` 兼容接口读取 MySQL 关卡和成绩；登录玩家的通关成绩会写入排行榜，游客可以查看排行榜但不会写入成绩。

动画包括游戏 Canvas 绘制、吉祥物 CSS 关键帧浮动、按钮和界面状态的 CSS transition。静态图片与 SVG 图标存放于 `frontend/images/`，前端不依赖 CDN、UI 框架或前端构建框架。

## 后端与数据库

- 课程内容接口使用 `/api/` 前缀和 `{ code, msg, data }` 响应结构；`/api/game/*` 保留原游戏协议。
- 关卡列表支持关键词、难度、分页；详情按 ID 查询。
- 后台管理关卡、职业卡牌和公告三类实体，支持列表、搜索、分页和 CRUD。
- 管理统计图表由 MySQL 查询结果驱动；管理接口使用管理员 Token 鉴权。
- AI 闯关建议由后端调用 OpenAI 兼容接口；API Key 仅保存在 `backend/.env`。
- 数据库结构、初始化数据和后续迁移记录见 `backend/zhang_database.md`、`backend/migrations/`。
- 接口清单和请求/响应示例见 `backend/zhang_interface.md`。

## 验证命令

```powershell
npm run course:check
npm run test:course
npm test
```

`test:course` 使用当前课程数据库验证服务健康、游戏在线加载、排行榜、旧关卡页重定向、关卡数据接口、社区分类、点赞和评论的鉴权/写入/读取/取消，以及未登录后台接口拦截。互动接口回归测试会清理临时评论和点赞，不留下模拟互动量。执行前需准备 MySQL、导入课程 SQL 并配置 `backend/.env`。`npm test` 还会运行原游戏网页、核心规则、API、小程序与管理后台回归测试。

## 课程开发记录与提交材料

- 项目规范：`AGENTS.md`
- AI 提示词：`zhangzhixiang_prompt.md`
- 接口文档：`backend/zhang_interface.md`
- 数据库文档：`backend/zhang_database.md`

项目报告已按课程模板生成，并随新增页面同步截图和页面数量。演示视频仍需学生本人出镜或语音讲解，时长 1–3 分钟。当前仅核实本地运行，不将 localhost 写为公网发布证明。
