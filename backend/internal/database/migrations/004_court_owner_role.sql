ALTER TABLE users DROP CONSTRAINT users_role_check;

UPDATE users
SET role = 'app_admin'
WHERE role = 'admin';

UPDATE users
SET role = 'court_owner'
WHERE role = 'user'
  AND EXISTS (SELECT 1 FROM court_owners WHERE court_owners.user_id = users.id);

ALTER TABLE users
    ADD CONSTRAINT users_role_check CHECK (role IN ('user', 'court_owner', 'app_admin'));
