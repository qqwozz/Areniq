ALTER TABLE users
    ADD COLUMN role text NOT NULL DEFAULT 'user'
    CONSTRAINT users_role_check CHECK (role IN ('user', 'admin', 'app_admin'));

UPDATE users
SET role = 'admin'
FROM admins
WHERE users.id = admins.user_id;
