export const cities = {
  yaroslavl: { name: "Ярославль", heading: "Площадки Ярославля" },
  moscow: { name: "Москва", heading: "Площадки Москвы" },
  "nizhny-novgorod": { name: "Нижний Новгород", heading: "Площадки Нижнего Новгорода" },
  "saint-petersburg": { name: "Санкт-Петербург", heading: "Площадки Санкт-Петербурга" },
};

export type CityId = keyof typeof cities;
export const defaultCity: CityId = "yaroslavl";
export const venueTimeZone = "Europe/Moscow";

export function readCity(value: string | null): CityId {
  return value && Object.hasOwn(cities, value) ? value as CityId : defaultCity;
}

export function cityPage(city: CityId) {
  return city === defaultCity ? "/" : `/?${new URLSearchParams({ city })}`;
}

export type Sport = "basketball" | "football" | "volleyball" | "tennis" | "hockey";

export const districts = {
  center: "Центр",
  frunzensky: "Фрунзенский",
  neftestroy: "Нефтестрой",
  khamovniki: "Хамовники",
  "filyovsky-park": "Филёвский Парк",
  danilovsky: "Даниловский",
  krylatskoye: "Крылатское",
  sokolniki: "Сокольники",
  kanavinsky: "Канавинский",
  sovetsky: "Советский",
  petrogradsky: "Петроградский",
  moskovsky: "Московский",
};

export type District = keyof typeof districts;

export type Venue = {
  id: string;
  city: CityId;
  sport: Sport;
  name: string;
  address: string;
  district: District;
  coordinates: [number, number];
};

export const venues: Venue[] = [
  {
    id: "street-basketball-center",
    city: "yaroslavl",
    sport: "basketball",
    name: "Центр уличного баскетбола",
    address: "Которосльная набережная, парк 1000-летия",
    district: "center",
    // The federation lists the park; the marker is placed near the Millennium complex.
    coordinates: [57.6151, 39.8685],
  },
  {
    id: "shinnik",
    city: "yaroslavl",
    sport: "football",
    name: "Стадион «Шинник»",
    address: "пл. Труда, 3",
    district: "center",
    coordinates: [57.629294, 39.866287],
  },
  {
    id: "yaroslavl-volleyball-center",
    city: "yaroslavl",
    sport: "volleyball",
    name: "Волейбольный центр",
    address: "просп. Фрунзе, 87, корп. 1",
    district: "frunzensky",
    coordinates: [57.558656, 39.940158],
  },
  {
    id: "yaroslavl-tennis-club",
    city: "yaroslavl",
    sport: "tennis",
    name: "Ярославский теннисный клуб",
    address: "пл. Челюскинцев, 4",
    district: "center",
    coordinates: [57.624467, 39.899849],
  },
  {
    id: "arena-2000",
    city: "yaroslavl",
    sport: "hockey",
    name: "«Арена-2000 Локомотив»",
    address: "ул. Гагарина, 15",
    district: "neftestroy",
    coordinates: [57.589283, 39.848767],
  },
  {
    id: "moscow-basket-hall",
    city: "moscow",
    sport: "basketball",
    name: "Баскет Холл Москва",
    address: "ул. Островная, 7",
    district: "krylatskoye",
    coordinates: [55.757242, 37.443470],
  },
  {
    id: "moscow-luzhniki-stadium",
    city: "moscow",
    sport: "football",
    name: "Большая спортивная арена «Лужники»",
    address: "Лужнецкая наб., 24",
    district: "khamovniki",
    coordinates: [55.715639, 37.554033],
  },
  {
    id: "moscow-dynamo-volleyball",
    city: "moscow",
    sport: "volleyball",
    name: "Волейбольная арена «Динамо»",
    address: "ул. Василисы Кожиной, 13",
    district: "filyovsky-park",
    coordinates: [55.735208, 37.497252],
  },
  {
    id: "moscow-shiryaevo-tennis",
    city: "moscow",
    sport: "tennis",
    name: "Теннисный центр «Спартак — Ширяево поле»",
    address: "Майский просек, 7",
    district: "sokolniki",
    coordinates: [55.804800, 37.682500],
  },
  {
    id: "moscow-cska-arena",
    city: "moscow",
    sport: "hockey",
    name: "ЦСКА Арена",
    address: "ул. Автозаводская, 23А",
    district: "danilovsky",
    coordinates: [55.701521, 37.644800],
  },
  {
    id: "nn-sovcombank-arena",
    city: "nizhny-novgorod",
    sport: "football",
    name: "Совкомбанк Арена",
    address: "ул. Бетанкура, 1А",
    district: "kanavinsky",
    coordinates: [56.33750, 43.96333],
  },
  {
    id: "nn-meshchersky",
    city: "nizhny-novgorod",
    sport: "basketball",
    name: "ФОК «Мещерский»",
    address: "ул. Карла Маркса, 21",
    district: "kanavinsky",
    coordinates: [56.338739, 43.942763],
  },
  {
    id: "nn-nagorny",
    city: "nizhny-novgorod",
    sport: "hockey",
    name: "Дворец спорта «Нагорный»",
    address: "просп. Гагарина, 29",
    district: "sovetsky",
    coordinates: [56.292028, 43.9791],
  },
  {
    id: "spb-gazprom-arena",
    city: "saint-petersburg",
    sport: "football",
    name: "Газпром Арена",
    address: "Футбольная аллея, 1",
    district: "petrogradsky",
    coordinates: [59.972898, 30.220543],
  },
  {
    id: "spb-yubileyny",
    city: "saint-petersburg",
    sport: "basketball",
    name: "СК «Юбилейный»",
    address: "просп. Добролюбова, 18",
    district: "petrogradsky",
    coordinates: [59.950250, 30.291892],
  },
  {
    id: "spb-ska-arena",
    city: "saint-petersburg",
    sport: "hockey",
    name: "СКА Арена",
    address: "просп. Юрия Гагарина, 8, стр. 1",
    district: "moskovsky",
    coordinates: [59.86919, 30.34189],
  },
];

export function venuePage(venue: Venue) {
  return `/test/${venue.sport}/?${new URLSearchParams({ venue: venue.id })}`;
}
