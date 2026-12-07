import type { CourtBookingConfig } from "../court-template/CourtBooking";
import { demoDates } from "../court-template/demo-dates";

export const basketballCourt = {
  title: "Баскетбол",
  mobileImage: new URL("./court-full.png", import.meta.url).href,
  desktopImage: new URL("./court-desktop.png", import.meta.url).href,
  dates: demoDates,
  times: ["09:00", "10:00", "11:00", "12:00", "13:00"],
  initialTime: "11:00",
} satisfies CourtBookingConfig;
