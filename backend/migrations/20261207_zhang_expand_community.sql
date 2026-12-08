-- 姓名：张志翔 | 学号：24002060419
-- 日期：2026-12-07 | 开发模型：GPT-5 Codex
-- 用途：扩充社区页面的真实数据库测试记录，可重复执行。

USE zhang_dongloong_game;

INSERT INTO zhang_announcements
  (zhang_title, zhang_content, zhang_status, zhang_publish_at, zhang_created_at, zhang_updated_at)
SELECT zhang_seed.zhang_title, zhang_seed.zhang_content, 'published',
  zhang_seed.zhang_publish_at, zhang_seed.zhang_publish_at, NOW()
FROM (
  SELECT '限时挑战说明' AS zhang_title, '限时挑战会记录完成时间和操作步数，成绩将参与最热排序。' AS zhang_content, DATE_SUB(NOW(), INTERVAL 1 DAY) AS zhang_publish_at
  UNION ALL
  SELECT '道具使用提示', '撤回、移出和洗牌每局均有使用次数限制，请在关键时刻使用。', DATE_SUB(NOW(), INTERVAL 2 DAY)
  UNION ALL
  SELECT '收藏系统说明', '完成终局关卡后可选择职业东小龙，并在个人中心查看收藏。', DATE_SUB(NOW(), INTERVAL 3 DAY)
) AS zhang_seed
WHERE NOT EXISTS (
  SELECT 1 FROM zhang_announcements zhang_existing
  WHERE zhang_existing.zhang_title = zhang_seed.zhang_title
);

INSERT INTO zhang_plays
  (zhang_user_id, zhang_level_id, zhang_result, zhang_duration_ms, zhang_steps, zhang_created_at)
SELECT zhang_seed.zhang_user_id, zhang_seed.zhang_level_id, zhang_seed.zhang_result,
  zhang_seed.zhang_duration_ms, zhang_seed.zhang_steps, zhang_seed.zhang_created_at
FROM (
  SELECT 1 AS zhang_user_id, 2 AS zhang_level_id, 'win' AS zhang_result, 55000 AS zhang_duration_ms, 18 AS zhang_steps, DATE_SUB(NOW(), INTERVAL 2 HOUR) AS zhang_created_at
  UNION ALL SELECT 2, 3, 'win', 83000, 27, DATE_SUB(NOW(), INTERVAL 4 HOUR)
  UNION ALL SELECT 3, 2, 'win', 58000, 19, DATE_SUB(NOW(), INTERVAL 6 HOUR)
  UNION ALL SELECT 4, 5, 'lose', 148000, 41, DATE_SUB(NOW(), INTERVAL 8 HOUR)
  UNION ALL SELECT 5, 2, 'win', 61000, 20, DATE_SUB(NOW(), INTERVAL 10 HOUR)
  UNION ALL SELECT 6, 7, 'win', 302000, 91, DATE_SUB(NOW(), INTERVAL 12 HOUR)
  UNION ALL SELECT 7, 3, 'lose', 96000, 29, DATE_SUB(NOW(), INTERVAL 14 HOUR)
  UNION ALL SELECT 8, 8, 'win', 265000, 78, DATE_SUB(NOW(), INTERVAL 16 HOUR)
  UNION ALL SELECT 1, 3, 'lose', 74000, 24, DATE_SUB(NOW(), INTERVAL 18 HOUR)
  UNION ALL SELECT 2, 4, 'win', 118000, 33, DATE_SUB(NOW(), INTERVAL 20 HOUR)
  UNION ALL SELECT 3, 4, 'win', 126000, 35, DATE_SUB(NOW(), INTERVAL 22 HOUR)
  UNION ALL SELECT 4, 6, 'win', 226000, 69, DATE_SUB(NOW(), INTERVAL 26 HOUR)
  UNION ALL SELECT 5, 3, 'win', 89000, 27, DATE_SUB(NOW(), INTERVAL 30 HOUR)
  UNION ALL SELECT 6, 8, 'lose', 337000, 98, DATE_SUB(NOW(), INTERVAL 34 HOUR)
  UNION ALL SELECT 7, 4, 'win', 132000, 36, DATE_SUB(NOW(), INTERVAL 38 HOUR)
  UNION ALL SELECT 8, 5, 'win', 154000, 44, DATE_SUB(NOW(), INTERVAL 42 HOUR)
) AS zhang_seed
WHERE NOT EXISTS (
  SELECT 1 FROM zhang_plays zhang_existing
  WHERE zhang_existing.zhang_user_id = zhang_seed.zhang_user_id
    AND zhang_existing.zhang_level_id = zhang_seed.zhang_level_id
    AND zhang_existing.zhang_duration_ms = zhang_seed.zhang_duration_ms
    AND zhang_existing.zhang_steps = zhang_seed.zhang_steps
);

