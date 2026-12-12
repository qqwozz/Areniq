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
    opacity: 0;
    transform: scale(.62);
    transform-origin: var(--court-origin-x) var(--court-origin-y);
    transition: transform var(--court-duration) var(--court-easing), opacity .18s ease;
  }
  :host([data-photo-ready="true"]) .court__photo { opacity: 1; }
  :host([data-expanded="true"]) .court__photo { transform: none; }
  .screen {
    animation: none;
    opacity: 0;
    visibility: hidden;
    transform: translateY(8px);
    transition: opacity .15s ease, transform .18s ease, visibility 0s linear .15s;
  }
  :host([data-expanded="true"]:not([data-closing="true"])) .screen {
    opacity: 1;
    visibility: visible;
    transform: none;
    transition-delay: .20s, .20s, .20s;
  }
  .court__header { padding-top: max(2cqw, env(safe-area-inset-top)); }
  .booking { padding-bottom: max(var(--bottom-bleed), env(safe-area-inset-bottom)); }
  @media (prefers-reduced-motion: reduce) {
    .court__photo, .screen { transition: none; }
  }
`;

const expandDuration = 420;
const collapseDuration = 340;

export type CourtPreview = {
  venue: Venue;
  x: number;
  y: number;
  width: number;
  height: number;
  trigger?: HTMLElement;
};

export function CourtScene({ preview, closing, onBack, onClosed }: {
  preview: CourtPreview;
  closing: boolean;
  onBack: () => void;
  onClosed: () => void;
}) {
  const hostRef = useRef<HTMLElement>(null);
  const restoreFocus = useRef(false);
  const [shadow, setShadow] = useState<ShadowRoot | null>(null);
  const [visible, setVisible] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [ready, setReady] = useState(false);
  const [photoReady, setPhotoReady] = useState(false);
  const { venue, x, y, width, height, trigger } = preview;

  useLayoutEffect(() => {
    const host = hostRef.current;
    if (host) setShadow(host.shadowRoot ?? host.attachShadow({ mode: "open" }));

    const app = document.getElementById("root");
    if (!app) return;
    const wasInert = app.inert;
    const root = document.documentElement;
    const { overflowY, scrollbarGutter } = root.style;
    if (window.innerWidth > root.clientWidth) root.style.scrollbarGutter = "stable";
    root.style.overflowY = "hidden";
    app.inert = true;
    return () => {
      root.style.overflowY = overflowY;
      root.style.scrollbarGutter = scrollbarGutter;
      app.inert = wasInert;
      if (restoreFocus.current) trigger?.focus({ preventScroll: true });
    };
  }, [trigger]);

  useLayoutEffect(() => {
    if (!shadow) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (closing) {
      restoreFocus.current = true;
      setReady(false);
      setExpanded(false);
      return;
    }
    restoreFocus.current = false;
    let disposed = false;
    let started = false;
    let frame = 0;

    function startPreview() {
      if (disposed || started) return;
      started = true;
      clearTimeout(photoDeadline);
      setVisible(true);
      if (reducedMotion) {
        setExpanded(true);
        setReady(true);
        return;
      }
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => setExpanded(true));
      });
    }

    const photo = shadow.querySelector("img");
    const photoDeadline = setTimeout(startPreview, 150);
    if (photo?.complete && photo.naturalWidth) {
      setPhotoReady(true);
      startPreview();
    } else if (photo) {
      void photo.decode().then(() => {
        if (disposed) return;
        setPhotoReady(true);
        startPreview();
      }, startPreview);
    }
    if (reducedMotion || !photo) startPreview();

    return () => {
      disposed = true;
      clearTimeout(photoDeadline);
      cancelAnimationFrame(frame);
    };
  }, [shadow, closing]);

  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host || (!expanded && !closing)) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let complete = false;
    function finish() {
      if (complete) return;
      complete = true;
      if (closing) onClosed();
      else setReady(true);
    }
    function onTransitionEnd(event: TransitionEvent) {
      if (event.target === host && event.propertyName === "clip-path") finish();
    }
    const delay = reducedMotion || (closing && !visible) ? 0 : (closing ? collapseDuration : expandDuration) + 60;
    const deadline = setTimeout(finish, delay);
    host.addEventListener("transitionend", onTransitionEnd);
    return () => {
      clearTimeout(deadline);
      host.removeEventListener("transitionend", onTransitionEnd);
    };
  }, [expanded, closing, visible, onClosed]);

  useLayoutEffect(() => {
    if (!ready || closing) return;
    const back = shadow?.querySelector<HTMLButtonElement>("[aria-label='Назад к карте']");
    back?.focus({ preventScroll: true });
  }, [ready, closing, shadow]);

  const style = {
    "--court-origin-x": `${x}px`,
    "--court-origin-y": `${y}px`,
    "--court-tile-width": `${Math.max(32, width)}px`,
    "--court-tile-height": `${Math.max(32, height)}px`,
    "--court-duration": `${closing ? collapseDuration : expandDuration}ms`,
  } as CSSProperties;

  return createPortal(
    <section className="court-scene" ref={hostRef} data-visible={visible} data-expanded={expanded} data-ready={ready && !closing}
      data-closing={closing} data-photo-ready={photoReady || undefined} inert={!ready || closing} aria-hidden={!ready || closing || undefined}
      role="dialog" aria-modal="true" aria-label={`Карточка площадки: ${venue.name}`} style={style}>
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
