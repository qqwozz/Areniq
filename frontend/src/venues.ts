export type Sport = "basketball" | "football" | "volleyball" | "tennis" | "hockey";

export const districts = {
  center: "Центр",
  frunzensky: "Фрунзенский",
  neftestroy: "Нефтестрой",
  khamovniki: "Хамовники",
  "filyovsky-park": "Филёвский Парк",
  danilovsky: "Даниловский",
  aeroport: "Аэропорт",
  basmanny: "Басманный",
  voykovsky: "Войковский",
  krylatskoye: "Крылатское",
  levoberezhny: "Левобережный",
  "pokrovskoye-streshnevo": "Покровское-Стрешнево",
  preobrazhenskoye: "Преображенское",
  "khoroshevo-mnevniki": "Хорошёво-Мнёвники",
  khoroshevsky: "Хорошёвский",
  donskoy: "Донской",
  lefortovo: "Лефортово",
  nizhegorodsky: "Нижегородский",
  perovo: "Перово",
  ramenki: "Раменки",
  sokolniki: "Сокольники",
  strogino: "Строгино",
  tekstilshchiki: "Текстильщики",
  "troparevo-nikulino": "Тропарёво-Никулино",
  khovrino: "Ховрино",
  "yuzhnoye-medvedkovo": "Южное Медведково",
  "yuzhnoye-tushino": "Южное Тушино",
};

export type District = keyof typeof districts;

export const cities = {
  yaroslavl: {
    name: "Ярославль",
    heading: "Площадки Ярославля",
    center: [57.626, 39.884] as [number, number],
    districts: ["center", "frunzensky", "neftestroy"] as const,
  },
  moscow: {
    name: "Москва",
    heading: "Площадки Москвы",
    center: [55.751, 37.618] as [number, number],
    districts: [
      "aeroport", "basmanny", "voykovsky", "danilovsky", "donskoy", "krylatskoye",
      "levoberezhny", "lefortovo", "nizhegorodsky", "perovo", "pokrovskoye-streshnevo",
      "preobrazhenskoye", "ramenki", "sokolniki", "strogino", "tekstilshchiki",
      "troparevo-nikulino", "filyovsky-park", "khamovniki", "khovrino",
      "khoroshevo-mnevniki", "khoroshevsky", "yuzhnoye-medvedkovo", "yuzhnoye-tushino",
    ] as const,
  },
};

export type CityId = keyof typeof cities;

export function cityFromLocation(): CityId {
  return new URLSearchParams(location.search).get("city") === "moscow" ? "moscow" : "yaroslavl";
}

export type Venue = {
  id: string;
  sport: Sport;
  name: string;
  address: string;
  district: District;
  coordinates: [number, number];
};

export const venues: Venue[] = [
  {
    id: "street-basketball-center",
    sport: "basketball",
    name: "Центр уличного баскетбола",
    address: "Которосльная набережная, парк 1000-летия",
    district: "center",
    // The federation lists the park; the marker is placed near the Millennium complex.
    coordinates: [57.6151, 39.8685],
  },
  {
    id: "shinnik",
    sport: "football",
    name: "Стадион «Шинник»",
    address: "пл. Труда, 3",
    district: "center",
    coordinates: [57.629294, 39.866287],
  },
  {
    id: "yaroslavl-volleyball-center",
    sport: "volleyball",
    name: "Волейбольный центр",
    address: "просп. Фрунзе, 87, корп. 1",
    district: "frunzensky",
    coordinates: [57.558656, 39.940158],
  },
  {
    id: "yaroslavl-tennis-club",
    sport: "tennis",
    name: "Ярославский теннисный клуб",
    address: "пл. Челюскинцев, 4",
    district: "center",
    coordinates: [57.624467, 39.899849],
  },
  {
    id: "arena-2000",
    sport: "hockey",
    name: "«Арена-2000 Локомотив»",
    address: "ул. Гагарина, 15",
    district: "neftestroy",
    coordinates: [57.589283, 39.848767],
  },
];

export function venuePage(venue: Venue, city: CityId) {
  const params = new URLSearchParams({ venue: venue.id });
  if (city === "moscow") params.set("city", city);
  return `/test/${venue.sport}/?${params}`;
}
