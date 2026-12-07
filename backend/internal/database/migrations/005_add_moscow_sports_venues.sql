-- These catalog listings have no verified booking schedule or price.
WITH venues (id, name, address, district, sport, latitude, longitude) AS (
    VALUES
        ('moscow-dynamo-basket', 'Дворец спорта «Динамо»', 'ул. Лавочкина, 32', 'khovrino', 'basketball', 55.855560, 37.495680),
        ('moscow-trinta', 'Баскетбольный комплекс «Тринта»', 'Загородное ш., 2А', 'donskoy', 'basketball', 55.700324, 37.609919),
        ('moscow-podmostom', 'Баскетбольная площадка «Под мостом»', 'ул. Лужники, 24', 'khamovniki', 'basketball', 55.713900, 37.557900),
        ('moscow-veb-arena', 'ВЭБ Арена', '3-я Песчаная ул., 2А', 'khoroshevsky', 'football', 55.791428, 37.516184),
        ('moscow-moskvich-stadium', 'Стадион «Москвич»', 'Люблинская ул., 15/46, стр. 7', 'tekstilshchiki', 'football', 55.708056, 37.735833),
        ('moscow-salut-geraklion', 'Стадион «Салют Гераклион»', 'Лодочная ул., 15, стр. 1А', 'yuzhnoye-tushino', 'football', 55.838890, 37.459514),
        ('moscow-vorobyovy-gory-beach', 'Пляжный центр «Воробьёвы горы»', 'ул. Косыгина, 28, стр. 19', 'ramenki', 'volleyball', 55.710570, 37.546848),
        ('moscow-luch-volleyball', 'Спортивный комплекс «Луч»', '1-я Владимирская ул., 10Д', 'perovo', 'volleyball', 55.759608, 37.770942),
        ('moscow-leto-troparevo', 'Пляжный центр «Лето» в Тропарёве', 'Востряковское ш., 7А', 'troparevo-nikulino', 'volleyball', 55.661709, 37.455103),
        ('moscow-shiryaevo-tennis', 'Теннисный центр «Спартак — Ширяево поле»', 'Майский просек, 7', 'sokolniki', 'tennis', 55.804800, 37.682500),
        ('moscow-tennis-park', 'Теннисный клуб «Теннис Парк»', 'Рязанский просп., 4', 'nizhegorodsky', 'tennis', 55.728412, 37.744876),
        ('moscow-energiya-tennis', 'Теннисные корты «Энергия»', '2-й Краснокурсантский пр., 12, стр. 7', 'lefortovo', 'tennis', 55.762172, 37.701358),
        ('moscow-yantar-ice', 'Ледовая арена «Янтарь»', 'ул. Маршала Катукова, 22', 'strogino', 'hockey', 55.804147, 37.410894),
        ('moscow-medvedkovo-ice', 'Ледовый дворец «Медведково»', 'Заповедная ул., 3', 'yuzhnoye-medvedkovo', 'hockey', 55.866455, 37.633464),
        ('moscow-sokolniki-ice', 'Ледовый дворец «Сокольники»', 'ул. Сокольнический Вал, 1Б', 'sokolniki', 'hockey', 55.792909, 37.671588)
), inserted_courts AS (
    INSERT INTO courts (id, name, address, timezone, opening_hours, slot_duration_minutes, price_per_slot_kopecks)
    SELECT id, name, address, 'Europe/Moscow', '{}'::jsonb, 60, 0
    FROM venues
    ON CONFLICT (id) DO NOTHING
    RETURNING id
)
INSERT INTO court_locations (court_id, city, district, sport, latitude, longitude)
SELECT venues.id, 'moscow', district, sport, latitude, longitude
FROM venues
WHERE venues.id IN (SELECT id FROM inserted_courts)
   OR EXISTS (SELECT 1 FROM courts WHERE courts.id = venues.id)
ON CONFLICT (court_id) DO NOTHING;
