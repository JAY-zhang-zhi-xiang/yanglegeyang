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

