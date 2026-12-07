CREATE TABLE court_locations (
    court_id varchar(64) PRIMARY KEY REFERENCES courts (id) ON DELETE CASCADE,
    city text NOT NULL,
    district text NOT NULL,
    sport text NOT NULL CHECK (sport IN ('basketball', 'football', 'volleyball', 'tennis', 'hockey')),
    latitude double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180)
);

CREATE INDEX court_locations_city_idx ON court_locations (city);

-- Catalog listings only. Opening hours are empty until verified for booking.
INSERT INTO courts (id, name, address, timezone, opening_hours, slot_duration_minutes, price_per_slot_kopecks)
VALUES
    ('moscow-druzhba', 'УСЗ «Дружба»', 'Лужнецкая наб., 24, стр. 5', 'Europe/Moscow', '{}', 60, 0),
    ('moscow-dynamo-volleyball', 'Волейбольная арена «Динамо»', 'ул. Василисы Кожиной, 13', 'Europe/Moscow', '{}', 60, 0),
    ('moscow-cska-arena', 'ЦСКА Арена', 'ул. Автозаводская, 23А', 'Europe/Moscow', '{}', 60, 0)
ON CONFLICT (id) DO NOTHING;

INSERT INTO court_locations (court_id, city, district, sport, latitude, longitude)
VALUES
    ('moscow-druzhba', 'moscow', 'khamovniki', 'basketball', 55.712651, 37.566515),
    ('moscow-dynamo-volleyball', 'moscow', 'filyovsky-park', 'volleyball', 55.735208, 37.497252),
    ('moscow-cska-arena', 'moscow', 'danilovsky', 'hockey', 55.701521, 37.644800);
