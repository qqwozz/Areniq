import type { CourtBookingConfig } from "../court-template/CourtBooking";

export const basketballCourt = {
  title: "Баскетбол",
  mobileImage: new URL("./court-full.png", import.meta.url).href,
  desktopImage: new URL("./court-desktop.png", import.meta.url).href,
  dates: [
    { day: "1 дек", weekday: "Пн" },
    { day: "2 дек", weekday: "Вт" },
    { day: "3 дек", weekday: "Ср" },
    { day: "4 дек", weekday: "Чт" },
    { day: "5 дек", weekday: "Пт" },
  ],
  times: ["09:00", "10:00", "11:00", "12:00", "13:00"],
  initialDate: "3 дек",
  initialTime: "11:00",
} satisfies CourtBookingConfig;
