-- ================================================================
-- Secure Proctored Online Quiz Platform - MySQL Schema
-- ================================================================

CREATE DATABASE IF NOT EXISTS proctor_db;
USE proctor_db;

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    username    VARCHAR(100) NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,
    role        ENUM('STUDENT', 'TEACHER') NOT NULL,
    INDEX idx_users_username (username)
);

-- Quizzes table
CREATE TABLE IF NOT EXISTS quizzes (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    title               VARCHAR(255) NOT NULL,
    duration            INT NOT NULL COMMENT 'Duration in minutes',
    fullscreen_required BOOLEAN NOT NULL DEFAULT TRUE,
    max_violations      INT NOT NULL DEFAULT 3,
    quiz_code           VARCHAR(20) NOT NULL UNIQUE,
    teacher_id          BIGINT NOT NULL,
    FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_quizzes_quiz_code (quiz_code),
    INDEX idx_quizzes_teacher (teacher_id)
);

-- Questions table
CREATE TABLE IF NOT EXISTS questions (
    id             BIGINT AUTO_INCREMENT PRIMARY KEY,
    quiz_id        BIGINT NOT NULL,
    text           TEXT NOT NULL,
    option_a       VARCHAR(500) NOT NULL,
    option_b       VARCHAR(500) NOT NULL,
    option_c       VARCHAR(500) NOT NULL,
    option_d       VARCHAR(500) NOT NULL,
    correct_option CHAR(1) NOT NULL COMMENT 'A, B, C, or D',
    FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE,
    INDEX idx_questions_quiz (quiz_id)
);

-- Attempts table
CREATE TABLE IF NOT EXISTS attempts (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT NOT NULL,
    quiz_id    BIGINT NOT NULL,
    start_time DATETIME NOT NULL,
    end_time   DATETIME,
    score      INT,
    status     ENUM('ONGOING', 'SUBMITTED', 'DISQUALIFIED') NOT NULL DEFAULT 'ONGOING',
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (quiz_id)    REFERENCES quizzes(id) ON DELETE CASCADE,
    UNIQUE KEY uq_attempt (student_id, quiz_id),
    INDEX idx_attempts_student (student_id),
    INDEX idx_attempts_quiz (quiz_id)
);

-- Violations table
CREATE TABLE IF NOT EXISTS violations (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    attempt_id BIGINT NOT NULL,
    type       ENUM('EXIT_FULLSCREEN', 'TAB_SWITCH', 'WINDOW_MINIMIZE', 'BROWSER_BLUR') NOT NULL,
    timestamp  DATETIME NOT NULL,
    FOREIGN KEY (attempt_id) REFERENCES attempts(id) ON DELETE CASCADE,
    INDEX idx_violations_attempt (attempt_id),
    INDEX idx_violations_timestamp (timestamp)
);
