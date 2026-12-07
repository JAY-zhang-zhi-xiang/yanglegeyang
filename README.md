# 羊了个羊 · 职业牌

## 课程版信息

> 课程版分支：`course-project`  
> 学生：张志翔（24002060419）

课程版保留原游戏页面、玩法和视觉资源，并增加多页面前台、普通用户注册登录、URL 参数详情页、个人中心、MySQL 数据库、三实体后台 CRUD、真实统计图表和大模型闯关建议。

### 课程版目录与运行

```text
frontend/                       原生 HTML、CSS、JavaScript 前台
  index.html                    原游戏风格首页
  list.html / detail.html       关卡列表与 URL 参数详情
  login.html / register.html    玩家登录与注册
  profile.html                  成绩、收藏和 AI 建议
  game.html                     原版游戏页面和玩法
  admin.html                    仪表盘和三实体 CRUD
backend/                        Express + MySQL 后端
AGENTS.md                       项目规则
zhangzhixiang_prompt.md         AI 提示词记录
```

1. 复制 `backend/.env.example` 为 `backend/.env` 并填写本地数据库配置。
2. 执行 `npm install`。
3. 执行 `npm run course:sql` 生成 `backend/zhang_database.sql`，再用 MySQL 8 执行该 SQL。
4. 执行 `npm run course:start`，访问 `http://localhost:419/`。

课程测试账号密码为 `Zhang123456`；管理员账号为 `admin`，初始密码为 `Admin123456`。发布前必须更换管理员密码、数据库密码和 `ZHANG_JWT_SECRET`。配置 `ZHANG_LLM_API_KEY` 后，个人中心可调用 OpenAI 兼容接口生成闯关建议。

## 原项目说明

三端一后台的完整可部署项目：**网页端（H5）+ 微信小游戏端 + 管理后台 + Node 后端**。

- 用你自己的 26 张职业壁纸做牌面
- 玩法同羊了个羊：堆叠牌、7 格槽位、同图案凑三张消除
- 关卡由后台配置、服务端下发种子、三端共用同一套生成算法
- 生成算法**反向构造**：先造出一条可通关路线，再生成盘面，所以每一关都保证有解
- 零第三方依赖（Node 24 内置 `node:sqlite` / `node:crypto` / `node:http`），部署时连 `npm install` 都不需要

---

## 一、目录结构

```
app/
├── server/                 后端（零依赖）
│   ├── index.js            入口：装路由 + 托管 web/ 和 admin/
│   ├── http.js             迷你 HTTP 框架（路由/JSON/静态/CORS）
│   ├── db.js               SQLite 建表 + 种子数据
│   ├── util.js             JWT / scrypt / 关卡签名 / 限流
│   └── api/
│       ├── game.js         玩家端 API
│       └── admin.js        管理端 API
├── web/                    网页端（直接双击也能玩，会自动降级离线模式）
│   ├── index.html          游戏本体
│   ├── api.js              接口适配层
│   ├── core.js             规则引擎（由 shared/ 同步）
│   └── img/                26 张牌面
├── wx/                     微信小游戏端
│   ├── game.js / game.json / project.config.json
│   └── js/{core,main,api,config}.js
├── admin/index.html        管理后台（原生 JS SPA，零构建）
├── shared/core.js          规则引擎唯一源
├── scripts/                同步脚本 + 四个自动化测试
├── deploy/                 Dockerfile / docker-compose / nginx.conf
└── data/                   运行时生成：app.db（SQLite）
```

---

## 二、本地跑起来

```bash
cd app
npm start
```

输出会告诉你三个地址：

| 入口 | 地址 |
|---|---|
| 网页端游戏 | http://localhost:8787/ |
| 管理后台 | http://localhost:8787/admin/ |
| 健康检查 | http://localhost:8787/api/healthz |

**管理员账号**：首次启动时用环境变量 `ADMIN_USER` / `ADMIN_PASS` 创建，默认 `admin` / `admin123`。
登录后第一件事去「系统设置 → 修改密码」改掉。

---

## 三、管理后台能做什么

