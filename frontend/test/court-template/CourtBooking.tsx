import { CourtPhoto } from "../../src/CourtPhoto";
import { cityPage, defaultCity, venues } from "../../src/venues";
import type { Venue } from "../../src/venues";
import { useId, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent } from "react";

export type CourtBookingConfig = {
  title: string;
  mobileImage: string;
  desktopImage: string;
  backHref?: string;
  dates: readonly { day: string; weekday: string }[];
  times: readonly string[];
  initialDate?: string;
  initialTime?: string;
};

const iconPaths = {
  back: "M20 12H4m7-7-7 7 7 7",
  calendar: "M6 4h12a3 3 0 0 1 3 3v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a3 3 0 0 1 3-3Zm-3 5h18M8 2v4m8-4v4M7 13h.01",
};
const overdragResistance = .24;

function Icon({ name }: { name: keyof typeof iconPaths }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={iconPaths[name]} />
    </svg>
  );
}

export function CourtBooking({ court, selectedVenue, onBack }: {
  court: CourtBookingConfig;
  selectedVenue?: Venue;
  onBack?: () => void;
}) {
  const { dates, times } = court;
  const venueId = new URLSearchParams(window.location.search).get("venue");
  const sport = selectedVenue?.sport ?? window.location.pathname.split("/")[2];
  const venue = selectedVenue ?? venues.find((item) => item.id === venueId && item.sport === sport);
  const backHref = court.backHref ?? cityPage(venue?.city ?? defaultCity);
  const Surface = selectedVenue ? "article" : "main";
  const Heading = selectedVenue ? "h2" : "h1";

  const titleId = useId();
  const contentId = useId();
  const dateLabelId = useId();
  const timeLabelId = useId();
  const statusId = useId();
  const [date, setDate] = useState(() => dates.find(({ day }) => day === court.initialDate)?.day ?? dates[0]?.day);
  const [time, setTime] = useState(() => times.find((slot) => slot === court.initialTime) ?? times[0]);
  const [collapsed, setCollapsed] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [contentHeight, setContentHeight] = useState(0);
  const [dragOffset, setDragOffset] = useState<number | null>(null);
  const bookingRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointerId: number; startY: number; startOffset: number } | null>(null);
  const ignoreClick = useRef(false);

  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content) return;

    const updateHeight = () => setContentHeight(content.offsetHeight);
    const observer = new ResizeObserver(updateHeight);
    observer.observe(content);
    updateHeight();
    return () => observer.disconnect();
  }, []);

  const restingOffset = collapsed ? contentHeight : 0;
  const sheetStyle = { "--sheet-offset": `${dragOffset ?? restingOffset}px` } as CSSProperties;

  function startDrag(event: PointerEvent<HTMLButtonElement>) {
    const sheet = bookingRef.current;
    if (!event.isPrimary || event.button !== 0 || !sheet) return;
    const transform = getComputedStyle(sheet).transform;
    const startOffset = transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42;
    ignoreClick.current = false;
    drag.current = { pointerId: event.pointerId, startY: event.clientY, startOffset };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragOffset(startOffset);
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    if (drag.current?.pointerId !== event.pointerId) return;
    const delta = event.clientY - drag.current.startY;
    if (Math.abs(delta) > 6) ignoreClick.current = true;
    const start = drag.current.startOffset;
    const offset = (start < 0 ? start / overdragResistance : start) + delta;
    setDragOffset(offset < 0 ? Math.max(-18, offset * overdragResistance) : Math.min(contentHeight, offset));
  }

  function endDrag(event: PointerEvent<HTMLButtonElement>) {
    if (drag.current?.pointerId !== event.pointerId) return;
    const delta = event.clientY - drag.current.startY;
    const threshold = Math.min(42, contentHeight / 3);
    if (event.type === "pointerup" && Math.abs(delta) > 6) {
      ignoreClick.current = true;
      setCollapsed(Math.abs(delta) > threshold
        ? delta > 0
        : drag.current.startOffset + delta >= contentHeight / 2);
    }
    drag.current = null;
    setDragOffset(null);
  }

  return (
    <Surface className="page" aria-labelledby={titleId}>
      <CourtPhoto desktopImage={court.desktopImage} mobileImage={court.mobileImage} sport={sport} />
      <div className="screen" data-dragging={dragOffset !== null} style={sheetStyle}>
        <header className="court__header">
          {onBack ? (
            <button type="button" className="icon-button" onClick={onBack} aria-label="Назад к карте">
              <Icon name="back" />
            </button>
          ) : (
            <a className="icon-button" href={backHref} aria-label="Назад">
              <Icon name="back" />
            </a>
          )}
          <div className="court__heading">
            <Heading id={titleId}>{venue?.name ?? court.title}</Heading>
            {venue && <p>{venue.address}</p>}
          </div>
        </header>

        <section className="booking" ref={bookingRef} aria-label="Бронирование площадки">
          <button type="button" className="booking__handle" aria-controls={contentId}
            aria-expanded={!collapsed} aria-label={collapsed ? "Показать бронирование" : "Свернуть бронирование"}
            onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag}
            onPointerCancel={endDrag} onLostPointerCapture={endDrag}
            onClick={(event) => {
              if (event.detail === 0 || !ignoreClick.current) setCollapsed((closed) => !closed);
              ignoreClick.current = false;
            }}
          />
          <div className="booking__content" id={contentId} ref={contentRef} inert={collapsed}>
            <div className="booking__slots">
              <h2 className="booking__label" id={dateLabelId}>Дата</h2>
              <div className="booking__choices" role="group" aria-labelledby={dateLabelId}>
                {dates.map(({ day, weekday }) => (
                  <button type="button" key={day} className="date"
                    aria-pressed={day === date} onClick={() => { setDate(day); setConfirmed(false); }}>
                    <span>{day}</span>
                    <small>{weekday}</small>
                  </button>
                ))}
              </div>

              <h2 className="booking__label" id={timeLabelId}>Время</h2>
              <div className="booking__choices" role="group" aria-labelledby={timeLabelId}>
                {times.map((slot) => (
                  <button type="button" key={slot} className="time"
                    aria-pressed={slot === time} onClick={() => { setTime(slot); setConfirmed(false); }}>
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div className="booking__footer">
              <p className="booking__status" id={statusId} role="status">
                {confirmed ? `Демо: выбрано ${date} в ${time}` : "Демо-бронирование"}
              </p>
              <button type="button" className="booking__submit" disabled={!date || !time} aria-describedby={statusId}
                onClick={() => setConfirmed(true)}>
                <Icon name="calendar" />
                Подтвердить выбор
              </button>
            </div>
          </div>
        </section>
      </div>
    </Surface>
  );
}
