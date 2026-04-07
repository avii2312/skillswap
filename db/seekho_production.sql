-- ============================================================
-- SkillSwap (Seekho) — Production Database Schema
-- Target: cPanel MySQL 5.7+ / MariaDB 10.3+
-- Generated: 2026-04-03
--
-- STRUCTURE ONLY — no test data, no refresh tokens, no seeds.
-- Import via cPanel > phpMyAdmin > Import
-- ============================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET FOREIGN_KEY_CHECKS = 0;
SET NAMES utf8mb4;
SET time_zone = "+00:00";

-- ============================================================
-- 1. CORE TABLES (no foreign key dependencies)
-- ============================================================

-- -----------------------------------------------------------
-- Users
-- -----------------------------------------------------------
CREATE TABLE `user` (
  `id` varchar(191) NOT NULL,
  `email` varchar(191) NOT NULL,
  `password` varchar(255) DEFAULT NULL,
  `name` varchar(100) DEFAULT NULL,
  `avatar` varchar(500) DEFAULT NULL,
  `bio` text DEFAULT NULL,
  `karma_points` int NOT NULL DEFAULT 0,
  `karma_earned` int NOT NULL DEFAULT 0,
  `sessions_completed` int NOT NULL DEFAULT 0,
  `day_streak` int NOT NULL DEFAULT 0,
  `latitude` double DEFAULT NULL,
  `longitude` double DEFAULT NULL,
  `city` varchar(100) DEFAULT NULL,
  `country` varchar(100) DEFAULT NULL,
  `location_updated_at` datetime(3) DEFAULT NULL,
  `fcm_token` varchar(500) DEFAULT NULL,
  `is_online` tinyint(1) NOT NULL DEFAULT 0,
  `last_seen_at` datetime(3) DEFAULT NULL,
  `is_superadmin` tinyint(1) NOT NULL DEFAULT 0,
  `accepted_terms_at` datetime(3) DEFAULT NULL,
  `last_streak_date` date DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3),

  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_email` (`email`),
  KEY `idx_user_city` (`city`),
  KEY `idx_user_country` (`country`),
  KEY `idx_user_karma` (`karma_points` DESC),
  KEY `idx_user_last_seen` (`last_seen_at`),
  KEY `idx_user_created` (`created_at`),
  KEY `idx_user_online` (`is_online`, `last_seen_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- -----------------------------------------------------------
-- Skills catalog
-- -----------------------------------------------------------
CREATE TABLE `skill` (
  `id` varchar(191) NOT NULL,
  `name` varchar(100) NOT NULL,
  `category` varchar(50) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),

  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_skill_name` (`name`),
  KEY `idx_skill_category` (`category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- -----------------------------------------------------------