| 模块 | 功能 |
|---|---|
| **仪表盘** | 总玩家、今日活跃、总对局、通关率；近 7 天对局趋势柱状图；每关的对局数/通关率/平均用时 |
| **关卡管理** | 增删改关卡；调图案种类、每种张数、层数、网格、张力；**保存前自动试算**（能否生成、初始可点数、槽位峰值、试算耗时）；一键换种子；上下线 |
| **牌面素材** | 上传/改名/删除牌面图，上传会同时写进 `web/img/` 和 `wx/images/` |
| **排行榜** | 按关卡查看 Top 50 与通关次数 |
| **玩家** | 分页+搜索（昵称/设备号），看最高关、通关数、活跃时间 |
| **对局记录** | 按关卡、结果筛选，看用时/步数 |
| **系统设置** | 游戏内公告（开关）、排行榜开关、新玩家开关、**关卡模式**（每人一套 / 全体统一 / 每局随机）、改密码 |

**关卡编辑器的"试算"是个关键设计**：后台调参数时，服务端会用 `shared/core.js` 真的跑一遍生成流程，告诉你这套参数能不能生成、开局有多少张可点、解法路线上槽位峰值多少。放不下的参数（比如 26 种 × 30 张塞进 4×4 网格）会直接拒绝保存。

---

## 四、微信小游戏端

### 导入

