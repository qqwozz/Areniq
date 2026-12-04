import { useId, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent } from "react";
import "./styles.css";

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

function Icon({ name }: { name: keyof typeof iconPaths }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={iconPaths[name]} />
    </svg>
  );
}

export function CourtBooking({ court }: { court: CourtBookingConfig }) {
  const { dates, times } = court;
  const titleId = useId();
  const contentId = useId();
  const timeLabelId = useId();
  const [date, setDate] = useState(() => dates.find(({ day }) => day === court.initialDate)?.day ?? dates[0]?.day);
  const [time, setTime] = useState(() => times.find((slot) => slot === court.initialTime) ?? times[0]);
  const [collapsed, setCollapsed] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [contentHeight, setContentHeight] = useState(0);
  const [dragOffset, setDragOffset] = useState<number | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointerId: number; startY: number } | null>(null);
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
    if (!event.isPrimary || event.button !== 0) return;
    ignoreClick.current = false;
    drag.current = { pointerId: event.pointerId, startY: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragOffset(restingOffset);
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    if (drag.current?.pointerId !== event.pointerId) return;
    const delta = event.clientY - drag.current.startY;
    if (Math.abs(delta) > 6) ignoreClick.current = true;
    const offset = restingOffset + delta;
    setDragOffset(offset < 0 ? Math.max(-18, offset * 0.24) : Math.min(contentHeight, offset));
  }

  function endDrag(event: PointerEvent<HTMLButtonElement>) {
    if (drag.current?.pointerId !== event.pointerId) return;
    const delta = event.clientY - drag.current.startY;
    const threshold = Math.min(42, contentHeight / 3);
    if (event.type === "pointerup" && Math.abs(delta) > 6) {
      ignoreClick.current = true;
      if (delta > threshold) setCollapsed(true);
      if (delta < -threshold) setCollapsed(false);
    }
    drag.current = null;
    setDragOffset(null);
  }

  return (
    <main className="page" aria-labelledby={titleId}>
      <picture>
        <source media="(min-width: 1000px) and (min-aspect-ratio: 4/3)" srcSet={court.desktopImage} />
        <img className="court__photo" src={court.mobileImage} alt="" draggable={false} />
      </picture>
      <div className="screen" data-dragging={dragOffset !== null} style={sheetStyle}>
        <header className="court__header">
          <a className="icon-button" href={court.backHref ?? "/"} aria-label="Назад">
            <Icon name="back" />
          </a>
          <h1 id={titleId}>{court.title}</h1>
        </header>

        <section className="booking" aria-label="Бронирование площадки">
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
            <div className="booking__choices" role="group" aria-label="Дата">
              {dates.map(({ day, weekday }) => (
                <button type="button" key={day} className="date"
                  aria-pressed={day === date} onClick={() => { setDate(day); setConfirmed(false); }}>
                  <span>{day}</span>
                  <small>{weekday}</small>
                </button>
              ))}
            </div>

            <h2 id={timeLabelId}>Время</h2>
            <div className="booking__choices" role="group" aria-labelledby={timeLabelId}>
              {times.map((slot) => (
                <button type="button" key={slot} className="time"
                  aria-pressed={slot === time} onClick={() => { setTime(slot); setConfirmed(false); }}>
                  {slot}
                </button>
              ))}
            </div>

            <button type="button" className="booking__submit" disabled={!date || !time}
              onClick={() => setConfirmed(true)}>
              <Icon name="calendar" />
              Забронировать
            </button>
            <p className="booking__status" role="status">
              {confirmed && `Выбрано ${date} в ${time}. Тестовое бронирование.`}
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
