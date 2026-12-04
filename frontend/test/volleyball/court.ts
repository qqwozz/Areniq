import type { CourtBookingConfig } from "../court-template/CourtBooking";

export const volleyballCourt = {
  title: "Волейбол",
  mobileImage: new URL("./court-full.jpg", import.meta.url).href,
  desktopImage: new URL("./court-desktop.jpg", import.meta.url).href,
  dates: [
    { day: "1 дек", weekday: "Вт" },
    { day: "2 дек", weekday: "Ср" },
    { day: "3 дек", weekday: "Чт" },
    { day: "4 дек", weekday: "Пт" },
    { day: "5 дек", weekday: "Сб" },
  ],
  times: ["09:00", "10:00", "11:00", "12:00", "13:00"],
  initialDate: "3 дек",
  initialTime: "11:00",
} satisfies CourtBookingConfig;