1. 装[微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 导入项目 → 目录选 `app/wx`
3. AppID 点「测试号」或填你自己的小游戏 AppID
4. 编译即可

### 连后端（**必做**）

改 `wx/js/config.js`：

```js
module.exports = {
  API_BASE: 'https://game.your-domain.com',   // ← 你的 HTTPS 域名，不要带结尾斜杠
  PLATFORM: 'wx'
};
```

然后到微信公众平台 → 开发 → 开发管理 → 服务器域名，把该域名加进：

- **request 合法域名**
- **downloadFile 合法域名**（牌面素材走网络图时需要）

⚠️ 微信只认 **HTTPS + 已备案域名**，`localhost` / IP 只能在开发者工具里勾「不校验合法域名」时用。

没连上后端也不会白屏：小游戏会自动降级成「离线模式」，用本地 2 关参数照常玩，只是不上榜。

### 发布

开发者工具 → 上传 → 公众平台「版本管理」→ 提交审核 → 通过后发布。
材料按后台提示准备（小游戏类目、软著等，部分类目还要版号）。想先内测就把版本设为「体验版」，加体验成员即可，不用等审核。

---

## 五、网页端

`http://你的域名/` 直接开玩，响应式，手机浏览器也适配。

- 后端活着 → 正常拉关卡、上榜
- 后端挂了 → 自动切离线模式（用内置 2 关参数），顶部提示，不白屏

如果网页端要单独部署到别的域名（比如静态托管），在 `index.html` 里加一行：

```html
<script>window.__API_BASE__ = 'https://api.your-domain.com';</script>
```

同时后端要把 `CORS_ORIGIN` 设为那个域名。

---

## 六、关键设计

### 1. 为什么每一关都保证有解

羊了个羊被骂的核心原因是**随机生成可能根本无解**。这里的 `shared/core.js` 反过来做：

```
每一步：从【当前可点】的牌里取一张 → 指定图案 → 进槽位（真实计数）
        凑齐 3 张就消 → 槽位全程 ≤ 7
=> 走完这条序列，牌必然清空，而且从没爆过槽
```

因为过程中槽位从没超过 7，**这条序列本身就是一条 100% 可通关的路线**。副产品是图案天然被打散在不同层——同层的同图案不会恰好三张（那样太好消）。

洗牌道具也走同一套构造逻辑：对剩余牌重新跑一遍，图案配比不变、槽位状态继承，所以洗完仍必然可解。

### 2. 两关制与难度曲线

| 关卡 | 配置 | 张数 | 层数 | 定位 |
|---|---|---|---|---|
| 第 1 关 · 轻松入门 | 3 种 × 3 张，3×3 | 9 | 1 | 教学关，熟悉规则 |
| 第 2 关 · 叠牌挑战 | 15 种 × 6 张，7×8 | 90 | 5 | 终局挑战（但一定有解） |

过完第 2 关即可领取东小龙奖励。没有充值、没有广告、没有复活付费——道具各 1 次，用完就是没有。

难度靠 `tension` 参数调，**数值越低越难**：构造时是 `rnd() > tension` 才开新坑，所以 tension 越低越爱「开新坑」，槽位涨得越快，越像羊了个羊。
（后台关卡编辑器里也是这么标的，别调反了。）

想改难度直接去后台改关卡，或者增加新关卡——客户端不写死关数，加几关就能玩几关。

### 3. 每个玩家玩到的盘面

**默认不是所有人同一关。** 后台「系统设置 → 关卡模式」三选一：

| 模式 | 效果 | 适合 |
|---|---|---|
| `per_player`（默认） | 每个玩家、每一关，**当天一套专属盘面**；同一天重开还是这盘 | 像羊了个羊；刷不到好手气，榜单也还算能比 |
| `shared` | 所有人同一盘面（原来的行为） | 每日挑战 / 竞速榜，可比性最好 |
| `per_play` | 每开一局换一套盘面 | 最随机，但玩家能反复重开刷简单盘 |

`per_player` 的 seed 是算出来的，不是存的：

```
seed = HMAC(SIGN_SECRET, device + "|" + 关卡id + "|" + UTC天数)
```

因此：换玩家 → 盘面不同；同一人同一天重开 → 盘面一样（防刷）；第二天 → 自动换新。

**服务端依然不存盘面。** 下发关卡时把 seed 一起签进 `sig`，上报时客户端把 seed 带回来重新验签——改 seed 签名就对不上。`per_player` 模式还会再核一次「这个 seed 是不是这个设备今天就该有的那个」，所以拿别人的签名、或者把昨天的局今天补报，都会被 403 挡掉。

代价是不同玩家的盘面难度略有差异（都是同一套参数生成的，方差不大），排行榜上严格说是「近似公平」。要绝对公平就切 `shared`。

### 4. 三端怎么保证一模一样

所有端都 `require` 同一份 `shared/core.js`，用同一份 `{types, per_type, layers, cols, rows, tension, seed}`。
**在同一个 seed 下**，三端算出来的盘面逐张一致——这是服务端敢只存种子、不存盘面的前提。

改完 `shared/core.js` 执行：

```bash
npm run sync     # 同步到 web/ 和 wx/js/
```

### 5. 反作弊

服务端不存盘面，只存配置 + 种子，靠三层校验：

| 手段 | 说明 |
|---|---|
| 关卡签名 | 下发关卡时附带 `HMAC(secret, 关卡参数)`，上报时验签，伪造参数直接 403 |
| 最短用时 | 每张牌至少 `MIN_MS_PER_TILE` 毫秒（默认 180），比如 156 张牌至少 28 秒，更快判为异常 |
| 限流 | 按 IP 对 bootstrap / start / finish / login 分别限流，登录另有 12 次/分钟防爆破 |

够挡住脚本刷榜和历史遗留的 `console` 改数据，真要铁桶还得上行为校验——这个规模用不着。

---

## 七、API

### 玩家端（无需登录，用设备号）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/game/bootstrap?device=&platform=` | 一次拿全：关卡列表（含种子+签名）、配置、素材、玩家信息 |
| POST | `/api/game/start` | 开始一关，服务端再验一遍参数可解性，返回最短时限 |
| POST | `/api/game/finish` | 上报结果：验签 → 查时限 → 写库 → 返回排名 |
| GET | `/api/game/leaderboard?levelId=&limit=` | 榜单（每人取最快一次） |
| GET | `/api/game/profile?device=` | 个人资料 + 最近 10 局 + 各关最好成绩 |
| POST | `/api/game/nickname` | 改昵称 |

### 管理端（Bearer Token）

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/api/admin/login` | 登录拿 token（7 天） |
| GET | `/api/admin/stats` | 仪表盘全量数据 |
| GET/POST/PUT/DELETE | `/api/admin/levels[/:id]` | 关卡 CRUD（写入前自动试算） |
| POST | `/api/admin/levels/preview` | 只试算不落库 |
| POST | `/api/admin/levels/:id/seed` | 换种子 |
| GET/POST/PUT/DELETE | `/api/admin/assets[/:id]` | 素材管理（图片走 base64 JSON） |
| GET | `/api/admin/players` `/api/admin/plays` `/api/admin/leaderboard` | 分页查询 |
| GET/PUT | `/api/admin/config` | 公告与开关 |
| POST | `/api/admin/password` | 改密码 |

---

## 八、部署

### 方式 A：Docker（推荐）

```bash
cd app

# 1. 改 deploy/docker-compose.yml 里的两个密钥和初始管理员密码
# 2. 起
docker compose -f deploy/docker-compose.yml up -d --build

# 3. 看日志确认启动
docker compose -f deploy/docker-compose.yml logs -f
```

数据落在 `app/data/app.db`，删容器不丢数据。

### 方式 B：直接跑

```bash
# Node 24+
export PORT=8787
export JWT_SECRET="换成随机长字符串"
export SIGN_SECRET="换成随机长字符串"
export ADMIN_USER=admin
export ADMIN_PASS="你的初始密码"
node server/index.js
```

用 systemd / pm2 守护即可（没有依赖，`pm2 start server/index.js` 就行）。

### 反向代理 + HTTPS

`deploy/nginx.conf` 是现成配置：反代 Node、静态图片交给 nginx、给管理后台留了 IP 白名单的位置。

```bash
sudo cp deploy/nginx.conf /etc/nginx/conf.d/sheep.conf
sudo sed -i 's/your-domain.com/你的域名/g' /etc/nginx/conf.d/sheep.conf
sudo certbot --nginx -d 你的域名
sudo nginx -s reload
```

### 环境变量

| 变量 | 默认 | 说明 |
|---|---|---|
| `PORT` | 8787 | 监听端口 |
| `HOST` | 0.0.0.0 | 监听地址 |
| `DATA_DIR` | `./data` | SQLite 存放目录 |
| `JWT_SECRET` | dev 占位 | **上线必改**，管理端 token 签名 |
| `SIGN_SECRET` | dev 占位 | **上线必改**，关卡签名 |
| `ADMIN_USER` / `ADMIN_PASS` | admin / admin123 | 只在库为空时创建 |
| `CORS_ORIGIN` | `*` | 允许的来源，多个用逗号分隔 |
| `MIN_MS_PER_TILE` | 180 | 反作弊最短每张耗时 |
| `TRUST_PROXY` | 0 | 在 nginx 后设为 1，否则限流拿到的是代理 IP |

---

## 九、测试

```bash
npm test            # 跑全部四套（约 1 分钟）
npm run test:api    # 后端 56 项：接口、反作弊、CRUD、静态、目录穿越
npm run test:wx     # 小游戏 17 项：mock wx + 真后端，通关上报上榜
npm run test:web    # 网页端 16 项：headless Chrome 真跑一局
npm run test:admin  # 管理端 15 项：真登录 + 遍历所有视图
```

全部自带临时数据库，不碰你的 `data/`。

当前实测：**107 / 107 全绿**。

---

## 十、常见问题

**小程序白屏 / 一直转圈**
看 `wx/js/config.js` 的 `API_BASE` 是否填了 https 域名，微信后台有没有把这个域名加进 request 合法域名。

**管理后台登录后一片空白**
打开控制台看 `/api/admin/stats` 是否 401 —— token 过期了，重新登录即可。

**改了关卡参数，玩家端没变化**
关卡配置是 `bootstrap` 时下发的，玩家重新进一局就生效。浏览器强刷一次。

**想让更多人一起冲榜**
后台「关卡管理 → 换种子」，所有玩家的盘面会统一换新。

**图片想换**
后台「牌面素材 → 上传」，会同时写进 `web/img/` 和 `wx/images/`；小程序端重新上传代码包即可。