-- Rewards catalog
-- -----------------------------------------------------------
CREATE TABLE `reward` (
  `id` varchar(191) NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` varchar(500) NOT NULL,
  `cost` int NOT NULL,
  `icon` varchar(10) NOT NULL,
  `available` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3),

  PRIMARY KEY (`id`),
  KEY `idx_reward_available_cost` (`available`, `cost`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- ============================================================
-- 2. USER-RELATION TABLES
-- ============================================================

-- -----------------------------------------------------------
-- User teach skills (many-to-many)
-- -----------------------------------------------------------
CREATE TABLE `teachskill` (
  `id` varchar(191) NOT NULL,
  `level` varchar(20) NOT NULL,
  `user_id` varchar(191) NOT NULL,
  `skill_id` varchar(191) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),

  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_teach_user_skill` (`user_id`, `skill_id`),
  KEY `idx_teach_skill` (`skill_id`),
  CONSTRAINT `fk_teach_user` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_teach_skill` FOREIGN KEY (`skill_id`) REFERENCES `skill` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- -----------------------------------------------------------
-- User learn skills (many-to-many)
-- -----------------------------------------------------------
CREATE TABLE `learnskill` (
  `id` varchar(191) NOT NULL,
  `level` varchar(20) NOT NULL,
  `user_id` varchar(191) NOT NULL,
  `skill_id` varchar(191) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),

  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_learn_user_skill` (`user_id`, `skill_id`),
  KEY `idx_learn_skill` (`skill_id`),
  CONSTRAINT `fk_learn_user` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_learn_skill` FOREIGN KEY (`skill_id`) REFERENCES `skill` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- -----------------------------------------------------------
-- Matches (likes / mutual matches)
-- -----------------------------------------------------------
CREATE TABLE `match` (
  `id` varchar(191) NOT NULL,
  `liker_id` varchar(191) NOT NULL,
  `likee_id` varchar(191) NOT NULL,
  `is_mutual` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),

  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_match_pair` (`liker_id`, `likee_id`),
  KEY `idx_match_likee` (`likee_id`),
  KEY `idx_match_liker_mutual` (`liker_id`, `is_mutual`),
  KEY `idx_match_likee_mutual` (`likee_id`, `is_mutual`),
  CONSTRAINT `fk_match_liker` FOREIGN KEY (`liker_id`) REFERENCES `user` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_match_likee` FOREIGN KEY (`likee_id`) REFERENCES `user` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- -----------------------------------------------------------
-- Blocks
-- -----------------------------------------------------------
CREATE TABLE `block` (
  `id` varchar(191) NOT NULL,
  `blocker_id` varchar(191) NOT NULL,
  `blocked_id` varchar(191) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),

  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_block_pair` (`blocker_id`, `blocked_id`),
  KEY `idx_block_blocked` (`blocked_id`),
  CONSTRAINT `fk_block_blocker` FOREIGN KEY (`blocker_id`) REFERENCES `user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_block_blocked` FOREIGN KEY (`blocked_id`) REFERENCES `user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- -----------------------------------------------------------
-- Reports
-- -----------------------------------------------------------
CREATE TABLE `report` (
  `id` varchar(191) NOT NULL,
  `reporter_id` varchar(191) NOT NULL,
  `reported_user_id` varchar(191) NOT NULL,
  `report_type` varchar(50) NOT NULL DEFAULT 'inappropriate',
  `description` text DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'pending',
  `reviewed_by` varchar(191) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3),

  PRIMARY KEY (`id`),
  KEY `idx_report_reporter` (`reporter_id`),
  KEY `idx_report_reported` (`reported_user_id`),
  KEY `idx_report_status` (`status`),
  KEY `idx_report_status_created` (`status`, `created_at`),
  CONSTRAINT `fk_report_reporter` FOREIGN KEY (`reporter_id`) REFERENCES `user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_report_reported` FOREIGN KEY (`reported_user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- ============================================================
-- 3. MESSAGING
-- ============================================================

-- -----------------------------------------------------------
-- Conversations
-- -----------------------------------------------------------
CREATE TABLE `conversation` (
  `id` varchar(191) NOT NULL,
  `user1_id` varchar(191) NOT NULL,
  `user2_id` varchar(191) NOT NULL,
  `last_message_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3),

  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_conversation_users` (`user1_id`, `user2_id`),
  KEY `idx_conversation_user2` (`user2_id`),
  KEY `idx_conversation_last_msg` (`last_message_at` DESC),
  CONSTRAINT `fk_conversation_user1` FOREIGN KEY (`user1_id`) REFERENCES `user` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_conversation_user2` FOREIGN KEY (`user2_id`) REFERENCES `user` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- -----------------------------------------------------------
-- Messages
-- -----------------------------------------------------------
CREATE TABLE `message` (
  `id` varchar(191) NOT NULL,
  `conversation_id` varchar(191) NOT NULL,
  `sender_id` varchar(191) NOT NULL,
  `content` text NOT NULL,
  `message_type` varchar(20) NOT NULL DEFAULT 'text',
  `is_read` tinyint(1) NOT NULL DEFAULT 0,
  `read_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),

  PRIMARY KEY (`id`),
  KEY `idx_message_conversation_created` (`conversation_id`, `created_at`),
  KEY `idx_message_sender` (`sender_id`),
  KEY `idx_message_unread` (`conversation_id`, `is_read`, `created_at`),
  CONSTRAINT `fk_message_conversation` FOREIGN KEY (`conversation_id`) REFERENCES `conversation` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_message_sender` FOREIGN KEY (`sender_id`) REFERENCES `user` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- ============================================================
-- 4. SESSIONS & REVIEWS
-- ============================================================

-- -----------------------------------------------------------
-- Sessions (skill exchange meetings)
-- -----------------------------------------------------------
CREATE TABLE `session` (
  `id` varchar(191) NOT NULL,
  `skill_taught` varchar(100) NOT NULL,
  `skill_learned` varchar(100) NOT NULL,
  `date` datetime(3) NOT NULL,
  `duration` int NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'scheduled',
  `karma_earned` int NOT NULL DEFAULT 0,
  `teacher_id` varchar(191) NOT NULL,
  `learner_id` varchar(191) NOT NULL,
  `meet_link` varchar(500) DEFAULT NULL,
  `meet_event_id` varchar(255) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3),

  PRIMARY KEY (`id`),
  KEY `idx_session_teacher` (`teacher_id`),
  KEY `idx_session_learner` (`learner_id`),
  KEY `idx_session_status` (`status`),
  KEY `idx_session_date` (`date`),
  KEY `idx_session_teacher_status` (`teacher_id`, `status`),
  KEY `idx_session_learner_status` (`learner_id`, `status`),
  CONSTRAINT `fk_session_teacher` FOREIGN KEY (`teacher_id`) REFERENCES `user` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_session_learner` FOREIGN KEY (`learner_id`) REFERENCES `user` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- -----------------------------------------------------------
-- Session reviews
-- -----------------------------------------------------------
CREATE TABLE `sessionreview` (
  `id` varchar(191) NOT NULL,
  `session_id` varchar(191) NOT NULL,
  `reviewer_id` varchar(191) NOT NULL,
  `reviewee_id` varchar(191) NOT NULL,
  `rating` int NOT NULL,
  `comment` text DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),

  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_review_session_reviewer` (`session_id`, `reviewer_id`),
  KEY `idx_review_reviewer` (`reviewer_id`),
  KEY `idx_review_reviewee` (`reviewee_id`),
  KEY `idx_review_reviewee_rating` (`reviewee_id`, `rating`),
  CONSTRAINT `fk_review_session` FOREIGN KEY (`session_id`) REFERENCES `session` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_review_reviewer` FOREIGN KEY (`reviewer_id`) REFERENCES `user` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_review_reviewee` FOREIGN KEY (`reviewee_id`) REFERENCES `user` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- ============================================================
-- 5. NOTIFICATIONS & AUTH
-- ============================================================

-- -----------------------------------------------------------
-- Notifications
-- -----------------------------------------------------------
CREATE TABLE `notification` (
  `id` varchar(191) NOT NULL,
  `user_id` varchar(191) NOT NULL,
  `type` varchar(50) NOT NULL,
  `title` varchar(255) NOT NULL,
  `body` text NOT NULL,
  `data` text DEFAULT NULL,
  `link` varchar(500) DEFAULT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),

  PRIMARY KEY (`id`),
  KEY `idx_notification_user_unread` (`user_id`, `is_read`, `created_at` DESC),
  KEY `idx_notification_user_created` (`user_id`, `created_at` DESC),
  KEY `idx_notification_created` (`created_at`),
  CONSTRAINT `fk_notification_user` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- -----------------------------------------------------------
-- Refresh tokens (JWT auth)
-- -----------------------------------------------------------
CREATE TABLE `refreshtoken` (
  `id` varchar(191) NOT NULL,
  `token` varchar(500) NOT NULL,
  `user_id` varchar(191) NOT NULL,
  `expires_at` datetime(3) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),

  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_refreshtoken_token` (`token`(255)),
  KEY `idx_refreshtoken_user` (`user_id`),
  KEY `idx_refreshtoken_expires` (`expires_at`),
  CONSTRAINT `fk_refreshtoken_user` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- -----------------------------------------------------------
-- User devices (push notifications)
-- -----------------------------------------------------------
CREATE TABLE `userdevice` (
  `id` varchar(191) NOT NULL,
  `user_id` varchar(191) NOT NULL,
  `fcm_token` varchar(500) NOT NULL,
  `platform` varchar(20) NOT NULL DEFAULT 'web',
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3),

  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_userdevice_fcm` (`fcm_token`(255)),
  KEY `idx_userdevice_user` (`user_id`),
  CONSTRAINT `fk_userdevice_user` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- -----------------------------------------------------------
-- Reward claims
-- -----------------------------------------------------------
CREATE TABLE `rewardclaim` (
  `id` varchar(191) NOT NULL,
  `user_id` varchar(191) NOT NULL,
  `reward_id` varchar(191) NOT NULL,
  `claimed_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),

  PRIMARY KEY (`id`),
  KEY `idx_rewardclaim_user` (`user_id`),
  KEY `idx_rewardclaim_reward` (`reward_id`),
  UNIQUE KEY `uk_rewardclaim_user_reward` (`user_id`, `reward_id`),
  CONSTRAINT `fk_rewardclaim_user` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_rewardclaim_reward` FOREIGN KEY (`reward_id`) REFERENCES `reward` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- ============================================================
-- 6. COMMUNITY / GROUPS
-- ============================================================

-- -----------------------------------------------------------
-- Community groups
-- -----------------------------------------------------------
CREATE TABLE `community_group` (
  `id` varchar(191) NOT NULL,
  `name` varchar(200) NOT NULL,
  `slug` varchar(200) NOT NULL,
  `description` text DEFAULT NULL,
  `banner` varchar(500) DEFAULT NULL,
  `category` varchar(50) NOT NULL DEFAULT 'general',
  `privacy` enum('public','private') NOT NULL DEFAULT 'public',
  `creator_id` varchar(191) NOT NULL,
  `member_count` int NOT NULL DEFAULT 1,
  `post_count` int NOT NULL DEFAULT 0,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3),

  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_group_slug` (`slug`),
  KEY `idx_group_creator` (`creator_id`),
  KEY `idx_group_category` (`category`),
  KEY `idx_group_active_members` (`is_active`, `member_count` DESC),
  CONSTRAINT `fk_group_creator` FOREIGN KEY (`creator_id`) REFERENCES `user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- -----------------------------------------------------------
-- Group members
-- -----------------------------------------------------------
CREATE TABLE `group_member` (
  `id` varchar(191) NOT NULL,
  `group_id` varchar(191) NOT NULL,
  `user_id` varchar(191) NOT NULL,
  `role` enum('owner','admin','moderator','member') NOT NULL DEFAULT 'member',
  `custom_title` varchar(100) DEFAULT NULL,
  `joined_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `muted_until` datetime(3) DEFAULT NULL,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_group_member` (`group_id`, `user_id`),
  KEY `idx_group_member_user` (`user_id`),
  KEY `idx_group_member_role` (`group_id`, `role`),
  CONSTRAINT `fk_member_group` FOREIGN KEY (`group_id`) REFERENCES `community_group` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_member_user` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- -----------------------------------------------------------
