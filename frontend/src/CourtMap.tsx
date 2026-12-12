import { useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { ReactNode, Ref } from "react";
import { divIcon, featureGroup, imageOverlay, latLngBounds, map, marker, tileLayer } from "leaflet";
import type { FeatureGroup, ImageOverlay, LatLngBounds, Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import { courtTemplates, sports } from "./courts";
import { widePhotoMedia } from "./CourtPhoto";
import { courtDiagram } from "./court-diagrams";
import type { Venue } from "./venues";
import { Icon } from "./icons";
import type { CourtPreview } from "./CourtScene";

const frame = {
  paddingTopLeft: [40, 105] as [number, number],
  paddingBottomRight: [76, 80] as [number, number],
  maxZoom: 14.3,
};
const tileUrl = import.meta.env.VITE_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const cameraDuration = .68;
const returnDuration = .52;
const closeBelowZoom = 16.75;
const diagramFade = 180;
const metersPerDegree = 111320;

function fitCourts(instance: LeafletMap, pins: FeatureGroup | null, cityBounds: LatLngBounds, animate = false) {
  const bounds = pins?.getBounds();
  instance.fitBounds(bounds?.isValid() ? bounds : cityBounds, { ...frame, animate });
}

type Selection = {
  layer: ImageOverlay;
  pin?: HTMLElement;
  stopFlight: () => void;
  opened: boolean;
  closing: boolean;
};

function createCourtMarker(court: Venue, openCourt: (element?: HTMLElement) => void) {
  const symbol = document.createElement("span");
  symbol.className = "sport-emoji";
  symbol.textContent = sports[court.sport].symbol;
  symbol.setAttribute("aria-hidden", "true");
  const label = `Показать площадку: ${court.name}`;
  const pin = marker(court.coordinates, {
    title: label,
    keyboard: true,
    icon: divIcon({
      className: `court-pin court-pin--${court.sport}`,
      html: symbol,
      iconSize: [48, 48],
      iconAnchor: [24, 46],
    }),
  });
  const activate = () => openCourt(pin.getElement());
  return pin
    .on("add", () => {
      const element = pin.getElement();
      element?.setAttribute("aria-label", label);
      element?.addEventListener("keydown", (key) => {
        if (key.key !== "Enter" && key.key !== " ") return;
        key.preventDefault();
        key.stopPropagation();
        activate();
      });
    })
    .on("click", activate);
}

export type CourtMapHandle = { close: () => void; finishClose: () => void };

export function CourtMap({ cityName, cityVenues, courts, children, onCourtReady, ref }: {
  cityName: string;
  cityVenues: Venue[];
  courts: Venue[];
  children: ReactNode;
  onCourtReady: (preview: CourtPreview | null) => void;
  ref?: Ref<CourtMapHandle>;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const pinsRef = useRef<FeatureGroup | null>(null);
  const closeRef = useRef<(() => void) | null>(null);
  const finishCloseRef = useRef<(() => void) | null>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const [tileError, setTileError] = useState(false);
  const [selected, setSelected] = useState<Venue | null>(null);
  const cityBounds = useMemo(() => latLngBounds(cityVenues.map(({ coordinates }) => coordinates)), [cityVenues]);

  useImperativeHandle(ref, () => ({
    close: () => closeRef.current?.(),
    finishClose: () => finishCloseRef.current?.(),
  }), []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const instance = map(container, {
      zoomControl: false,
      zoomSnap: 0.25,
      minZoom: 10,
      maxZoom: 18,
    });
    instance.attributionControl.setPrefix(false);
    mapRef.current = instance;
    pinsRef.current = featureGroup().addTo(instance);
    tileLayer(tileUrl, {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 18,
    })
      .on("tileerror", () => setTileError(true))
      .on("tileload", () => setTileError(false))
      .addTo(instance);

    let hadSize = container.clientWidth > 0 && container.clientHeight > 0;
    const observer = new ResizeObserver(() => {
      const hasSize = container.clientWidth > 0 && container.clientHeight > 0;
      if (hasSize) {
        instance.invalidateSize({ pan: false });
        if (!hadSize) fitCourts(instance, pinsRef.current, cityBounds);
      }
      hadSize = hasSize;
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      instance.remove();
      mapRef.current = null;
      pinsRef.current = null;
    };
  }, [cityBounds]);

  useEffect(() => {
    const instance = mapRef.current;
    const pins = pinsRef.current;
    if (!instance || !pins) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const retiring = new Map<ImageOverlay, ReturnType<typeof setTimeout>>();
    let active: Selection | undefined;
    let overview: { center: ReturnType<LeafletMap["getCenter"]>; zoom: number } | undefined;

    function retire(selection: Selection, animate = true) {
      selection.stopFlight();
      selection.pin?.classList.remove("court-pin--hidden");
      if (selection.pin) selection.pin.tabIndex = 0;
      if (!animate || reducedMotion.matches) {
        selection.layer.remove();
        return;
      }
      selection.layer.setOpacity(0);
      retiring.set(selection.layer, setTimeout(() => {
        selection.layer.remove();
        retiring.delete(selection.layer);
      }, diagramFade));
    }

    function finishClose(restoreView: boolean) {
      if (!active) return;
      const selection = active;
      const view = overview;
      const returnFocus = document.activeElement === backRef.current;
      active = undefined;
      overview = undefined;
      finishCloseRef.current = null;
      retire(selection);
      setSelected(null);
      if (!selection.opened) instance?.stop();
      if (restoreView && view) {
        if (reducedMotion.matches) instance?.setView(view.center, view.zoom, { animate: false });
        else instance?.flyTo(view.center, view.zoom, { duration: returnDuration });
      }
      if (returnFocus) selection.pin?.focus({ preventScroll: true });
    }

    function close(restoreView: boolean) {
      if (!active || active.closing) return;
      if (!active.opened) {
        finishClose(restoreView);
        return;
      }
      active.closing = true;
      finishCloseRef.current = () => finishClose(restoreView);
      onCourtReady(null);
    }

    function closeIfZoomedOut() {
      if (active?.opened && instance && instance.getZoom() < closeBelowZoom) close(false);
    }

    function onEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || !active) return;
      event.preventDefault();
      close(true);
    }

    closeRef.current = () => close(true);
    pins.clearLayers();
    for (const court of courts) {
      const diagram = courtDiagram(court.sport);
      if (!diagram) continue;
      const [lat, lng] = court.coordinates;
      const halfHeight = diagram.width / (2 * metersPerDegree);
      const halfWidth = diagram.length / (2 * metersPerDegree * Math.cos(lat * Math.PI / 180));
      const bounds = latLngBounds([lat - halfHeight, lng - halfWidth], [lat + halfHeight, lng + halfWidth]);

      pins.addLayer(createCourtMarker(court, (pin) => {
        if (active && (active.pin === pin || active.closing)) return;
        const fromKeyboard = document.activeElement === pin;
        overview ??= { center: instance.getCenter(), zoom: instance.getZoom() };
        if (active) retire(active);
        instance.stop();

        const { desktopImage, mobileImage } = courtTemplates[court.sport];
        const photo = new Image();
        photo.src = window.matchMedia(widePhotoMedia).matches ? desktopImage : mobileImage;

        const layer = imageOverlay(diagram.src, bounds, {
          className: "court-diagram",
          opacity: 0,
          alt: `Схема: ${court.name}`,
        }).addTo(instance);
        const zoom = Math.max(17.75, instance.getZoom());
        const duration = reducedMotion.matches ? 0 : instance.getZoom() >= zoom ? .34 : cameraDuration;
        const revealDiagram = () => {
          if (active !== selection) return;
          layer.setOpacity(1);
          pin?.classList.add("court-pin--hidden");
          if (pin) pin.tabIndex = -1;
          if (fromKeyboard) backRef.current?.focus({ preventScroll: true });
        };
        const showPreview = () => {
          if (active !== selection || selection.opened) return;
          const point = instance.latLngToContainerPoint(court.coordinates);
          if (instance.getZoom() < zoom || point.distanceTo(instance.getSize().divideBy(2)) > 3) return;

          selection.opened = true;
          selection.stopFlight();
          revealDiagram();
          const mapRect = instance.getContainer().getBoundingClientRect();
          const rect = layer.getElement()?.getBoundingClientRect();
          onCourtReady({
            venue: court,
            x: rect?.width ? rect.left + rect.width / 2 : mapRect.left + point.x,
            y: rect?.height ? rect.top + rect.height / 2 : mapRect.top + point.y,
            width: rect?.width || 48,
            height: rect?.height || 48,
            trigger: pin,
          });
        };
        const revealTimer = setTimeout(revealDiagram, duration * 1000 * .4);
        const flightDeadline = setTimeout(() => {
          if (active !== selection || selection.opened) return;
          showPreview();
          if (!selection.opened) close(false);
        }, duration * 1000 + 220);
        const selection: Selection = {
          layer,
          pin,
          opened: false,
          closing: false,
          stopFlight: () => {
            clearTimeout(revealTimer);
            clearTimeout(flightDeadline);
            instance.off("moveend", showPreview);
          },
        };
        active = selection;
        setSelected(court);
        instance.on("moveend", showPreview);
        if (duration) instance.flyTo(court.coordinates, zoom, { duration });
        else {
          instance.setView(court.coordinates, zoom, { animate: false });
          showPreview();
        }
      }));
    }
    const container = instance.getContainer();
    if (container.clientWidth > 0 && container.clientHeight > 0) fitCourts(instance, pins, cityBounds);
    instance.on("zoomend", closeIfZoomedOut);
    document.addEventListener("keydown", onEscape);

    return () => {
      instance.off("zoomend", closeIfZoomedOut);
      document.removeEventListener("keydown", onEscape);
      if (active) retire(active, false);
      for (const [layer, timer] of retiring) {
        clearTimeout(timer);
        layer.remove();
      }
      closeRef.current = null;
      finishCloseRef.current = null;
      setSelected(null);
      onCourtReady(null);
    };
  }, [cityBounds, courts, onCourtReady]);

  return (
    <section id="map" className="map-panel" style={{ position: "relative" }} aria-label={`Карта спортивных площадок · ${cityName}`}>
      {/* Leaflet needs a positioned container even before the stylesheet loads. */}
      <div className="court-map" ref={containerRef} style={{ position: "absolute", inset: 0 }} />
      <div className="map-badge"><Icon name="map" /> {cityName}</div>
      {children}
      {tileError && <p className="map-feedback" role="status">Карта улиц пока недоступна. Метки и карточки работают.</p>}
      {selected && (
        <div className="map-court-details">
          <button type="button" ref={backRef} onClick={() => closeRef.current?.()}><Icon name="back" />Назад</button>
          <div>
            <strong>{selected.name}</strong>
            <span>{selected.address}</span>
          </div>
        </div>
      )}
      <div className="map-actions" aria-label="Управление картой">
        <div className="map-zoom">
          <button type="button" aria-label="Приблизить" onClick={() => mapRef.current?.zoomIn()}><Icon name="plus" /></button>
          <button type="button" aria-label="Отдалить" onClick={() => mapRef.current?.zoomOut()}><Icon name="minus" /></button>
        </div>
        <button type="button" aria-label="Показать все видимые площадки на карте"
          onClick={() => {
            if (selected) {
              closeRef.current?.();
              return;
            }
            const instance = mapRef.current;
            if (instance) fitCourts(instance, pinsRef.current, cityBounds, true);
          }}><Icon name="reset" /></button>
      </div>
    </section>
  );
}
