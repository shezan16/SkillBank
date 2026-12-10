-- SkillBank — MySQL 8 schema
-- Import once with MySQL Workbench or:
--   mysql -u root -p < database/schema.sql
-- Then start the backend with --spring.profiles.active=mysql

CREATE DATABASE IF NOT EXISTS skillbank
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE skillbank;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS reports;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS messages;
DROP TABLE IF EXISTS conversations;
DROP TABLE IF EXISTS saved_posts;
DROP TABLE IF EXISTS project_members;
DROP TABLE IF EXISTS project_applications;
DROP TABLE IF EXISTS project_skills;
DROP TABLE IF EXISTS projects;
DROP TABLE IF EXISTS community_posts;
DROP TABLE IF EXISTS community_members;
DROP TABLE IF EXISTS communities;
DROP TABLE IF EXISTS skill_exchange_requests;
DROP TABLE IF EXISTS follows;
DROP TABLE IF EXISTS connections;
DROP TABLE IF EXISTS post_likes;
DROP TABLE IF EXISTS comments;
DROP TABLE IF EXISTS post_images;
DROP TABLE IF EXISTS posts;
DROP TABLE IF EXISTS student_skills;
DROP TABLE IF EXISTS student_profiles;
DROP TABLE IF EXISTS skills;
DROP TABLE IF EXISTS universities;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------------
-- Accounts and profiles
-- ---------------------------------------------------------------------------
CREATE TABLE users (
  id                     BIGINT       NOT NULL AUTO_INCREMENT,
  full_name              VARCHAR(120) NOT NULL,
  email                  VARCHAR(160) NOT NULL,
  password_hash          VARCHAR(100) NOT NULL,
  role                   ENUM('ADMIN','STUDENT') NOT NULL DEFAULT 'STUDENT',
  status                 ENUM('PENDING','REJECTED','SUSPENDED','VERIFIED') NOT NULL DEFAULT 'PENDING',
  rejection_reason       VARCHAR(255) NULL,
  password_reset_token   VARCHAR(100) NULL,
  password_reset_expires DATETIME(6)  NULL,
  created_at             DATETIME(6)  NOT NULL,
  updated_at             DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_users_email (email),
  KEY idx_users_status (status),
  KEY idx_users_role (role),
  KEY idx_users_reset_token (password_reset_token)
) ENGINE = InnoDB;

CREATE TABLE universities (
  id         BIGINT       NOT NULL AUTO_INCREMENT,
  name       VARCHAR(160) NOT NULL,
  city       VARCHAR(120) NULL,
  country    VARCHAR(120) NULL,
  created_at DATETIME(6)  NOT NULL,
  updated_at DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_universities_name (name)
) ENGINE = InnoDB;

CREATE TABLE student_profiles (
  id              BIGINT       NOT NULL AUTO_INCREMENT,
  user_id         BIGINT       NOT NULL,
  student_id      VARCHAR(40)  NOT NULL,
  university_id   BIGINT       NOT NULL,
  department      VARCHAR(120) NOT NULL,
  semester        INT          NOT NULL,
  bio             VARCHAR(500) NULL,
  interests       VARCHAR(300) NULL,
  achievements    VARCHAR(1000) NULL,
  profile_picture VARCHAR(300) NULL,
  cover_image     VARCHAR(300) NULL,
  github_url      VARCHAR(200) NULL,
  linkedin_url    VARCHAR(200) NULL,
  portfolio_url   VARCHAR(200) NULL,
  created_at      DATETIME(6)  NOT NULL,
  updated_at      DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_profiles_user (user_id),
  UNIQUE KEY uk_profiles_student (university_id, student_id),
  KEY idx_profiles_university (university_id),
  KEY idx_profiles_department (department),
  CONSTRAINT fk_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_profiles_university FOREIGN KEY (university_id) REFERENCES universities (id)
) ENGINE = InnoDB;

CREATE TABLE skills (
  id         BIGINT      NOT NULL AUTO_INCREMENT,
  name       VARCHAR(80) NOT NULL,
  created_at DATETIME(6) NOT NULL,
  updated_at DATETIME(6) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_skills_name (name)
) ENGINE = InnoDB;

