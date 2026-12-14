# 张志翔项目接口文档

姓名：张志翔  
学号：24002060419  
说明：接口创建或修改后按时间顺序追加，禁止覆盖历史记录。

| 接口路径 | HTTP 方法 | 请求参数与示例 | 响应格式与 JSON 示例 | 修改时间 |
| --- | --- | --- | --- | --- |
| `/api/health` | GET | 无 | `{"code":0,"msg":"服务正常","data":{"zhang_database":"connected"}}` | 2026-12-07 |
| `/api/auth/register` | POST | `{"zhang_username":"player08","zhang_nickname":"晨光","zhang_password":"Zhang123456"}` | `{"code":0,"msg":"注册成功","data":{"zhang_user":{"zhang_id":9}}}` | 2026-12-07 |
| `/api/auth/login` | POST | `{"zhang_username":"player01","zhang_password":"Zhang123456"}` | `{"code":0,"msg":"登录成功","data":{"zhang_token":"...","zhang_user":{"zhang_id":1}}}` | 2026-12-07 |
| `/api/auth/me` | GET | Header：`Authorization: Bearer token` | `{"code":0,"msg":"操作成功","data":{"zhang_user":{"zhang_id":1}}}` | 2026-12-07 |
| `/api/levels` | GET | `?zhang_page=1&zhang_size=6&zhang_keyword=职业&zhang_difficulty=normal` | `{"code":0,"msg":"操作成功","data":{"zhang_list":[],"zhang_total":0,"zhang_page":1,"zhang_size":6}}` | 2026-12-07 |
| `/api/levels/:zhang_id` | GET | 路径示例：`/api/levels/2` | `{"code":0,"msg":"操作成功","data":{"zhang_level":{"zhang_id":2,"zhang_name":"农场叠牌"}}}` | 2026-12-07 |
| `/api/profile` | GET | Header：`Authorization: Bearer token` | `{"code":0,"msg":"操作成功","data":{"zhang_user":{},"zhang_plays":[],"zhang_collections":[]}}` | 2026-12-07 |
| `/api/ai/advice` | POST | Header：`Authorization: Bearer token` | `{"code":0,"msg":"AI 建议生成成功","data":{"zhang_advice":"...","zhang_model":"deepseek-chat"}}` | 2026-12-07 |
| `/api/admin/stats` | GET | 管理员 Bearer Token | `{"code":0,"msg":"操作成功","data":{"zhang_users":8,"zhang_plays":8,"zhang_win_rate":75,"zhang_levels":8,"zhang_daily":[]}}` | 2026-12-07 |
| `/api/admin/:zhang_entity` | GET | 实体为 `levels`、`cards`、`announcements`；参数：`zhang_page`、`zhang_size`、`zhang_keyword` | `{"code":0,"msg":"操作成功","data":{"zhang_list":[],"zhang_total":8,"zhang_page":1,"zhang_size":10}}` | 2026-12-07 |
| `/api/admin/:zhang_entity` | POST | 管理员 Token；Body 为该实体允许字段 | `{"code":0,"msg":"新增成功","data":{"zhang_item":{"zhang_id":9}}}` | 2026-12-07 |
| `/api/admin/:zhang_entity/:zhang_id` | PUT | 管理员 Token；Body 为需要修改的字段 | `{"code":0,"msg":"修改成功","data":{"zhang_item":{"zhang_id":9}}}` | 2026-12-07 |
| `/api/admin/:zhang_entity/:zhang_id` | DELETE | 管理员 Token；路径示例：`/api/admin/announcements/9` | `{"code":0,"msg":"删除成功","data":{"zhang_deleted":true}}` | 2026-12-07 |
| `/api/community` | GET | `?zhang_category=new`；分类支持 `hot`、`new`、`official`、`intro` | `{"code":0,"msg":"操作成功","data":{"zhang_category":"new","zhang_summary":{},"zhang_items":[]}}` | 2026-12-07 |
| `/api/game/bootstrap` | GET | `?device=webxxxx&platform=web&nickname=玩家`；可选 Bearer Token | `{"player":{},"config":{},"levels":[],"assets":[]}` | 2026-12-10 |
| `/api/game/start` | POST | `{"device":"webxxxx","levelId":1,"platform":"web"}` | `{"level":{},"preview":{"solvable":true}}` | 2026-12-10 |
| `/api/game/finish` | POST | 对局结果、关卡 seed 与签名；登录 Token 用于保存成绩 | `{"saved":true,"best":24000,"rank":1}` | 2026-12-10 |
| `/api/game/leaderboard` | GET | `?levelId=1&limit=20` | `{"list":[{"rank":1,"nickname":"小龙芽芽","durationMs":24000}]}` | 2026-12-10 |
| `/api/game/profile` | GET | 可选 Bearer Token | `{"player":{},"recent":[],"bests":[]}` | 2026-12-10 |
| `/api/game/nickname` | POST | `{"device":"webxxxx","nickname":"新昵称"}`；登录后写入账户 | `{"nickname":"新昵称","saved":true}` | 2026-12-10 |

