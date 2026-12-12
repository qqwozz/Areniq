const paths = {
  logo: "M3 19 10.1 5h3.8L21 19h-4.1l-1.6-3.4H8.7L7.1 19H3Zm7.3-6.7h3.4L12 8.6l-1.7 3.7Z",
  location: "M20 10c0 5-8 10-8 10S4 15 4 10a8 8 0 1 1 16 0Z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  search: "M20 20l-4.4-4.4m2.4-5.3a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z",
  back: "M20 12H4m7-7-7 7 7 7",
  arrow: "M7 17 17 7M7 7h10v10",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  reset: "M12 2v3m0 14v3M2 12h3m14 0h3m-3 0a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-5 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
  map: "m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15",
  filter: "M3 7h8m4 0h6M3 17h3m4 0h11m-6-10a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm-5 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
  chevron: "m6 9 6 6 6-6",
  check: "m5 12 4 4L19 6",
  home: "m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z",
  heart: "M20.8 5.7a5 5 0 0 0-7.1 0L12 7.4l-1.7-1.7a5 5 0 0 0-7.1 7.1l1.7 1.7L12 21l7.1-6.5 1.7-1.7a5 5 0 0 0 0-7.1Z",
  close: "m6 6 12 12M18 6 6 18",
};

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill={name === "logo" ? "currentColor" : "none"}
      stroke={name === "logo" ? "none" : "currentColor"} strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}
