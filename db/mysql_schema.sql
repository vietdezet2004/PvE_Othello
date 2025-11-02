CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  email VARCHAR(190) UNIQUE,
  password_hash VARCHAR(190) NOT NULL,
  display_name VARCHAR(190),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
CREATE TABLE IF NOT EXISTS pve_difficulty (
  code VARCHAR(40) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  algorithm VARCHAR(40) NOT NULL,
  calculate_time_ms INT,
  outcome_depth INT,
  time_ms INT,
  max_rollout INT,
  explore_c DOUBLE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
CREATE TABLE IF NOT EXISTS pve_match (
  id CHAR(36) PRIMARY KEY,
  user_id INT,
  pve_difficultycode VARCHAR(40) NOT NULL,
  user_color ENUM('BLACK', 'WHITE') NOT NULL,
  started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  finished_at DATETIME NULL,
  winner ENUM('USER', 'AI', 'DRAW') NULL,
  black_count INT NULL,
  white_count INT NULL,
  state JSON NULL,
  CONSTRAINT fk_match_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_match_diff FOREIGN KEY (pve_difficultycode) REFERENCES pve_difficulty(code)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;