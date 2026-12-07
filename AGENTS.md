# 项目开发规则

## 项目信息

- 项目名称：东小龙消消乐综合平台
- 学生姓名：张志翔
- 学号：24002060419
- 课程分支：course-project

## 项目结构与技术栈

- `frontend/`：原生 HTML、CSS、JavaScript，不使用前端框架、第三方 UI 库或 CDN。
- `frontend/css/`：页面样式；`frontend/js/`：页面逻辑；`frontend/fonts/`：本地图标字体；`frontend/images/`：本地图片。
- `backend/`：Node.js、Express、MySQL，采用 RESTful 接口和 MVC 分层。
- 所有业务接口使用 `/api/` 前缀，课程版服务端口固定为 `419`。
- Express 使用 `express.static` 托管 `frontend/`。
- 数据库配置只允许写入 `backend/.env`，该文件不得提交。
- 每张业务表至少提供 8 条具有真实业务意义的测试数据。

## 命名与注释

- 新增 CSS 类名、JavaScript 变量、JavaScript 函数、数据库表名和字段相关命名统一以 `zhang_` 开头。
- 新增源代码文件必须在头部注明姓名、学号、日期和开发使用的大模型。
- HTML 文件的 `class` 使用 `zhang_` 前缀；`id` 在不影响原游戏兼容性的前提下使用该前缀。
- 历史游戏源码暂时保持原命名，迁移时逐步适配，不做与课程要求无关的重写。

## 接口与数据

- 统一响应格式为 `{ "code": 0, "msg": "提示信息", "data": {} }`。
- `code = 0` 表示成功，非 0 表示失败。
- 创建或修改接口后，追加记录到 `backend/zhang_interface.md`。
- 建表、改表或插入测试数据后，按执行顺序追加 SQL 到 `backend/zhang_database.md`。
- 服务器响应和错误需要分别通过 `console.log` 和 `console.error` 输出到浏览器控制台。

## 页面与记录

- 新建普通 HTML 页面后，在 `frontend/index.html` 增加入口；详情页除外。
- 每次 AI 开发指令追加记录到 `zhangzhixiang_prompt.md`，禁止覆盖已有记录。
- 静态图片、字体、图标全部使用本地资源。
- 不提交 `node_modules/`、`.env`、运行数据库、测试日志或临时产物。

## 质量要求

- 每项功能必须有可复现的验证方式。
- 修改旧功能前先运行基线测试，修改后再次运行相关测试。
- 保持原游戏版本可恢复，课程版改动仅在 `course-project` 分支进行。
