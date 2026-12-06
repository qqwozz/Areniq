import type { CourtBookingConfig } from "../court-template/CourtBooking";

export const hockeyCourt = {
  title: "Хоккей",
  mobileImage: new URL("./court-full.jpg", import.meta.url).href,
  desktopImage: new URL("./court-desktop.jpg", import.meta.url).href,
  dates: [
    { day: "7 дек", weekday: "Пн" },
    { day: "8 дек", weekday: "Вт" },
    { day: "9 дек", weekday: "Ср" },
    { day: "10 дек", weekday: "Чт" },
    { day: "11 дек", weekday: "Пт" },
  ],
  times: ["09:00", "10:00", "11:00", "12:00", "13:00"],
  initialDate: "9 дек",
  initialTime: "11:00",
} satisfies CourtBookingConfig;
