-- BACK UP and inspect duplicate IDs before applying. Do not run on production automatically.
SELECT user_id,COUNT(*) AS duplicates FROM user GROUP BY user_id HAVING COUNT(*)>1;
ALTER TABLE user ADD UNIQUE INDEX uq_user_id (user_id);
ALTER TABLE user MODIFY user_pwd VARCHAR(255) NULL;
-- Existing plaintext accounts are denied; verified reset/migration is a separate task.
