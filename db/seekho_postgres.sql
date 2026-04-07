-- ============================================================
-- SkillSwap (Seekho) — PostgreSQL Production Schema
-- Target: Render.com Free PostgreSQL
-- ============================================================

-- 1. CORE TABLES
-- -----------------------------------------------------------

CREATE TABLE "user" (
  id VARCHAR(191) PRIMARY KEY,
  email VARCHAR(191) NOT NULL UNIQUE,
  password VARCHAR(255),
  name VARCHAR(100),
  avatar VARCHAR(500),
  bio TEXT,
  karma_points INTEGER NOT NULL DEFAULT 0,
  karma_earned INTEGER NOT NULL DEFAULT 0,
  sessions_completed INTEGER NOT NULL DEFAULT 0,
  day_streak INTEGER NOT NULL DEFAULT 0,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  city VARCHAR(100),
  country VARCHAR(100),
  location_updated_at TIMESTAMPTZ,
  fcm_token VARCHAR(500),
  is_online BOOLEAN NOT NULL DEFAULT false,
  last_seen_at TIMESTAMPTZ,
  is_superadmin BOOLEAN NOT NULL DEFAULT false,
  accepted_terms_at TIMESTAMPTZ,
  last_streak_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_user_city ON "user"(city);
CREATE INDEX idx_user_country ON "user"(country);
CREATE INDEX idx_user_karma ON "user"(karma_points DESC);
CREATE INDEX idx_user_last_seen ON "user"(last_seen_at);
CREATE INDEX idx_user_created ON "user"(created_at);
CREATE INDEX idx_user_online ON "user"(is_online, last_seen_at);

CREATE TABLE skill (
  id VARCHAR(191) PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  category VARCHAR(50) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_skill_category ON skill(category);

CREATE TABLE reward (
  id VARCHAR(191) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(500) NOT NULL,
  cost INTEGER NOT NULL,
  icon VARCHAR(10) NOT NULL,
  available BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_reward_available_cost ON reward(available, cost);

-- 2. USER-RELATION TABLES
-- -----------------------------------------------------------

CREATE TABLE teachskill (
  id VARCHAR(191) PRIMARY KEY,
  level VARCHAR(20) NOT NULL,
  user_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  skill_id VARCHAR(191) NOT NULL REFERENCES skill(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, skill_id)
);

CREATE INDEX idx_teach_skill ON teachskill(skill_id);

CREATE TABLE learnskill (
  id VARCHAR(191) PRIMARY KEY,
  level VARCHAR(20) NOT NULL,
  user_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  skill_id VARCHAR(191) NOT NULL REFERENCES skill(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, skill_id)
);

CREATE INDEX idx_learn_skill ON learnskill(skill_id);

CREATE TABLE "match" (
  id VARCHAR(191) PRIMARY KEY,
  liker_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  likee_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  is_mutual BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(liker_id, likee_id)
);

CREATE INDEX idx_match_likee ON "match"(likee_id);
CREATE INDEX idx_match_liker_mutual ON "match"(liker_id, is_mutual);
CREATE INDEX idx_match_likee_mutual ON "match"(likee_id, is_mutual);

CREATE TABLE block (
  id VARCHAR(191) PRIMARY KEY,
  blocker_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  blocked_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(blocker_id, blocked_id)
);

CREATE INDEX idx_block_blocked ON block(blocked_id);

CREATE TABLE report (
  id VARCHAR(191) PRIMARY KEY,
  reporter_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  reported_user_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  report_type VARCHAR(50) NOT NULL DEFAULT 'inappropriate',
  description TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  reviewed_by VARCHAR(191),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_report_reporter ON report(reporter_id);
CREATE INDEX idx_report_reported ON report(reported_user_id);
CREATE INDEX idx_report_status ON report(status);

-- 3. MESSAGING
-- -----------------------------------------------------------

CREATE TABLE conversation (
  id VARCHAR(191) PRIMARY KEY,
  user1_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  user2_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  last_message_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user1_id, user2_id)
);

CREATE INDEX idx_conversation_user2 ON conversation(user2_id);
CREATE INDEX idx_conversation_last_msg ON conversation(last_message_at DESC);

CREATE TABLE message (
  id VARCHAR(191) PRIMARY KEY,
  conversation_id VARCHAR(191) NOT NULL REFERENCES conversation(id) ON DELETE CASCADE,
  sender_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  message_type VARCHAR(20) NOT NULL DEFAULT 'text',
  is_read BOOLEAN NOT NULL DEFAULT false,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_message_conv_created ON message(conversation_id, created_at);
CREATE INDEX idx_message_sender ON message(sender_id);
CREATE INDEX idx_message_unread ON message(conversation_id, is_read, created_at);

-- 4. SESSIONS & REVIEWS
-- -----------------------------------------------------------

CREATE TABLE "session" (
  id VARCHAR(191) PRIMARY KEY,
  skill_taught VARCHAR(100) NOT NULL,
  skill_learned VARCHAR(100) NOT NULL,
  date TIMESTAMPTZ NOT NULL,
  duration INTEGER NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'scheduled',
  karma_earned INTEGER NOT NULL DEFAULT 0,
  teacher_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  learner_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  meet_link VARCHAR(500),
  meet_event_id VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_session_teacher ON "session"(teacher_id);
CREATE INDEX idx_session_learner ON "session"(learner_id);
CREATE INDEX idx_session_status ON "session"(status);
CREATE INDEX idx_session_date ON "session"(date);

CREATE TABLE sessionreview (
  id VARCHAR(191) PRIMARY KEY,
  session_id VARCHAR(191) NOT NULL REFERENCES "session"(id) ON DELETE CASCADE,
  reviewer_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  reviewee_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL,
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(session_id, reviewer_id)
);

CREATE INDEX idx_review_reviewer ON sessionreview(reviewer_id);
CREATE INDEX idx_review_reviewee ON sessionreview(reviewee_id);

-- 5. NOTIFICATIONS & AUTH
-- -----------------------------------------------------------

CREATE TABLE notification (
  id VARCHAR(191) PRIMARY KEY,
  user_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  body TEXT NOT NULL,
  data TEXT,
  link VARCHAR(500),
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notification_user_unread ON notification(user_id, is_read, created_at DESC);
CREATE INDEX idx_notification_user_created ON notification(user_id, created_at DESC);

CREATE TABLE refreshtoken (
  id VARCHAR(191) PRIMARY KEY,
  token VARCHAR(500) NOT NULL UNIQUE,
  user_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_refreshtoken_user ON refreshtoken(user_id);
CREATE INDEX idx_refreshtoken_expires ON refreshtoken(expires_at);

CREATE TABLE userdevice (
  id VARCHAR(191) PRIMARY KEY,
  user_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  fcm_token VARCHAR(500) NOT NULL UNIQUE,
  platform VARCHAR(20) NOT NULL DEFAULT 'web',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_userdevice_user ON userdevice(user_id);

CREATE TABLE rewardclaim (
  id VARCHAR(191) PRIMARY KEY,
  user_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  reward_id VARCHAR(191) NOT NULL REFERENCES reward(id) ON DELETE CASCADE,
  claimed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, reward_id)
);

-- 6. COMMUNITY / GROUPS
-- -----------------------------------------------------------

CREATE TABLE community_group (
  id VARCHAR(191) PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  slug VARCHAR(200) NOT NULL UNIQUE,
  description TEXT,
  banner VARCHAR(500),
  category VARCHAR(50) NOT NULL DEFAULT 'general',
  privacy VARCHAR(10) NOT NULL DEFAULT 'public' CHECK (privacy IN ('public', 'private')),
  creator_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  member_count INTEGER NOT NULL DEFAULT 1,
  post_count INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_group_creator ON community_group(creator_id);
CREATE INDEX idx_group_category ON community_group(category);

CREATE TABLE group_member (
  id VARCHAR(191) PRIMARY KEY,
  group_id VARCHAR(191) NOT NULL REFERENCES community_group(id) ON DELETE CASCADE,
  user_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'moderator', 'member')),
  custom_title VARCHAR(100),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  muted_until TIMESTAMPTZ,
  UNIQUE(group_id, user_id)
);

CREATE INDEX idx_group_member_user ON group_member(user_id);

CREATE TABLE group_join_request (
  id VARCHAR(191) PRIMARY KEY,
  group_id VARCHAR(191) NOT NULL REFERENCES community_group(id) ON DELETE CASCADE,
  user_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  status VARCHAR(10) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_by VARCHAR(191),
  reviewed_at TIMESTAMPTZ,
  UNIQUE(group_id, user_id)
);

CREATE INDEX idx_join_request_user ON group_join_request(user_id);

CREATE TABLE group_post (
  id VARCHAR(191) PRIMARY KEY,
  group_id VARCHAR(191) NOT NULL REFERENCES community_group(id) ON DELETE CASCADE,
  author_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  image VARCHAR(500),
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  like_count INTEGER NOT NULL DEFAULT 0,
  comment_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_post_group_created ON group_post(group_id, created_at DESC);
CREATE INDEX idx_post_author ON group_post(author_id);

CREATE TABLE group_post_comment (
  id VARCHAR(191) PRIMARY KEY,
  post_id VARCHAR(191) NOT NULL REFERENCES group_post(id) ON DELETE CASCADE,
  author_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  parent_id VARCHAR(191) REFERENCES group_post_comment(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_comment_post ON group_post_comment(post_id, created_at);
CREATE INDEX idx_comment_author ON group_post_comment(author_id);

CREATE TABLE group_post_like (
  id VARCHAR(191) PRIMARY KEY,
  post_id VARCHAR(191) NOT NULL REFERENCES group_post(id) ON DELETE CASCADE,
  user_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(post_id, user_id)
);

CREATE INDEX idx_post_like_user ON group_post_like(user_id);

CREATE TABLE group_event (
  id VARCHAR(191) PRIMARY KEY,
  group_id VARCHAR(191) NOT NULL REFERENCES community_group(id) ON DELETE CASCADE,
  creator_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  event_type VARCHAR(15) NOT NULL DEFAULT 'online' CHECK (event_type IN ('online', 'in_person', 'hybrid')),
  location VARCHAR(300),
  meet_link VARCHAR(500),
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ,
  capacity INTEGER,
  attendee_count INTEGER NOT NULL DEFAULT 0,
  status VARCHAR(15) NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'live', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_event_group_status ON group_event(group_id, status, starts_at);
CREATE INDEX idx_event_creator ON group_event(creator_id);

CREATE TABLE event_attendee (
  id VARCHAR(191) PRIMARY KEY,
  event_id VARCHAR(191) NOT NULL REFERENCES group_event(id) ON DELETE CASCADE,
  user_id VARCHAR(191) NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  status VARCHAR(15) NOT NULL DEFAULT 'going' CHECK (status IN ('going', 'interested', 'not_going')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(event_id, user_id)
);

CREATE INDEX idx_attendee_user ON event_attendee(user_id);

-- 7. SEED DATA
-- -----------------------------------------------------------

INSERT INTO skill (id, name, category) VALUES
('cmlg5xd3g0000vfq8l54omozd', 'Guitar', 'Music'),
('cmlg5xd3g0001vfq8dv0t85wt', 'Coding', 'Tech'),
('cmlg5xd4i0002vfq8v3pyppgn', 'Piano', 'Music'),
('cmlg5xd4i0003vfq8v4f2otz8', 'Python', 'Tech'),
('cmlg5xd4j0004vfq8j0w6rqi1', 'Web Development', 'Tech'),
('cmlg5xd7a0005vfq84qxswzhz', 'Video Editing', 'Creative'),
('cmlg5xd7a0006vfq8ooymxofe', 'Spanish', 'Language'),
('cmlg5xd7a0007vfq8q51f8f8v', 'React', 'Tech'),
('cmlg5xd880008vfq8w678hazd', 'Japanese', 'Language'),
('cmlg5xd880009vfq8numuig6h', 'French', 'Language'),
('cmlg5xd95000avfq8gc8toqvp', 'Photography', 'Creative'),
('cmlg5xda2000bvfq8rmgtnc85', 'Skateboarding', 'Sports'),
('cmlg5xda3000cvfq8tdptjem7', 'Graphic Design', 'Creative'),
('cmlg5xdaz000dvfq84t81p6s4', 'Yoga', 'Sports'),
('cmlg5xdaz000evfq8tt9s1sle', 'Cooking', 'Lifestyle'),
('cmlg5xdby000fvfq8oxzexbrx', 'Meditation', 'Lifestyle'),
('cmlg5xdcv000gvfq8j7g3se8x', 'Math', 'Academic'),
('cmlg5xdcv000hvfq8ty88zstz', 'Physics', 'Academic');

INSERT INTO reward (id, name, description, cost, icon, available) VALUES
('cmlg5xee8001pvfq8c7iiwet2', 'Canva Premium', '1 month of Canva Premium', 450, '🎨', true),
('cmlg5xee8001qvfq8u3ccc4ky', 'AirPods Case', 'Enter to win AirPods case', 300, '🎧', true),
('cmlg5xee8001rvfq81s1b6kq9', 'Tech Keyboard', 'Enter to win RGB keyboard', 800, '⌨️', true),
('cmlg5xee8001svfq8cojyvtx6', 'Notion Pro', '1 month of Notion Pro', 500, '📝', true),
('cmlg5xee9001tvfq860jicq1i', 'iPad Stand', 'Enter to win iPad stand', 600, '📱', true),
('cmlg5xegd001uvfq8rxhtpior', 'Spotify Premium', '1 month of Spotify Premium', 400, '🎵', true);

-- DONE!