## 2026-12-10 补充公告与职业图鉴

| 接口 | 方法 | 参数 | 响应与规则 |
| --- | --- | --- | --- |
| `/api/announcements` | GET | `zhang_keyword`、`zhang_page`（默认 1）、`zhang_size`（默认 6，最多 24） | `{code:0,msg,data:{zhang_list,zhang_total,zhang_page,zhang_size}}`；仅查询已发布且发布时间已到的公告，按时间及 ID 倒序 |
| `/api/announcements/:zhang_id` | GET | 正整数 ID | `{code:0,msg,data:{zhang_item}}`；无效 ID 返回 400，不存在、草稿、未到发布时间返回 404 |
| `/api/cards` | GET | `zhang_keyword`、`zhang_category`、`zhang_page`、`zhang_size` | `{code:0,msg,data:{zhang_list,zhang_total,zhang_page,zhang_size,zhang_categories}}`；只返回启用卡牌及其分类 |

页面关系：`game.html → announcements.html → announcement.html?id=公告ID`；`album.html` 展示职业卡牌。数据复用现有公告、卡牌表及三实体后台，无新增表、无新增演示数据。所有搜索使用参数化查询，分页参数必须是合法整数。

## 2026-12-13 社区点赞与评论

| 接口 | 方法 | 鉴权 | 参数与行为 | 响应 |
| --- | --- | --- | --- | --- |
| `/api/community` | GET | 可选 Bearer Token | 已登录时返回每条对局动态的数据库点赞/评论数及当前用户点赞状态；访客返回真实数量和未点赞状态 | `{code:0,msg,data:{zhang_items:[{zhang_id,zhang_like_count,zhang_comment_count,zhang_is_liked}]}}` |
| `/api/community/:zhang_play_id/like` | POST | 必须登录 | 点赞/取消点赞切换；同一用户对同一动态唯一 | `{code:0,msg:"已点赞",data:{zhang_is_liked,zhang_like_count}}` |
| `/api/community/:zhang_play_id/comments` | GET | 无 | `zhang_page` 默认 1，`zhang_size` 默认 20，最多 50；返回真实评论及作者 | `{code:0,msg,data:{zhang_list,zhang_total,zhang_page,zhang_size}}` |
| `/api/community/:zhang_play_id/comments` | POST | 必须登录 | `{zhang_content}`，1 至 500 字；内容以纯文本转义展示 | `{code:0,msg:"评论已发布",data:{zhang_comment_id}}` |

点赞与评论分别写入 `zhang_community_likes`、`zhang_community_comments`，通过动态/用户外键关联 MySQL 数据。新表开始为空，不预设虚构互动量；自动化测试产生的临时记录会在测试结束后删除。

