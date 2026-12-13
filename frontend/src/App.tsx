import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CityPicker } from "./CityPicker";
import { CourtMap } from "./CourtMap";
import type { CourtMapHandle } from "./CourtMap";
import { CourtScene } from "./CourtScene";
import type { CourtPreview } from "./CourtScene";
import { sports } from "./courts";
import { cities, cityPage, districts, readCity, venuePage, venues } from "./venues";
import type { CityId, District, Sport, Venue } from "./venues";
import { Icon } from "./icons";

const sportOptions = Object.keys(sports) as Sport[];

function CourtCard({ court, saved, onToggle }: { court: Venue; saved: boolean; onToggle: () => void }) {
  const sport = sports[court.sport];
  return (
    <li className="court-item">
      <a className="court-card" href={venuePage(court)}>
        <img src={sport.image} alt="" decoding="async" loading="lazy" />
        <div className="court-card__details">
          <span className="court-card__sport">{sport.label}</span>
          <strong>{court.name}</strong>
          <span className="court-card__address"><Icon name="arrow" />{court.address}</span>
        </div>
      </a>
      <button className="court-favorite" type="button" aria-pressed={saved}
        aria-label={`Избранное: ${court.name}`} onClick={onToggle}><Icon name="heart" /></button>
    </li>
  );
}

