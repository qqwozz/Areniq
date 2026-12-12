import { venueTimeZone } from "../../src/venues";

const dateParts = new Intl.DateTimeFormat("en", {
  timeZone: venueTimeZone,
  year: "numeric",
  month: "numeric",
  day: "numeric",
}).formatToParts(new Date());

const part = (type: "year" | "month" | "day") => Number(dateParts.find((item) => item.type === type)?.value);
const dayLabel = new Intl.DateTimeFormat("ru", { timeZone: "UTC", day: "numeric", month: "short" });
const weekdayLabel = new Intl.DateTimeFormat("ru", { timeZone: "UTC", weekday: "short" });

export const demoDates = Array.from({ length: 5 }, (_, index) => {
  const date = new Date(Date.UTC(part("year"), part("month") - 1, part("day") + index + 1));
  return {
    day: dayLabel.format(date),
    weekday: weekdayLabel.format(date).replace(/^./u, (letter) => letter.toLocaleUpperCase("ru")),
  };
});
