CREATE TABLE users (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name varchar(120) NOT NULL CHECK (btrim(name) <> ''),
    nick varchar(40) NOT NULL CHECK (btrim(nick) <> ''),
    primary_sport varchar(64)
);

CREATE UNIQUE INDEX users_nick_unique ON users (lower(nick));

CREATE TABLE courts (
    id varchar(64) PRIMARY KEY,
    name varchar(120) NOT NULL CHECK (btrim(name) <> ''),
    address varchar(300) NOT NULL,
    timezone text NOT NULL,
    opening_hours jsonb NOT NULL CHECK (jsonb_typeof(opening_hours) = 'object'),
    slot_duration_minutes integer NOT NULL CHECK (slot_duration_minutes BETWEEN 1 AND 1440),
    photos jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(photos) = 'array'),
    price_per_slot_kopecks integer NOT NULL CHECK (price_per_slot_kopecks >= 0)
);

CREATE TABLE admins (
    user_id bigint PRIMARY KEY REFERENCES users (id),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE court_owners (
    court_id varchar(64) PRIMARY KEY REFERENCES courts (id),
    user_id bigint NOT NULL REFERENCES users (id),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX court_owners_user_id_idx ON court_owners (user_id);

-- Preserve the existing court IDs without inventing addresses or opening hours.
-- An empty schedule keeps legacy courts unbookable until configured.
INSERT INTO courts (id, name, address, timezone, opening_hours, slot_duration_minutes, price_per_slot_kopecks)
SELECT DISTINCT court_id, court_id, '', 'UTC', '{}'::jsonb, 60, 0
FROM bookings;

ALTER TABLE bookings
    ADD COLUMN user_id bigint,
    ADD CONSTRAINT bookings_user_fk FOREIGN KEY (user_id) REFERENCES users (id),
    ADD CONSTRAINT bookings_court_fk FOREIGN KEY (court_id) REFERENCES courts (id),
    ADD COLUMN price_kopecks integer CHECK (price_kopecks >= 0),
    ADD COLUMN status text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
    ADD COLUMN created_at timestamptz,
    ALTER COLUMN created_at SET DEFAULT now(),
    DROP CONSTRAINT bookings_no_overlap,
    ADD CONSTRAINT bookings_no_overlap EXCLUDE USING gist (
        court_id WITH =,
        tstzrange(starts_at, ends_at, '[)') WITH &&
    ) WHERE (status = 'confirmed');