function App() {
  const mapActions = useRef<CourtMapHandle>(null);
  const listTitle = useRef<HTMLHeadingElement>(null);
  const [scene, setScene] = useState<{ preview: CourtPreview; closing: boolean } | null>(null);
  const handleCourtReady = useCallback((preview: CourtPreview | null) => {
    setScene((current) => preview ? { preview, closing: false } : current && { ...current, closing: true });
  }, []);
  const clearScene = useCallback(() => {
    mapActions.current?.finishClose();
    setScene(null);
  }, []);

  const [cityId, setCityId] = useState(() => readCity(new URLSearchParams(location.search).get("city")));
  const city = cities[cityId];
  const cityVenues = useMemo(() => venues.filter((venue) => venue.city === cityId), [cityId]);
  const districtOptions = [...new Set(cityVenues.map((venue) => venue.district))];
  const [district, setDistrict] = useState<District | "all">("all");
  const [sport, setSport] = useState<Sport | "all">("all");
  const [query, setQuery] = useState("");
  const [mobileMenu, setMobileMenu] = useState<"search" | "sports" | null>(null);
  const [view, setView] = useState<"home" | "map" | "favorites" | "list">("home");
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem("areniq-favorites") ?? "[]");
      return Array.isArray(stored) ? stored.filter((item): item is string => typeof item === "string") : [];
    } catch { return []; }
  });

  useEffect(() => {
    document.title = `Areniq — ${city.name}`;
  }, [city]);

  useEffect(() => {
    if (view === "list") listTitle.current?.focus({ preventScroll: true });
  }, [view]);

  function toggleFavorite(court: Venue) {
    const key = court.id;
    const next = favorites.includes(key) ? favorites.filter((item) => item !== key) : [...favorites, key];
    setFavorites(next);
    try { localStorage.setItem("areniq-favorites", JSON.stringify(next)); } catch { /* Storage may be disabled. */ }
  }

  const favoriteFilter = view === "favorites" ? favorites : null;
  const isListView = view === "list" || view === "favorites";
  const hiddenQuery = mobileMenu === "search" ? "" : query.trim();
  const courts = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("ru");
    return cityVenues.filter((court) =>
      (!favoriteFilter || favoriteFilter.includes(court.id)) &&
      (district === "all" || court.district === district) &&
      (sport === "all" || court.sport === sport) &&
      `${court.name} ${court.address} ${districts[court.district]} ${city.name} ${sports[court.sport].label}`.toLocaleLowerCase("ru").includes(term),
    );
  }, [city.name, cityVenues, district, sport, query, favoriteFilter]);

  const search = (mobile = false) => (
    <div className="search">
      <Icon name="search" />
      <input type="search" placeholder="Название, адрес или район" aria-label="Поиск площадок"
        autoFocus={mobile} value={query} onChange={(event) => setQuery(event.target.value)} />
      {query && <button type="button" aria-label="Очистить поиск" onClick={(event) => {
        event.currentTarget.parentElement?.querySelector("input")?.focus({ preventScroll: true });
        setQuery("");
      }}><Icon name="close" /></button>}
    </div>
  );

  const filters = (mobile = false) => (
    <div className="sport-filters" role="group" aria-label="Вид спорта">
      {(["all", ...sportOptions] as const).map((option) => (
        <button type="button" key={option} aria-pressed={sport === option}
          onClick={() => { setSport(option); if (mobile) setMobileMenu(null); }}>
          {option === "all" ? <Icon name="map" /> : <span className="sport-emoji" aria-hidden="true">{sports[option].symbol}</span>}
          {option === "all" ? "Все площадки" : sports[option].label}
        </button>
      ))}
    </div>
  );

  function show(next: typeof view) {
    setMobileMenu(null);
    setView(next);
    window.scrollTo(0, 0);
  }

  function resetFilters() {
    setDistrict("all");
    setSport("all");
    setQuery("");
  }

  function changeCity(next: CityId) {
    if (next === cityId) return;
    setCityId(next);
    resetFilters();
    setMobileMenu(null);
    history.replaceState(history.state, "", cityPage(next));
    window.scrollTo(0, 0);
  }

  return (
    <>
      <header className="site-header">
        <div className="site-header__inner">
          <a className="brand" href={cityPage(cityId)} aria-label="Areniq — главная"><span><Icon name="logo" /></span>Areniq</a>
          <div className="location-tools">
            <CityPicker value={cityId} onChange={changeCity} />
            <div className="district-switcher" key={cityId} role="group" aria-label={`Районы · ${city.name}`}>
              <button type="button" className="city" aria-pressed={district === "all"} onClick={() => setDistrict("all")}>Все районы</button>
              {districtOptions.map((option) => (
                <button type="button" key={option} className="city"
                  aria-pressed={district === option} onClick={() => setDistrict(option)}>{districts[option]}</button>
              ))}
            </div>
          </div>
        </div>
      </header>
      <main className="page-shell" data-view={view}>
        <div className="intro">
          <div>
            <h1>{city.heading}</h1>
            <p>Выберите площадку на карте или в списке.</p>
          </div>
          {search()}
        </div>
        <div className="desktop-filters">{filters()}</div>
        {isListView && <div className="list-tools">{search()}{filters()}</div>}

        <div className="explore">
          <CourtMap ref={mapActions} cityName={city.name} cityVenues={cityVenues} courts={courts} onCourtReady={handleCourtReady}>
            <div className="mobile-map-tools">
              <div className="mobile-map-tools__bar">
                <button className="map-filter" type="button" aria-expanded={mobileMenu === "sports"}
                  onClick={() => setMobileMenu(mobileMenu === "sports" ? null : "sports")}>
                  <Icon name="filter" />{sport === "all" ? "Площадки" : sports[sport].label}<Icon name="chevron" />
                </button>
                <button className="map-search" type="button" data-filtered={Boolean(hiddenQuery) || undefined}
                  aria-label={mobileMenu === "search" ? "Закрыть поиск" : hiddenQuery ? `Изменить поиск: ${hiddenQuery}` : "Открыть поиск"}
                  aria-expanded={mobileMenu === "search"} onClick={() => setMobileMenu(mobileMenu === "search" ? null : "search")}>
                  <Icon name={mobileMenu === "search" ? "close" : "search"} />
                  {hiddenQuery && <span>{hiddenQuery}</span>}
                </button>
              </div>
              {mobileMenu === "sports" && filters(true)}
              {mobileMenu === "search" && search(true)}
            </div>
            {view === "map" && courts.length === 0 && (
              <div className="map-empty empty">
                <p role="status">Площадки не найдены</p>
                <button type="button" onClick={resetFilters}>Сбросить фильтры</button>
              </div>
            )}
          </CourtMap>
          <section className="court-list" aria-labelledby="court-list-title">
            <div className="court-list__header">
              <div>
                <h2 id="court-list-title" ref={listTitle} tabIndex={-1}>{view === "favorites" ? "Избранное" : view === "list" ? "Площадки" : "Рекомендации"}</h2>
                <p>Демонстрационное бронирование</p>
              </div>
              {view === "home" && <button className="court-list__all" type="button" aria-label="Открыть список площадок"
                onClick={() => show("list")}>Список <Icon name="arrow" /></button>}
              <span className="court-list__count" aria-live="polite" aria-label={`Найдено площадок: ${courts.length}`}>{courts.length}</span>
            </div>
            {courts.length ? (
              <ul>{courts.map((court) => <CourtCard key={court.id} court={court}
                saved={favorites.includes(court.id)} onToggle={() => toggleFavorite(court)} />)}</ul>
            ) : (
              <div className="empty">
                {view === "favorites" && !cityVenues.some((court) => favorites.includes(court.id)) ? (
                  <p>В этом городе пока нет избранных площадок</p>
                ) : (
                  <>
                    <p>Площадки не найдены</p>
                    <button type="button" onClick={resetFilters}>Сбросить фильтры</button>
                  </>
                )}
              </div>
            )}
          </section>
        </div>
      </main>
      <nav className="mobile-nav" aria-label="Навигация">
        <button type="button" aria-current={view === "home" || view === "list" ? "page" : undefined} onClick={() => show("home")}><Icon name="home" />Главная</button>
        <button type="button" aria-current={view === "map" ? "page" : undefined} onClick={() => show("map")}><Icon name="map" />Карта</button>
        <button type="button" aria-current={view === "favorites" ? "page" : undefined} onClick={() => show("favorites")}><Icon name="heart" />Избранное</button>
      </nav>
      {scene && <CourtScene key={scene.preview.venue.id} preview={scene.preview} closing={scene.closing}
        onBack={() => mapActions.current?.close()} onClosed={clearScene} />}
    </>
  );
}

export default App;