-- Group join requests
-- -----------------------------------------------------------
CREATE TABLE `group_join_request` (
  `id` varchar(191) NOT NULL,
  `group_id` varchar(191) NOT NULL,
  `user_id` varchar(191) NOT NULL,
  `status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `reviewed_by` varchar(191) DEFAULT NULL,
  `reviewed_at` datetime(3) DEFAULT NULL,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_join_request` (`group_id`, `user_id`),
  KEY `idx_join_request_user` (`user_id`),
  KEY `idx_join_request_status` (`group_id`, `status`),
  CONSTRAINT `fk_joinreq_group` FOREIGN KEY (`group_id`) REFERENCES `community_group` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_joinreq_user` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- -----------------------------------------------------------
-- Group posts
-- -----------------------------------------------------------
CREATE TABLE `group_post` (
  `id` varchar(191) NOT NULL,
  `group_id` varchar(191) NOT NULL,
  `author_id` varchar(191) NOT NULL,
  `content` text NOT NULL,
  `image` varchar(500) DEFAULT NULL,
  `is_pinned` tinyint(1) NOT NULL DEFAULT 0,
  `like_count` int NOT NULL DEFAULT 0,
  `comment_count` int NOT NULL DEFAULT 0,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3),

  PRIMARY KEY (`id`),
  KEY `idx_post_group_pinned` (`group_id`, `is_pinned`, `created_at` DESC),
  KEY `idx_post_group_created` (`group_id`, `created_at` DESC),
  KEY `idx_post_author` (`author_id`),
  CONSTRAINT `fk_post_group` FOREIGN KEY (`group_id`) REFERENCES `community_group` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_post_author` FOREIGN KEY (`author_id`) REFERENCES `user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- -----------------------------------------------------------
-- Group post comments
-- -----------------------------------------------------------
CREATE TABLE `group_post_comment` (
  `id` varchar(191) NOT NULL,
  `post_id` varchar(191) NOT NULL,
  `author_id` varchar(191) NOT NULL,
  `content` text NOT NULL,
  `parent_id` varchar(191) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),

  PRIMARY KEY (`id`),
  KEY `idx_comment_post` (`post_id`, `created_at`),
  KEY `idx_comment_author` (`author_id`),
  KEY `idx_comment_parent` (`parent_id`),
  CONSTRAINT `fk_comment_post` FOREIGN KEY (`post_id`) REFERENCES `group_post` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_comment_author` FOREIGN KEY (`author_id`) REFERENCES `user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_comment_parent` FOREIGN KEY (`parent_id`) REFERENCES `group_post_comment` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- -----------------------------------------------------------
-- Group post likes
-- -----------------------------------------------------------
CREATE TABLE `group_post_like` (
  `id` varchar(191) NOT NULL,
  `post_id` varchar(191) NOT NULL,
  `user_id` varchar(191) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),

  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_post_like` (`post_id`, `user_id`),
  KEY `idx_post_like_user` (`user_id`),
  CONSTRAINT `fk_like_post` FOREIGN KEY (`post_id`) REFERENCES `group_post` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_like_user` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- -----------------------------------------------------------
-- Group events
-- -----------------------------------------------------------
CREATE TABLE `group_event` (
  `id` varchar(191) NOT NULL,
  `group_id` varchar(191) NOT NULL,
  `creator_id` varchar(191) NOT NULL,
  `title` varchar(200) NOT NULL,
  `description` text DEFAULT NULL,
  `event_type` enum('online','in_person','hybrid') NOT NULL DEFAULT 'online',
  `location` varchar(300) DEFAULT NULL,
  `meet_link` varchar(500) DEFAULT NULL,
  `starts_at` datetime(3) NOT NULL,
  `ends_at` datetime(3) DEFAULT NULL,
  `capacity` int DEFAULT NULL,
  `attendee_count` int NOT NULL DEFAULT 0,
  `status` enum('upcoming','live','completed','cancelled') NOT NULL DEFAULT 'upcoming',
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3),

  PRIMARY KEY (`id`),
  KEY `idx_event_group_status` (`group_id`, `status`, `starts_at`),
  KEY `idx_event_creator` (`creator_id`),
  KEY `idx_event_starts` (`starts_at`),
  CONSTRAINT `fk_event_group` FOREIGN KEY (`group_id`) REFERENCES `community_group` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_event_creator` FOREIGN KEY (`creator_id`) REFERENCES `user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- -----------------------------------------------------------
-- Event attendees
-- -----------------------------------------------------------
CREATE TABLE `event_attendee` (
  `id` varchar(191) NOT NULL,
  `event_id` varchar(191) NOT NULL,
  `user_id` varchar(191) NOT NULL,
  `status` enum('going','interested','not_going') NOT NULL DEFAULT 'going',
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),

  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_attendee` (`event_id`, `user_id`),
  KEY `idx_attendee_user` (`user_id`),
  KEY `idx_attendee_event_status` (`event_id`, `status`),
  CONSTRAINT `fk_attendee_event` FOREIGN KEY (`event_id`) REFERENCES `group_event` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_attendee_user` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;


-- ============================================================
-- 7. SEED DATA — Skills & Rewards (required for app to work)
-- ============================================================

INSERT INTO `skill` (`id`, `name`, `category`, `created_at`) VALUES
('cmlg5xd3g0000vfq8l54omozd', 'Guitar', 'Music', NOW(3)),
('cmlg5xd3g0001vfq8dv0t85wt', 'Coding', 'Tech', NOW(3)),
('cmlg5xd4i0002vfq8v3pyppgn', 'Piano', 'Music', NOW(3)),
('cmlg5xd4i0003vfq8v4f2otz8', 'Python', 'Tech', NOW(3)),
('cmlg5xd4j0004vfq8j0w6rqi1', 'Web Development', 'Tech', NOW(3)),
('cmlg5xd7a0005vfq84qxswzhz', 'Video Editing', 'Creative', NOW(3)),
('cmlg5xd7a0006vfq8ooymxofe', 'Spanish', 'Language', NOW(3)),
('cmlg5xd7a0007vfq8q51f8f8v', 'React', 'Tech', NOW(3)),
('cmlg5xd880008vfq8w678hazd', 'Japanese', 'Language', NOW(3)),
('cmlg5xd880009vfq8numuig6h', 'French', 'Language', NOW(3)),
('cmlg5xd95000avfq8gc8toqvp', 'Photography', 'Creative', NOW(3)),
('cmlg5xda2000bvfq8rmgtnc85', 'Skateboarding', 'Sports', NOW(3)),
('cmlg5xda3000cvfq8tdptjem7', 'Graphic Design', 'Creative', NOW(3)),
('cmlg5xdaz000dvfq84t81p6s4', 'Yoga', 'Sports', NOW(3)),
('cmlg5xdaz000evfq8tt9s1sle', 'Cooking', 'Lifestyle', NOW(3)),
('cmlg5xdby000fvfq8oxzexbrx', 'Meditation', 'Lifestyle', NOW(3)),
('cmlg5xdcv000gvfq8j7g3se8x', 'Math', 'Academic', NOW(3)),
('cmlg5xdcv000hvfq8ty88zstz', 'Physics', 'Academic', NOW(3));

INSERT INTO `reward` (`id`, `name`, `description`, `cost`, `icon`, `available`, `created_at`, `updated_at`) VALUES
('cmlg5xee8001pvfq8c7iiwet2', 'Canva Premium', '1 month of Canva Premium', 450, '🎨', 1, NOW(3), NOW(3)),
('cmlg5xee8001qvfq8u3ccc4ky', 'AirPods Case', 'Enter to win AirPods case', 300, '🎧', 1, NOW(3), NOW(3)),
('cmlg5xee8001rvfq81s1b6kq9', 'Tech Keyboard', 'Enter to win RGB keyboard', 800, '⌨️', 1, NOW(3), NOW(3)),
('cmlg5xee8001svfq8cojyvtx6', 'Notion Pro', '1 month of Notion Pro', 500, '📝', 1, NOW(3), NOW(3)),
('cmlg5xee9001tvfq860jicq1i', 'iPad Stand', 'Enter to win iPad stand', 600, '📱', 1, NOW(3), NOW(3)),
('cmlg5xegd001uvfq8rxhtpior', 'Spotify Premium', '1 month of Spotify Premium', 400, '🎵', 1, NOW(3), NOW(3));


-- ============================================================
-- 8. CLEANUP EVENTS — Auto-purge expired tokens
-- ============================================================

-- Remove expired refresh tokens daily (cPanel MySQL supports events)
-- Enable event scheduler: SET GLOBAL event_scheduler = ON;
-- (Ask your host to enable it, or add to my.cnf: event_scheduler=ON)

DELIMITER //
CREATE EVENT IF NOT EXISTS `evt_purge_expired_tokens`
  ON SCHEDULE EVERY 1 DAY
  STARTS CURRENT_TIMESTAMP
  DO
  BEGIN
    DELETE FROM `refreshtoken` WHERE `expires_at` < NOW();
  END//

-- Purge old read notifications (older than 90 days)
CREATE EVENT IF NOT EXISTS `evt_purge_old_notifications`
  ON SCHEDULE EVERY 1 DAY
  STARTS CURRENT_TIMESTAMP
  DO
  BEGIN
    DELETE FROM `notification` WHERE `is_read` = 1 AND `created_at` < DATE_SUB(NOW(), INTERVAL 90 DAY);
  END//
DELIMITER ;


SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================
-- DONE! Next steps:
-- 1. Import this file via cPanel > phpMyAdmin > Import
-- 2. Run your app's seed endpoint if needed: POST /api/seed
-- 3. Create your first superadmin user via the app
-- ============================================================
