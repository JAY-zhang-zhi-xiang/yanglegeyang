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
  ('轻松入门', '九张牌熟悉三消规则。', '从最简单的单层盘面开始，学习点击、槽位和三张消除规则。', 'easy', 3, 3, 1, 3, 3, 0.75, 'images/cards/img01.jpg', 1, 1, NOW(), NOW()),
  ('农场叠牌', '两层盘面训练观察遮挡关系。', '上层牌会遮挡下层牌，需要规划可点击顺序。', 'easy', 6, 3, 2, 5, 5, 0.65, 'images/cards/img02.jpg', 1, 2, NOW(), NOW()),
  ('职业初见', '更多职业牌加入盘面。', '图案种类增加，需要控制槽位中的不同图案数量。', 'normal', 8, 3, 3, 6, 6, 0.58, 'images/cards/img03.jpg', 1, 3, NOW(), NOW()),
  ('错层迷阵', '半格错位形成复杂遮挡。', '观察四周覆盖关系，优先处理能释放更多下层牌的位置。', 'normal', 10, 3, 3, 7, 7, 0.52, 'images/cards/img04.jpg', 1, 4, NOW(), NOW()),
  ('七格压力', '槽位管理成为通关关键。', '避免同时打开过多新图案，合理使用撤回和移出道具。', 'hard', 12, 3, 4, 7, 8, 0.45, 'images/cards/img05.jpg', 1, 5, NOW(), NOW()),
  ('职业大会', '十二种职业进行两轮消除。', '较长流程考验记忆和节奏，需要保持可消除组合。', 'hard', 12, 6, 4, 7, 8, 0.40, 'images/cards/img06.jpg', 1, 6, NOW(), NOW()),
  ('东小龙试炼', '五层叠牌的终局挑战。', '终局关卡拥有更多图案和更深层级，通关后可领取职业东小龙。', 'expert', 15, 6, 5, 7, 8, 0.35, 'images/cards/img07.jpg', 1, 7, NOW(), NOW()),
  ('每日竞速', '固定盘面比拼最短时间。', '所有玩家挑战同一盘面，成绩进入每日排行榜。', 'expert', 18, 6, 5, 7, 8, 0.32, 'images/cards/img08.jpg', 1, 8, NOW(), NOW());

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
  (3, 3, 'lose', 78000, 22, DATE_SUB(NOW(), INTERVAL 3 DAY)),
  (4, 4, 'win', 109000, 30, DATE_SUB(NOW(), INTERVAL 4 DAY)),
  (5, 1, 'win', 27000, 9, DATE_SUB(NOW(), INTERVAL 5 DAY)),
  (6, 6, 'win', 246000, 72, DATE_SUB(NOW(), INTERVAL 6 DAY)),
  (7, 2, 'lose', 63000, 17, DATE_SUB(NOW(), INTERVAL 7 DAY)),
  (8, 7, 'win', 318000, 90, NOW());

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
```

