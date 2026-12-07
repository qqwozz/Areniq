import { useEffect, useImperativeHandle, useRef, useState } from "react";
import type { ReactNode, Ref } from "react";
import { divIcon, featureGroup, imageOverlay, latLngBounds, map, marker, tileLayer } from "leaflet";
import type { FeatureGroup, ImageOverlay, Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import { courtTemplates, sports } from "./courts";
import { widePhotoMedia } from "./CourtPhoto";
import { courtDiagram } from "./court-diagrams";
import type { cities, CityId, Venue } from "./venues";
import { Icon } from "./icons";
import type { CourtPreview } from "./CourtScene";

const frame = {
  paddingTopLeft: [40, 105] as [number, number],
  paddingBottomRight: [76, 80] as [number, number],
  maxZoom: 14.3,
};
const tileUrl = import.meta.env.VITE_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const cameraDuration = 1.2;
const closeBelowZoom = 16.75;
const diagramFade = 420;
const metersPerDegree = 111320;

type Selection = {
  layer: ImageOverlay;
  pin?: HTMLElement;
  revealTimer: ReturnType<typeof setTimeout>;
  cameraTimer: ReturnType<typeof setTimeout>;
  previewTimer: ReturnType<typeof setTimeout>;
  settled: boolean;
};

function createCourtMarker(court: Venue, openCourt: (element?: HTMLElement) => void) {
  const badge = document.createElement("span");
  badge.className = "court-pin__badge";
  badge.setAttribute("aria-hidden", "true");
  const symbol = document.createElement("span");
  symbol.textContent = sports[court.sport].symbol;
  badge.append(symbol);
  const label = `Показать площадку: ${court.name}`;
  const pin = marker(court.coordinates, {
    title: label,
    keyboard: true,
    icon: divIcon({
      className: `court-pin court-pin--${court.sport}`,
      html: badge,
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

export type CourtMapHandle = { close: () => void };

export function CourtMap({ city, cityVenues, courts, children, onCourtReady, ref }: {
  city: (typeof cities)[CityId];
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
  const backRef = useRef<HTMLButtonElement>(null);
  const [tileError, setTileError] = useState(false);
  const [selected, setSelected] = useState<Venue | null>(null);

  function showCity(instance: LeafletMap, bounds = pinsRef.current?.getBounds(), animate = false) {
    instance.invalidateSize({ pan: false });
    const cityBounds = bounds?.isValid() ? bounds : latLngBounds(cityVenues.map(({ coordinates }) => coordinates));
    if (cityBounds.isValid()) instance.fitBounds(cityBounds, { ...frame, animate });
    else instance.setView(city.center, 12, { animate });
  }

  useImperativeHandle(ref, () => ({ close: () => closeRef.current?.() }), []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const instance = map(container, {
      zoomControl: false,
      zoomSnap: 0.25,
      minZoom: 10,
      maxZoom: 18,
    });
    const updatePinSize = () => {
      const zoom = instance.getZoom();
      const scale = Math.max(.5, Math.min(1, .5 + (zoom - 10) / 14));
      container.style.setProperty("--court-pin-scale", scale.toFixed(3));
    };
    instance.on("zoomend", updatePinSize);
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

    const observer = new ResizeObserver(() => instance.invalidateSize({ pan: false }));
    observer.observe(container);

    return () => {
      observer.disconnect();
      instance.off("zoomend", updatePinSize);
      instance.remove();
      mapRef.current = null;
      pinsRef.current = null;
    };
  }, []);

  useEffect(() => {
    const instance = mapRef.current;
    const pins = pinsRef.current;
    if (!instance || !pins) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const retiring = new Map<ImageOverlay, ReturnType<typeof setTimeout>>();
    let active: Selection | undefined;
    let overview: { center: ReturnType<LeafletMap["getCenter"]>; zoom: number } | undefined;

    function retire(selection: Selection, animate = true) {
      clearTimeout(selection.revealTimer);
      clearTimeout(selection.cameraTimer);
      clearTimeout(selection.previewTimer);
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

    function close(restoreView: boolean) {
      if (!active) return;
      const selection = active;
      const view = overview;
      const returnFocus = document.activeElement === backRef.current;
      active = undefined;
      overview = undefined;
      retire(selection);
      setSelected(null);
      onCourtReady(null);
      if (restoreView && view) {
        if (reducedMotion.matches) instance?.setView(view.center, view.zoom, { animate: false });
        else instance?.flyTo(view.center, view.zoom, { duration: cameraDuration });
      }
      if (returnFocus) selection.pin?.focus({ preventScroll: true });
    }

    function closeIfZoomedOut() {
      if (active?.settled && instance && instance.getZoom() < closeBelowZoom) close(false);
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
        if (active && active.pin === pin) return;
        const fromKeyboard = document.activeElement === pin;
        overview ??= { center: instance.getCenter(), zoom: instance.getZoom() };
        if (active) retire(active);
        onCourtReady(null);

        const layer = imageOverlay(diagram.src, bounds, {
          className: "court-diagram",
          opacity: 0,
          alt: `Схема: ${court.name}`,
        }).addTo(instance);
        const zoom = Math.max(17.75, instance.getZoom());
        const duration = reducedMotion.matches ? 0 : cameraDuration;
        let previewShown = false;
        const showPreview = () => {
          if (active !== selection || previewShown || instance.getZoom() < closeBelowZoom) return;
          previewShown = true;
          const mapRect = instance.getContainer().getBoundingClientRect();
          const point = instance.latLngToContainerPoint(court.coordinates);
          onCourtReady({ venue: court, x: mapRect.left + point.x, y: mapRect.top + point.y });
        };
        const selection: Selection = {
          layer,
          pin,
          settled: false,
          revealTimer: setTimeout(() => {
            if (active !== selection) return;
            const { desktopImage, mobileImage } = courtTemplates[court.sport];
            const photo = new Image();
            photo.src = window.matchMedia(widePhotoMedia).matches ? desktopImage : mobileImage;
            layer.setOpacity(1);
            pin?.classList.add("court-pin--hidden");
            if (pin) pin.tabIndex = -1;
            if (fromKeyboard) backRef.current?.focus({ preventScroll: true });
          }, duration * 1000 * .28),
          cameraTimer: setTimeout(() => {
            if (active !== selection) return;
            selection.settled = true;
            if (instance.getZoom() < closeBelowZoom) close(false);
            else showPreview();
          }, duration * 1000 + 100),
          previewTimer: setTimeout(showPreview, duration * 1000),
        };
        active = selection;
        setSelected(court);
        if (duration) instance.flyTo(court.coordinates, zoom, { duration });
        else instance.setView(court.coordinates, zoom, { animate: false });
      }));
    }
    showCity(instance, pins.getBounds());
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
      setSelected(null);
      onCourtReady(null);
    };
  }, [courts, city, cityVenues, onCourtReady]);

  return (
    <section id="map" className="map-panel" aria-label={`Карта спортивных площадок · ${city.name}`}>
      <div className="court-map" ref={containerRef} />
      <div className="map-badge"><Icon name="map" /> {city.name}</div>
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
            if (mapRef.current) showCity(mapRef.current, pinsRef.current?.getBounds(), true);
          }}><Icon name="reset" /></button>
      </div>
    </section>
  );
}
