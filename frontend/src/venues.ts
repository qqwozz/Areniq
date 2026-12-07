export const city = { name: "Ярославль", timezone: "Europe/Moscow" };

export type Sport = "basketball" | "football" | "volleyball" | "tennis" | "hockey";

export const districts = {
  center: "Центр",
  frunzensky: "Фрунзенский",
  neftestroy: "Нефтестрой",
};

export type District = keyof typeof districts;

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

export function venuePage(venue: Venue) {
  return `/test/${venue.sport}/?${new URLSearchParams({ venue: venue.id })}`;
}
