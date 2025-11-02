INSERT INTO pve_difficulty(
        code,
        name,
        algorithm,
        calculate_time_ms,
        outcome_depth
    )
VALUES ('EASY', 'Dễ', 'ALPHABETA', 600, 4) ON DUPLICATE KEY
UPDATE name =
VALUES(name);
INSERT INTO pve_difficulty(
        code,
        name,
        algorithm,
        time_ms,
        max_rollout,
        explore_c
    )
VALUES ('MEDIUM', 'Trung bình', 'MCTS', 600, 120, 1.414) ON DUPLICATE KEY
UPDATE name =
VALUES(name);
INSERT INTO pve_difficulty(
        code,
        name,
        algorithm,
        calculate_time_ms,
        outcome_depth
    )
VALUES ('HARD', 'Khó', 'GA', 1000, 6) ON DUPLICATE KEY
UPDATE name =
VALUES(name);