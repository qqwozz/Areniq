import { basketballCourt } from "../test/basketball/court";
import { footballCourt } from "../test/football/court";
import { hockeyCourt } from "../test/hockey/court";
import { tennisCourt } from "../test/tennis/court";
import { volleyballCourt } from "../test/volleyball/court";
import type { Sport } from "./venues";

export const courtTemplates = {
  basketball: basketballCourt,
  football: footballCourt,
  volleyball: volleyballCourt,
  tennis: tennisCourt,
  hockey: hockeyCourt,
};

export const sports = {
  basketball: { label: "Баскетбол", symbol: "🏀", image: basketballCourt.desktopImage },
  football: { label: "Футбол", symbol: "⚽️", image: footballCourt.desktopImage },
  volleyball: { label: "Волейбол", symbol: "🏐", image: volleyballCourt.desktopImage },
  tennis: { label: "Теннис", symbol: "🎾", image: tennisCourt.desktopImage },
  hockey: { label: "Хоккей", symbol: "🏒", image: hockeyCourt.desktopImage },
} satisfies Record<Sport, { label: string; symbol: string; image: string }>;
