# 张志翔项目数据库文档

姓名：张志翔  
学号：24002060419  
数据库：MySQL  
说明：SQL 必须按执行顺序追加，最终仅凭本文件即可完整重建数据库。

```sql
CREATE DATABASE IF NOT EXISTS zhang_dongloong_game
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE zhang_dongloong_game;

SET NAMES utf8mb4;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS zhang_community_comments;
DROP TABLE IF EXISTS zhang_community_likes;
DROP TABLE IF EXISTS zhang_user_collections;
DROP TABLE IF EXISTS zhang_plays;
DROP TABLE IF EXISTS zhang_announcements;
DROP TABLE IF EXISTS zhang_cards;
DROP TABLE IF EXISTS zhang_levels;
DROP TABLE IF EXISTS zhang_users;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE IF NOT EXISTS zhang_users (
  zhang_id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  zhang_username VARCHAR(20) NOT NULL UNIQUE,
  zhang_password VARCHAR(100) NOT NULL,
  zhang_nickname VARCHAR(20) NOT NULL,
  zhang_avatar VARCHAR(255) NOT NULL DEFAULT 'images/ui/mascot-win.png',
  zhang_role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  zhang_highest_level INT NOT NULL DEFAULT 0,
  zhang_total_wins INT NOT NULL DEFAULT 0,
  zhang_created_at DATETIME NOT NULL,
  zhang_updated_at DATETIME NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS zhang_levels (
  zhang_id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  zhang_name VARCHAR(40) NOT NULL,
  zhang_summary VARCHAR(160) NOT NULL,
  zhang_description TEXT NOT NULL,
  zhang_difficulty ENUM('easy', 'normal', 'hard', 'expert') NOT NULL,
  zhang_types INT NOT NULL,
  zhang_per_type INT NOT NULL,
  zhang_layers INT NOT NULL,
  zhang_cols INT NOT NULL DEFAULT 7,
  zhang_rows INT NOT NULL DEFAULT 8,
  zhang_tension DECIMAL(4,2) NOT NULL DEFAULT 0.55,
  zhang_cover_image VARCHAR(255) NOT NULL,
  zhang_enabled TINYINT(1) NOT NULL DEFAULT 1,
  zhang_sort_order INT NOT NULL DEFAULT 0,
  zhang_created_at DATETIME NOT NULL,
  zhang_updated_at DATETIME NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS zhang_cards (
  zhang_id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  zhang_name VARCHAR(40) NOT NULL,
  zhang_category VARCHAR(30) NOT NULL,
  zhang_image VARCHAR(255) NOT NULL,
  zhang_description VARCHAR(255) NOT NULL,
  zhang_enabled TINYINT(1) NOT NULL DEFAULT 1,
  zhang_created_at DATETIME NOT NULL,
  zhang_updated_at DATETIME NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS zhang_announcements (
  zhang_id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  zhang_title VARCHAR(80) NOT NULL,
  zhang_content TEXT NOT NULL,
  zhang_status ENUM('draft', 'published', 'archived') NOT NULL DEFAULT 'draft',
  zhang_publish_at DATETIME NULL,
  zhang_created_at DATETIME NOT NULL,
  zhang_updated_at DATETIME NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS zhang_plays (
  zhang_id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  zhang_user_id BIGINT UNSIGNED NOT NULL,
  zhang_level_id BIGINT UNSIGNED NOT NULL,
  zhang_result ENUM('win', 'lose') NOT NULL,
  zhang_duration_ms INT NOT NULL,
  zhang_steps INT NOT NULL,
  zhang_created_at DATETIME NOT NULL,
  CONSTRAINT zhang_fk_plays_user FOREIGN KEY (zhang_user_id) REFERENCES zhang_users(zhang_id),
  CONSTRAINT zhang_fk_plays_level FOREIGN KEY (zhang_level_id) REFERENCES zhang_levels(zhang_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS zhang_user_collections (
  zhang_id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  zhang_user_id BIGINT UNSIGNED NOT NULL,
  zhang_card_id BIGINT UNSIGNED NOT NULL,
  zhang_created_at DATETIME NOT NULL,
  UNIQUE KEY zhang_uk_user_card (zhang_user_id, zhang_card_id),
  CONSTRAINT zhang_fk_collection_user FOREIGN KEY (zhang_user_id) REFERENCES zhang_users(zhang_id),
  CONSTRAINT zhang_fk_collection_card FOREIGN KEY (zhang_card_id) REFERENCES zhang_cards(zhang_id)
) ENGINE=InnoDB;

INSERT INTO zhang_users
  (zhang_username, zhang_password, zhang_nickname, zhang_avatar, zhang_role, zhang_highest_level, zhang_total_wins, zhang_created_at, zhang_updated_at)
VALUES
  ('player01', '110cfb1fbdbc5283ca57345f28d7d57e:f1dcc20a86899be1d65a22e7062eec44fae73bd98c0f98d33444f64cfad6aada', '小龙芽芽', 'images/ui/mascot-win.png', 'user', 2, 8, NOW(), NOW()),
  ('player02', '44ca22a159a053b132d60e5708c34a8f:e06b3b7363907347a8211b176f50db342b80e1229da5bb10c3a97f29aef03280', '青禾', 'images/ui/mascot-win.png', 'user', 4, 17, NOW(), NOW()),
  ('player03', '713f36a14f1ddb357fc0910a689f6789:7a08b41fbbd7c7376fc57d30b2d0e115afb176f3cc64e7535ecefbb31a7e9b72', '星河玩家', 'images/ui/mascot-win.png', 'user', 3, 12, NOW(), NOW()),
  ('player04', 'ac425e8ab96faf194b2aa87c575ecc43:d4412017a7db34a6cd145c998a425bdd481caa2f239a96b5c697524823342966', '松果', 'images/ui/mascot-win.png', 'user', 5, 23, NOW(), NOW()),
  ('player05', '9a3727f801f80efbec48b0417f506605:2ae7259cd5e549b18ffbe1d593a285bd4b1c637b863755eee0199eb6d0790944', '向日葵', 'images/ui/mascot-win.png', 'user', 1, 4, NOW(), NOW()),
  ('player06', '4221ee793479b4682d87b1080e19621b:755f370a701490c5accde43f11f2eaf8ba36af856c7cd1d67f0503148e2d2052', '云朵收藏家', 'images/ui/mascot-win.png', 'user', 6, 31, NOW(), NOW()),
  ('player07', '3a702606e35474ad19959cfd7371703a:d82e5c9a7641c22fbc0b1f87cd03b84b8b0aee41d00fb36912a5a0583a2cbfdf', '晚风', 'images/ui/mascot-win.png', 'user', 2, 9, NOW(), NOW()),
  ('admin', '38b0ebf7f6faccabd003ad669c317f2a:d4c97fb06ba932d99db7ef0829d9e24372bc84da0e7d47ba47d29e22a55b4436', '课程管理员', 'images/ui/mascot-win.png', 'admin', 8, 42, NOW(), NOW());

INSERT INTO zhang_levels
  (zhang_name, zhang_summary, zhang_description, zhang_difficulty, zhang_types, zhang_per_type, zhang_layers, zhang_cols, zhang_rows, zhang_tension, zhang_cover_image, zhang_enabled, zhang_sort_order, zhang_created_at, zhang_updated_at)
VALUES
  ('第 1 关 · 轻松入门', '九张牌熟悉三消规则。', '3 种图案共 9 张牌，使用单层 3×3 盘面熟悉点击、槽位和三张消除规则。', 'easy', 3, 3, 1, 3, 3, 1.00, 'images/cards/img01.jpg', 1, 1, NOW(), NOW()),
  ('第 2 关 · 叠牌挑战', '五层九十张牌的终局挑战。', '15 种图案各 6 张，共 90 张牌；五层叠牌显著提高槽位压力，通关后领取东小龙奖励。', 'expert', 15, 6, 5, 7, 8, 0.25, 'images/cards/img07.jpg', 1, 2, NOW(), NOW());

INSERT INTO zhang_cards
  (zhang_name, zhang_category, zhang_image, zhang_description, zhang_enabled, zhang_created_at, zhang_updated_at)
VALUES
  ('医疗师东小龙', '守护', 'images/rewards/medic.jpg', '温柔可靠的医疗师职业形象。', 1, NOW(), NOW()),
  ('工程师东小龙', '创造', 'images/rewards/engineer.jpg', '擅长解决复杂问题的工程师。', 1, NOW(), NOW()),
  ('宇航员东小龙', '探索', 'images/rewards/astronaut.jpg', '向未知宇宙出发的探索者。', 1, NOW(), NOW()),
  ('咖啡师东小龙', '生活', 'images/rewards/barista.jpg', '用香气与耐心制作一杯咖啡。', 1, NOW(), NOW()),
  ('摄影师东小龙', '艺术', 'images/rewards/photographer.jpg', '记录光影和旅行故事。', 1, NOW(), NOW()),
  ('科研东小龙', '研究', 'images/rewards/researcher.jpg', '用实验和数据寻找答案。', 1, NOW(), NOW()),
  ('电竞选手东小龙', '竞技', 'images/rewards/esports.jpg', '保持专注并挑战更快纪录。', 1, NOW(), NOW()),
  ('船长东小龙', '冒险', 'images/rewards/captain.jpg', '带领伙伴驶向新的挑战。', 1, NOW(), NOW());

INSERT INTO zhang_announcements
  (zhang_title, zhang_content, zhang_status, zhang_publish_at, zhang_created_at, zhang_updated_at)
VALUES
  ('新玩家指南', '先完成轻松入门关卡，熟悉七格槽位和三消规则。', 'published', NOW(), NOW(), NOW()),
  ('每日竞速开启', '每日竞速关卡已开放，所有玩家使用同一盘面。', 'published', NOW(), NOW(), NOW()),
  ('排行榜说明', '排行榜仅保留每位玩家的最佳通关成绩。', 'published', NOW(), NOW(), NOW()),
  ('反作弊规则', '异常短时间完成的对局不会进入排行榜。', 'published', NOW(), NOW(), NOW()),
  ('职业收藏更新', '新增医疗师、工程师和宇航员职业东小龙。', 'published', NOW(), NOW(), NOW()),
  ('周末挑战预告', '周末将开放五层叠牌挑战，请提前练习。', 'draft', NULL, NOW(), NOW()),
  ('系统维护记录', '完成关卡生成算法与数据库索引维护。', 'archived', DATE_SUB(NOW(), INTERVAL 7 DAY), NOW(), NOW()),
  ('AI 建议功能测试', '个人中心将提供基于真实战绩的闯关建议。', 'draft', NULL, NOW(), NOW());

INSERT INTO zhang_plays
  (zhang_user_id, zhang_level_id, zhang_result, zhang_duration_ms, zhang_steps, zhang_created_at)
VALUES
  (1, 1, 'win', 24000, 9, DATE_SUB(NOW(), INTERVAL 1 DAY)),
  (2, 2, 'win', 51000, 18, DATE_SUB(NOW(), INTERVAL 2 DAY)),
  (3, 2, 'lose', 78000, 22, DATE_SUB(NOW(), INTERVAL 3 DAY)),
  (4, 2, 'win', 109000, 30, DATE_SUB(NOW(), INTERVAL 4 DAY)),
  (5, 1, 'win', 27000, 9, DATE_SUB(NOW(), INTERVAL 5 DAY)),
  (6, 2, 'win', 246000, 72, DATE_SUB(NOW(), INTERVAL 6 DAY)),
  (7, 2, 'lose', 63000, 17, DATE_SUB(NOW(), INTERVAL 7 DAY)),
  (8, 2, 'win', 318000, 90, NOW());

INSERT INTO zhang_user_collections
  (zhang_user_id, zhang_card_id, zhang_created_at)
VALUES
  (1, 1, NOW()),
  (2, 2, NOW()),
  (3, 3, NOW()),
  (4, 4, NOW()),
  (5, 5, NOW()),
  (6, 6, NOW()),
  (7, 7, NOW()),
  (8, 8, NOW());

-- 2026-12-07：扩充社区页数据库记录，可重复执行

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
  UNION ALL SELECT 2, 2, 'win', 83000, 27, DATE_SUB(NOW(), INTERVAL 4 HOUR)
  UNION ALL SELECT 3, 2, 'win', 58000, 19, DATE_SUB(NOW(), INTERVAL 6 HOUR)
  UNION ALL SELECT 4, 2, 'lose', 148000, 41, DATE_SUB(NOW(), INTERVAL 8 HOUR)
  UNION ALL SELECT 5, 2, 'win', 61000, 20, DATE_SUB(NOW(), INTERVAL 10 HOUR)
  UNION ALL SELECT 6, 2, 'win', 302000, 91, DATE_SUB(NOW(), INTERVAL 12 HOUR)
  UNION ALL SELECT 7, 2, 'lose', 96000, 29, DATE_SUB(NOW(), INTERVAL 14 HOUR)
  UNION ALL SELECT 8, 2, 'win', 265000, 78, DATE_SUB(NOW(), INTERVAL 16 HOUR)
  UNION ALL SELECT 1, 2, 'lose', 74000, 24, DATE_SUB(NOW(), INTERVAL 18 HOUR)
  UNION ALL SELECT 2, 2, 'win', 118000, 33, DATE_SUB(NOW(), INTERVAL 20 HOUR)
  UNION ALL SELECT 3, 2, 'win', 126000, 35, DATE_SUB(NOW(), INTERVAL 22 HOUR)
  UNION ALL SELECT 4, 2, 'win', 226000, 69, DATE_SUB(NOW(), INTERVAL 26 HOUR)
  UNION ALL SELECT 5, 2, 'win', 89000, 27, DATE_SUB(NOW(), INTERVAL 30 HOUR)
  UNION ALL SELECT 6, 2, 'lose', 337000, 98, DATE_SUB(NOW(), INTERVAL 34 HOUR)
  UNION ALL SELECT 7, 2, 'win', 132000, 36, DATE_SUB(NOW(), INTERVAL 38 HOUR)
  UNION ALL SELECT 8, 2, 'win', 154000, 44, DATE_SUB(NOW(), INTERVAL 42 HOUR)
) AS zhang_seed
WHERE NOT EXISTS (
  SELECT 1 FROM zhang_plays zhang_existing
  WHERE zhang_existing.zhang_user_id = zhang_seed.zhang_user_id
    AND zhang_existing.zhang_level_id = zhang_seed.zhang_level_id
    AND zhang_existing.zhang_duration_ms = zhang_seed.zhang_duration_ms
    AND zhang_existing.zhang_steps = zhang_seed.zhang_steps
);

-- 2026-12-13：社区点赞与评论持久化（迁移，可重复执行）

CREATE TABLE IF NOT EXISTS zhang_community_likes (
  zhang_id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  zhang_play_id BIGINT UNSIGNED NOT NULL,
  zhang_user_id BIGINT UNSIGNED NOT NULL,
  zhang_created_at DATETIME NOT NULL,
  UNIQUE KEY zhang_uk_community_like (zhang_play_id, zhang_user_id),
  CONSTRAINT zhang_fk_community_like_play FOREIGN KEY (zhang_play_id) REFERENCES zhang_plays(zhang_id) ON DELETE CASCADE,
  CONSTRAINT zhang_fk_community_like_user FOREIGN KEY (zhang_user_id) REFERENCES zhang_users(zhang_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS zhang_community_comments (
  zhang_id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  zhang_play_id BIGINT UNSIGNED NOT NULL,
  zhang_user_id BIGINT UNSIGNED NOT NULL,
  zhang_content VARCHAR(500) NOT NULL,
  zhang_created_at DATETIME NOT NULL,
  KEY zhang_idx_community_comment (zhang_play_id, zhang_created_at),
  CONSTRAINT zhang_fk_community_comment_play FOREIGN KEY (zhang_play_id) REFERENCES zhang_plays(zhang_id) ON DELETE CASCADE,
  CONSTRAINT zhang_fk_community_comment_user FOREIGN KEY (zhang_user_id) REFERENCES zhang_users(zhang_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 2026-12-13：恢复两关制（执行前备份：.codex-doc-report/database-backups/before-two-levels-20261213.sql）
DELETE cc FROM zhang_community_comments cc
JOIN zhang_plays p ON p.zhang_id = cc.zhang_play_id
WHERE p.zhang_level_id > 2;
DELETE cl FROM zhang_community_likes cl
JOIN zhang_plays p ON p.zhang_id = cl.zhang_play_id
WHERE p.zhang_level_id > 2;
DELETE FROM zhang_plays WHERE zhang_level_id > 2;
DELETE FROM zhang_levels WHERE zhang_id > 2;
UPDATE zhang_levels SET
  zhang_name = '第 1 关 · 轻松入门', zhang_summary = '九张牌熟悉三消规则。',
  zhang_description = '3 种图案共 9 张牌，使用单层 3×3 盘面熟悉点击、槽位和三张消除规则。',
  zhang_difficulty = 'easy', zhang_types = 3, zhang_per_type = 3, zhang_layers = 1,
  zhang_cols = 3, zhang_rows = 3, zhang_tension = 1.00,
  zhang_cover_image = 'images/cards/img01.jpg', zhang_enabled = 1, zhang_sort_order = 1, zhang_updated_at = NOW()
WHERE zhang_id = 1;
UPDATE zhang_levels SET
  zhang_name = '第 2 关 · 叠牌挑战', zhang_summary = '五层九十张牌的终局挑战。',
  zhang_description = '15 种图案各 6 张，共 90 张牌；五层叠牌显著提高槽位压力，通关后领取东小龙奖励。',
  zhang_difficulty = 'expert', zhang_types = 15, zhang_per_type = 6, zhang_layers = 5,
  zhang_cols = 7, zhang_rows = 8, zhang_tension = 0.25,
  zhang_cover_image = 'images/cards/img07.jpg', zhang_enabled = 1, zhang_sort_order = 2, zhang_updated_at = NOW()
WHERE zhang_id = 2;
UPDATE zhang_users u SET
  u.zhang_highest_level = COALESCE((SELECT MAX(p.zhang_level_id) FROM zhang_plays p WHERE p.zhang_user_id = u.zhang_id AND p.zhang_result = 'win'), 0),
  u.zhang_total_wins = (SELECT COUNT(*) FROM zhang_plays p WHERE p.zhang_user_id = u.zhang_id AND p.zhang_result = 'win'),
  u.zhang_updated_at = NOW();
```

