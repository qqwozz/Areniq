-- Catalog listings only. Dates, availability, and prices still require venue confirmation.
INSERT INTO courts (id, name, address, timezone, opening_hours, slot_duration_minutes, price_per_slot_kopecks)
SELECT id, name, address, 'Europe/Moscow', '{}'::jsonb, 60, 0
FROM (VALUES
    ('moscow-basket-hall', 'Баскет Холл Москва', 'ул. Островная, 7'),
    ('moscow-megasport', 'Дворец спорта «Мегаспорт»', 'Ходынский бульвар, 3'),
    ('moscow-luzhniki-stadium', 'Большая спортивная арена «Лужники»', 'Лужнецкая наб., 24'),
    ('moscow-lukoil-arena', 'Лукойл Арена', 'Волоколамское ш., 69'),
    ('moscow-rzd-arena', 'РЖД Арена', 'ул. Большая Черкизовская, 125, стр. 1'),
    ('moscow-leto-zhukova', 'Пляжный центр «Лето»', 'просп. Маршала Жукова, 4, стр. 2'),
    ('moscow-dynamo-beach', 'Пляжный центр «Динамо»', 'Ленинградское ш., 39, стр. 53'),
    ('moscow-luzhniki-tennis', 'Дворец тенниса «Лужники»', 'ул. Лужники, 24, стр. 21'),
    ('moscow-samarancha-tennis', 'Теннисный центр имени Самаранча', 'Ленинградское ш., вл. 49'),
    ('moscow-rooftop-tennis', 'Теннисный клуб «Корты на крыше»', 'Спартаковская пл., 16/15, стр. 6'),
    ('moscow-kristall-ice', 'Ледовый дворец «Кристалл»', 'ул. Лужники, 24, стр. 14'),
    ('moscow-vtb-ice', 'Малая арена ВТБ', 'Ленинградский просп., 36')
) AS venues(id, name, address)
ON CONFLICT (id) DO NOTHING;

INSERT INTO court_locations (court_id, city, district, sport, latitude, longitude)
SELECT id, 'moscow', district, sport, latitude, longitude
FROM (VALUES
    ('moscow-basket-hall', 'krylatskoye', 'basketball', 55.757242, 37.443470),
    ('moscow-megasport', 'khoroshevsky', 'basketball', 55.786578, 37.539768),
    ('moscow-luzhniki-stadium', 'khamovniki', 'football', 55.715639, 37.554033),
    ('moscow-lukoil-arena', 'pokrovskoye-streshnevo', 'football', 55.817861, 37.440250),
    ('moscow-rzd-arena', 'preobrazhenskoye', 'football', 55.802766, 37.742268),
    ('moscow-leto-zhukova', 'khoroshevo-mnevniki', 'volleyball', 55.777400, 37.500900),
    ('moscow-dynamo-beach', 'voykovsky', 'volleyball', 55.837268, 37.479277),
    ('moscow-luzhniki-tennis', 'khamovniki', 'tennis', 55.712433, 37.563706),
    ('moscow-samarancha-tennis', 'levoberezhny', 'tennis', 55.845402, 37.472259),
    ('moscow-rooftop-tennis', 'basmanny', 'tennis', 55.776360, 37.680904),
    ('moscow-kristall-ice', 'khamovniki', 'hockey', 55.719708, 37.544629),
    ('moscow-vtb-ice', 'aeroport', 'hockey', 55.791137, 37.559353)
) AS venues(id, district, sport, latitude, longitude)
ON CONFLICT (court_id) DO NOTHING;