CREATE TABLE student_skills (
  id         BIGINT      NOT NULL AUTO_INCREMENT,
  profile_id BIGINT      NOT NULL,
  skill_id   BIGINT      NOT NULL,
  skill_type ENUM('LEARN','TEACH') NOT NULL,
  created_at DATETIME(6) NOT NULL,
  updated_at DATETIME(6) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_student_skill (profile_id, skill_id, skill_type),
  KEY idx_student_skills_skill (skill_id),
  KEY idx_student_skills_type (skill_type),
  CONSTRAINT fk_student_skills_profile FOREIGN KEY (profile_id) REFERENCES student_profiles (id) ON DELETE CASCADE,
  CONSTRAINT fk_student_skills_skill FOREIGN KEY (skill_id) REFERENCES skills (id)
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------------
-- Feed
-- ---------------------------------------------------------------------------
CREATE TABLE posts (
  id             BIGINT        NOT NULL AUTO_INCREMENT,
  author_id      BIGINT        NOT NULL,
  content        VARCHAR(3000) NOT NULL,
  visibility     ENUM('CONNECTIONS_ONLY','PRIVATE','PUBLIC') NOT NULL DEFAULT 'PUBLIC',
  shared_post_id BIGINT        NULL,
  community_id   BIGINT        NULL,
  created_at     DATETIME(6)   NOT NULL,
  updated_at     DATETIME(6)   NOT NULL,
  PRIMARY KEY (id),
  KEY idx_posts_author_created (author_id, created_at),
  KEY idx_posts_created (created_at),
  KEY idx_posts_visibility (visibility),
  KEY idx_posts_shared (shared_post_id),
  CONSTRAINT fk_posts_author FOREIGN KEY (author_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_posts_shared FOREIGN KEY (shared_post_id) REFERENCES posts (id) ON DELETE SET NULL
) ENGINE = InnoDB;

CREATE TABLE post_images (
  id         BIGINT       NOT NULL AUTO_INCREMENT,
  post_id    BIGINT       NOT NULL,
  url        VARCHAR(300) NOT NULL,
  sort_order INT          NOT NULL DEFAULT 0,
  created_at DATETIME(6)  NOT NULL,
  updated_at DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  KEY idx_post_images_post (post_id),
  CONSTRAINT fk_post_images_post FOREIGN KEY (post_id) REFERENCES posts (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE comments (
  id         BIGINT        NOT NULL AUTO_INCREMENT,
  post_id    BIGINT        NOT NULL,
  author_id  BIGINT        NOT NULL,
  content    VARCHAR(1000) NOT NULL,
  created_at DATETIME(6)   NOT NULL,
  updated_at DATETIME(6)   NOT NULL,
  PRIMARY KEY (id),
  KEY idx_comments_post (post_id, created_at),
  KEY idx_comments_author (author_id),
  CONSTRAINT fk_comments_post FOREIGN KEY (post_id) REFERENCES posts (id) ON DELETE CASCADE,
  CONSTRAINT fk_comments_author FOREIGN KEY (author_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE post_likes (
  id         BIGINT      NOT NULL AUTO_INCREMENT,
  post_id    BIGINT      NOT NULL,
  user_id    BIGINT      NOT NULL,
  created_at DATETIME(6) NOT NULL,
  updated_at DATETIME(6) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_post_like (post_id, user_id),
  KEY idx_post_likes_user (user_id),
  CONSTRAINT fk_post_likes_post FOREIGN KEY (post_id) REFERENCES posts (id) ON DELETE CASCADE,
  CONSTRAINT fk_post_likes_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE saved_posts (
  id         BIGINT      NOT NULL AUTO_INCREMENT,
  post_id    BIGINT      NOT NULL,
  user_id    BIGINT      NOT NULL,
  created_at DATETIME(6) NOT NULL,
  updated_at DATETIME(6) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_saved_post (post_id, user_id),
  KEY idx_saved_posts_user (user_id),
  CONSTRAINT fk_saved_posts_post FOREIGN KEY (post_id) REFERENCES posts (id) ON DELETE CASCADE,
  CONSTRAINT fk_saved_posts_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------------
-- Network
-- ---------------------------------------------------------------------------
CREATE TABLE connections (
  id           BIGINT      NOT NULL AUTO_INCREMENT,
  requester_id BIGINT      NOT NULL,
  addressee_id BIGINT      NOT NULL,
  status       ENUM('ACCEPTED','PENDING','REJECTED') NOT NULL DEFAULT 'PENDING',
  created_at   DATETIME(6) NOT NULL,
  updated_at   DATETIME(6) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_connection_pair (requester_id, addressee_id),
  KEY idx_connections_addressee (addressee_id, status),
  CONSTRAINT fk_connections_requester FOREIGN KEY (requester_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_connections_addressee FOREIGN KEY (addressee_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE follows (
  id           BIGINT      NOT NULL AUTO_INCREMENT,
  follower_id  BIGINT      NOT NULL,
  following_id BIGINT      NOT NULL,
  created_at   DATETIME(6) NOT NULL,
  updated_at   DATETIME(6) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_follow_pair (follower_id, following_id),
  KEY idx_follows_following (following_id),
  CONSTRAINT fk_follows_follower FOREIGN KEY (follower_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_follows_following FOREIGN KEY (following_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE skill_exchange_requests (
  id             BIGINT       NOT NULL AUTO_INCREMENT,
  requester_id   BIGINT       NOT NULL,
  recipient_id   BIGINT       NOT NULL,
  teach_skill_id BIGINT       NOT NULL,
  learn_skill_id BIGINT       NOT NULL,
  message        VARCHAR(500) NULL,
  status         ENUM('ACCEPTED','CANCELLED','COMPLETED','PENDING','REJECTED') NOT NULL DEFAULT 'PENDING',
  review_rating  INT          NULL,
  review_comment VARCHAR(500) NULL,
  created_at     DATETIME(6)  NOT NULL,
  updated_at     DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  KEY idx_exchange_requester (requester_id, status),
  KEY idx_exchange_recipient (recipient_id, status),
  CONSTRAINT fk_exchange_requester FOREIGN KEY (requester_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_exchange_recipient FOREIGN KEY (recipient_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_exchange_teach_skill FOREIGN KEY (teach_skill_id) REFERENCES skills (id),
  CONSTRAINT fk_exchange_learn_skill FOREIGN KEY (learn_skill_id) REFERENCES skills (id)
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------------
-- Communities
-- ---------------------------------------------------------------------------
CREATE TABLE communities (
  id          BIGINT        NOT NULL AUTO_INCREMENT,
  name        VARCHAR(120)  NOT NULL,
  description VARCHAR(1000) NOT NULL,
  category    VARCHAR(80)   NULL,
  cover_image VARCHAR(300)  NULL,
  creator_id  BIGINT        NOT NULL,
  created_at  DATETIME(6)   NOT NULL,
  updated_at  DATETIME(6)   NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_communities_name (name),
  KEY idx_communities_category (category),
  CONSTRAINT fk_communities_creator FOREIGN KEY (creator_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE community_members (
  id           BIGINT      NOT NULL AUTO_INCREMENT,
  community_id BIGINT      NOT NULL,
  user_id      BIGINT      NOT NULL,
  role         ENUM('MEMBER','MODERATOR','OWNER') NOT NULL DEFAULT 'MEMBER',
  created_at   DATETIME(6) NOT NULL,
  updated_at   DATETIME(6) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_community_member (community_id, user_id),
  KEY idx_community_members_user (user_id),
  CONSTRAINT fk_community_members_community FOREIGN KEY (community_id) REFERENCES communities (id) ON DELETE CASCADE,
  CONSTRAINT fk_community_members_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE community_posts (
  id           BIGINT        NOT NULL AUTO_INCREMENT,
  community_id BIGINT        NOT NULL,
  author_id    BIGINT        NOT NULL,
  content      VARCHAR(2000) NOT NULL,
  created_at   DATETIME(6)   NOT NULL,
  updated_at   DATETIME(6)   NOT NULL,
  PRIMARY KEY (id),
  KEY idx_community_posts_community (community_id, created_at),
  CONSTRAINT fk_community_posts_community FOREIGN KEY (community_id) REFERENCES communities (id) ON DELETE CASCADE,
  CONSTRAINT fk_community_posts_author FOREIGN KEY (author_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

ALTER TABLE posts
  ADD CONSTRAINT fk_posts_community FOREIGN KEY (community_id) REFERENCES communities (id) ON DELETE SET NULL;

-- ---------------------------------------------------------------------------
-- Projects
-- ---------------------------------------------------------------------------
CREATE TABLE projects (
  id          BIGINT        NOT NULL AUTO_INCREMENT,
  owner_id    BIGINT        NOT NULL,
  title       VARCHAR(150)  NOT NULL,
  description VARCHAR(3000) NOT NULL,
  team_size   INT           NOT NULL,
  deadline    DATE          NOT NULL,
  status      ENUM('CANCELLED','COMPLETED','IN_PROGRESS','OPEN') NOT NULL DEFAULT 'OPEN',
  created_at  DATETIME(6)   NOT NULL,
  updated_at  DATETIME(6)   NOT NULL,
  PRIMARY KEY (id),
  KEY idx_projects_status (status),
  KEY idx_projects_owner (owner_id),
  CONSTRAINT fk_projects_owner FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE project_skills (
  id         BIGINT      NOT NULL AUTO_INCREMENT,
  project_id BIGINT      NOT NULL,
  skill_id   BIGINT      NOT NULL,
  created_at DATETIME(6) NOT NULL,
  updated_at DATETIME(6) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_project_skill (project_id, skill_id),
  KEY idx_project_skills_skill (skill_id),
  CONSTRAINT fk_project_skills_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
  CONSTRAINT fk_project_skills_skill FOREIGN KEY (skill_id) REFERENCES skills (id)
) ENGINE = InnoDB;

CREATE TABLE project_applications (
  id           BIGINT       NOT NULL AUTO_INCREMENT,
  project_id   BIGINT       NOT NULL,
  applicant_id BIGINT       NOT NULL,
  message      VARCHAR(500) NULL,
  status       ENUM('ACCEPTED','PENDING','REJECTED') NOT NULL DEFAULT 'PENDING',
  created_at   DATETIME(6)  NOT NULL,
  updated_at   DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_project_application (project_id, applicant_id),
  KEY idx_project_applications_applicant (applicant_id),
  CONSTRAINT fk_project_applications_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
  CONSTRAINT fk_project_applications_applicant FOREIGN KEY (applicant_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE project_members (
  id         BIGINT      NOT NULL AUTO_INCREMENT,
  project_id BIGINT      NOT NULL,
  user_id    BIGINT      NOT NULL,
  role       VARCHAR(60) NULL,
  created_at DATETIME(6) NOT NULL,
  updated_at DATETIME(6) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_project_member (project_id, user_id),
  KEY idx_project_members_user (user_id),
  CONSTRAINT fk_project_members_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
  CONSTRAINT fk_project_members_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------------
-- Messaging
-- ---------------------------------------------------------------------------
CREATE TABLE conversations (
  id              BIGINT      NOT NULL AUTO_INCREMENT,
  user_one_id     BIGINT      NOT NULL,
  user_two_id     BIGINT      NOT NULL,
  last_message_at DATETIME(6) NULL,
  created_at      DATETIME(6) NOT NULL,
  updated_at      DATETIME(6) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_conversation_pair (user_one_id, user_two_id),
  KEY idx_conversations_user_one (user_one_id),
  KEY idx_conversations_user_two (user_two_id),
  CONSTRAINT fk_conversations_user_one FOREIGN KEY (user_one_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_conversations_user_two FOREIGN KEY (user_two_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE messages (
  id              BIGINT        NOT NULL AUTO_INCREMENT,
  conversation_id BIGINT        NOT NULL,
  sender_id       BIGINT        NOT NULL,
  content         VARCHAR(2000) NOT NULL,
  read_at         DATETIME(6)   NULL,
  created_at      DATETIME(6)   NOT NULL,
  updated_at      DATETIME(6)   NOT NULL,
  PRIMARY KEY (id),
  KEY idx_messages_conversation (conversation_id, created_at),
  CONSTRAINT fk_messages_conversation FOREIGN KEY (conversation_id) REFERENCES conversations (id) ON DELETE CASCADE,
  CONSTRAINT fk_messages_sender FOREIGN KEY (sender_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------------
-- Notifications and moderation
-- ---------------------------------------------------------------------------
CREATE TABLE notifications (
  id           BIGINT       NOT NULL AUTO_INCREMENT,
  recipient_id BIGINT       NOT NULL,
  actor_id     BIGINT       NULL,
  type         ENUM('COMMUNITY_JOIN','CONNECTION_ACCEPTED','CONNECTION_REQUEST','NEW_MESSAGE','POST_COMMENT','POST_LIKE','PROJECT_APPLICATION','PROJECT_APPLICATION_ACCEPTED','SKILL_EXCHANGE_ACCEPTED','SKILL_EXCHANGE_REQUEST','VERIFICATION_RESULT') NOT NULL,
  message      VARCHAR(300) NOT NULL,
  reference_id BIGINT       NULL,
  is_read      BIT(1)       NOT NULL DEFAULT b'0',
  created_at   DATETIME(6)  NOT NULL,
  updated_at   DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  KEY idx_notifications_recipient (recipient_id, is_read, created_at),
  CONSTRAINT fk_notifications_recipient FOREIGN KEY (recipient_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_notifications_actor FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE = InnoDB;

CREATE TABLE reports (
  id          BIGINT       NOT NULL AUTO_INCREMENT,
  reporter_id BIGINT       NOT NULL,
  target_type ENUM('COMMENT','COMMUNITY','POST','PROJECT','USER') NOT NULL,
  target_id   BIGINT       NOT NULL,
  reason      VARCHAR(500) NOT NULL,
  status      ENUM('DISMISSED','OPEN','RESOLVED') NOT NULL DEFAULT 'OPEN',
  created_at  DATETIME(6)  NOT NULL,
  updated_at  DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  KEY idx_reports_status (status),
  KEY idx_reports_target (target_type, target_id),
  CONSTRAINT fk_reports_reporter FOREIGN KEY (reporter_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;
