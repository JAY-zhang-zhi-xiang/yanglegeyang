# 东小龙消消乐综合平台（高级网页设计 I 三级项目）

学生：张志翔（24002060419）

课程分支：`course-project`

技术路径：原生 HTML/CSS/JavaScript + Node.js/Express + MySQL

课程版在保留原游戏玩法和首页视觉的基础上，增加关卡列表与详情、玩家账户、个人中心、社区、管理后台、MySQL 数据、接口和 AI 闯关建议。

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
   - 关卡列表：[http://localhost:419/list.html](http://localhost:419/list.html)
   - 游戏社区：[http://localhost:419/community.html](http://localhost:419/community.html)
   - 管理后台：[http://localhost:419/admin.html](http://localhost:419/admin.html)
   - 服务健康检查：[http://localhost:419/api/health](http://localhost:419/api/health)

## 测试账号

首次导入课程数据库后可使用：

- 玩家：`player01` / `Zhang123456`
- 管理员：`admin` / `Admin123456`

这些是本地课程测试账号。部署或公开发布前应更改账号密码、数据库凭据和 JWT 密钥。

## 页面与交互

前台页面：游戏首页/玩法、关卡列表、URL 参数详情、登录、注册、个人中心、游戏社区；另有管理后台页面。

JavaScript 效果包括游戏操作与设置保存、关卡关键词搜索、难度筛选、列表分页、社区分类 Tab、登录注册校验、登录状态保持及 AI 闯关建议。详情页通过 `detail.html?id=关卡ID` 加载数据库详情。

动画包括游戏 Canvas 绘制、吉祥物 CSS 关键帧浮动、按钮和界面状态的 CSS transition。静态图片与 SVG 图标存放于 `frontend/images/`，前端不依赖 CDN、UI 框架或前端构建框架。

## 后端与数据库

- 接口统一使用 `/api/` 前缀和 `{ code, msg, data }` 响应结构。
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

`test:course` 使用当前课程数据库验证服务健康、关卡列表/详情/搜索、社区分类以及未登录后台接口拦截。执行前需准备 MySQL、导入课程 SQL 并配置 `backend/.env`。`npm test` 还会运行原游戏网页、核心规则、API、小程序与管理后台回归测试。

## 课程开发记录与提交材料

- 项目规范：`AGENTS.md`
- AI 提示词：`zhangzhixiang_prompt.md`
- 接口文档：`backend/zhang_interface.md`
- 数据库文档：`backend/zhang_database.md`

项目报告和演示视频由学生本人完成并提交。报告需按课程模板包含页面运行截图、参考图、接口/数据库/后台/发布及 AI 使用佐证；视频需为 1–3 分钟 MP4，并由本人出镜或语音讲解。
