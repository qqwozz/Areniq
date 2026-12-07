import { useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { createPortal } from "react-dom";

import { CourtBooking } from "../test/court-template/CourtBooking";
import baseStyles from "../test/court-template/styles.css?inline";
import photoStyles from "./court-photo.css?inline";
import footballStyles from "../test/football/styles.css?inline";
import volleyballStyles from "../test/volleyball/styles.css?inline";
import tennisStyles from "../test/tennis/styles.css?inline";
import hockeyStyles from "../test/hockey/styles.css?inline";
import { courtTemplates } from "./courts";
import type { Sport, Venue } from "./venues";

const sportStyles: Record<Sport, string> = {
  basketball: "",
  football: footballStyles,
  volleyball: volleyballStyles,
  tennis: tennisStyles,
  hockey: hockeyStyles,
};

const sceneStyles = `
  .court__photo {
    transform: scale(.22);
    transform-origin: var(--court-origin-x) var(--court-origin-y);
    transition: transform var(--court-duration) var(--court-easing);
  }
  :host([data-expanded="true"]) .court__photo { transform: none; }
  .screen {
    animation: none;
    opacity: 0;
    visibility: hidden;
    transform: translateY(12px);
    transition: opacity .24s ease, transform .3s ease, visibility .24s;
  }
  :host([data-ready="true"]) .screen {
    opacity: 1;
    visibility: visible;
    transform: none;
  }
  .court__header { padding-top: max(2cqw, env(safe-area-inset-top)); }
  .booking { padding-bottom: max(var(--bottom-bleed), env(safe-area-inset-bottom)); }
  @media (prefers-reduced-motion: reduce) {
    .court__photo, .screen { transition: none; }
  }
`;

const expandDuration = 650;
const collapseDuration = 440;
const tileWidth = 66;
const tileHeight = 114;

export type CourtPreview = { venue: Venue; x: number; y: number };

export function CourtScene({ preview, closing, onBack, onClosed }: {
  preview: CourtPreview;
  closing: boolean;
  onBack: () => void;
  onClosed: () => void;
}) {
  const hostRef = useRef<HTMLElement>(null);
  const [shadow, setShadow] = useState<ShadowRoot | null>(null);
  const [visible, setVisible] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [ready, setReady] = useState(false);
  const { venue, x, y } = preview;

  useLayoutEffect(() => {
    const host = hostRef.current;
    if (host) setShadow(host.shadowRoot ?? host.attachShadow({ mode: "open" }));

    const app = document.getElementById("root");
    if (!app) return;
    const wasInert = app.inert;
    app.inert = true;
    return () => { app.inert = wasInert; };
  }, []);

  useLayoutEffect(() => {
    if (!shadow) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (closing) {
      setReady(false);
      setExpanded(false);
      const timer = setTimeout(onClosed, reducedMotion ? 0 : collapseDuration);
      return () => clearTimeout(timer);
    }
    if (reducedMotion) {
      setVisible(true);
      setExpanded(true);
      setReady(true);
      return;
    }

    let disposed = false;
    let started = false;
    let revealTimer: ReturnType<typeof setTimeout>;
    let controlTimer: ReturnType<typeof setTimeout>;

    function startPreview() {
      if (disposed || started) return;
      started = true;
      clearTimeout(photoDeadline);
      setVisible(true);
      revealTimer = setTimeout(() => {
        setExpanded(true);
        controlTimer = setTimeout(() => setReady(true), expandDuration);
      }, 80);
    }

    const photoDeadline = setTimeout(startPreview, 400);
    const photo = shadow.querySelector("img");
    if (photo && !photo.complete) void photo.decode().then(startPreview, startPreview);
    else startPreview();

    return () => {
      disposed = true;
      clearTimeout(photoDeadline);
      clearTimeout(revealTimer);
      clearTimeout(controlTimer);
    };
  }, [shadow, closing, onClosed]);

  useLayoutEffect(() => {
    if (!ready || closing) return;
    const back = shadow?.querySelector<HTMLButtonElement>("[aria-label='Назад к карте']");
    back?.focus({ preventScroll: true });
  }, [ready, closing, shadow]);

  const style = {
    "--court-origin-x": `${x}px`,
    "--court-origin-y": `${y}px`,
    "--court-tile-width": `${tileWidth}px`,
    "--court-tile-height": `${tileHeight}px`,
    "--court-duration": `${closing ? collapseDuration : expandDuration}ms`,
  } as CSSProperties;

  return createPortal(
    <section className="court-scene" ref={hostRef} data-visible={visible} data-expanded={expanded} data-ready={ready && !closing}
      data-closing={closing} inert={!ready || closing} aria-hidden={!ready || closing || undefined}
      aria-label={`Карточка площадки: ${venue.name}`} style={style}>
      {shadow && createPortal(
        <>
          <style>{[baseStyles, photoStyles, sportStyles[venue.sport], sceneStyles].join("\n").replaceAll(":root", ":host")}</style>
          <CourtBooking court={courtTemplates[venue.sport]} selectedVenue={venue} onBack={onBack} />
        </>,
        shadow,
      )}
    </section>,
    document.body,
  );
}
