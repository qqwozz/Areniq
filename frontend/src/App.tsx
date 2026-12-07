import { useCallback, useMemo, useRef, useState } from "react";
import { CourtMap } from "./CourtMap";
import type { CourtMapHandle } from "./CourtMap";
import { CourtScene } from "./CourtScene";
import type { CourtPreview } from "./CourtScene";
import { sports } from "./courts";
import { city, districts, venuePage, venues } from "./venues";
import type { District, Sport, Venue } from "./venues";
import { Icon } from "./icons";

const sportOptions = Object.keys(sports) as Sport[];
const districtOptions = Object.keys(districts) as District[];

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
  const [scene, setScene] = useState<{ preview: CourtPreview; closing: boolean } | null>(null);
  const handleCourtReady = useCallback((preview: CourtPreview | null) => {
    setScene((current) => preview ? { preview, closing: false } : current && { ...current, closing: true });
  }, []);
  const clearScene = useCallback(() => setScene(null), []);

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

  function toggleFavorite(court: Venue) {
    const key = court.id;
    const next = favorites.includes(key) ? favorites.filter((item) => item !== key) : [...favorites, key];
    setFavorites(next);
    try { localStorage.setItem("areniq-favorites", JSON.stringify(next)); } catch { /* Storage may be disabled. */ }
  }

  const favoriteFilter = view === "favorites" ? favorites : null;
  const courts = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("ru");
    return venues.filter((court) =>
      (!favoriteFilter || favoriteFilter.includes(court.id)) &&
      (district === "all" || court.district === district) &&
      (sport === "all" || court.sport === sport) &&
      `${court.name} ${court.address} ${districts[court.district]} ${city.name} ${sports[court.sport].label}`.toLocaleLowerCase("ru").includes(term),
    );
  }, [district, sport, query, favoriteFilter]);

  const search = (mobile = false) => (
    <label className="search">
      <Icon name="search" />
      <input type="search" placeholder="Название, адрес или район" aria-label="Поиск площадок"
        autoFocus={mobile} value={query} onChange={(event) => setQuery(event.target.value)} />
      {query && <button type="button" aria-label="Очистить поиск" onClick={() => setQuery("")}><Icon name="close" /></button>}
    </label>
  );

  const filters = (mobile = false) => (
    <div className="sport-filters" role="group" aria-label="Вид спорта">
      {(["all", ...sportOptions] as const).map((option) => (
        <button type="button" key={option} aria-pressed={sport === option}
          onClick={() => { setSport(option); if (mobile) setMobileMenu(null); }}>
          {option === "all" ? <Icon name="map" /> : <span aria-hidden="true">{sports[option].symbol}</span>}
          {option === "all" ? "Все площадки" : sports[option].label}
        </button>
      ))}
    </div>
  );

  function show(next: typeof view) {
    setMobileMenu(null);
    setView(next);
    if (next !== "favorites") window.scrollTo(0, 0);
  }

  return (
    <>
      <header className="site-header">
        <div className="site-header__inner">
          <a className="brand" href="/" aria-label="Areniq — главная"><span><Icon name="logo" /></span>Areniq</a>
          <div className="city-switcher" role="group" aria-label="Районы Ярославля">
            <button type="button" className="city" aria-pressed={district === "all"} onClick={() => setDistrict("all")}>
              <Icon name="location" />{city.name}
            </button>
            {districtOptions.map((option) => (
              <button type="button" key={option} className="city"
                aria-pressed={district === option} onClick={() => setDistrict(option)}>{districts[option]}</button>
            ))}
          </div>
        </div>
      </header>
      <main className="page-shell" data-view={view}>
        <div className="intro">
          <div>
            <h1>Площадки Ярославля</h1>
            <p>Выберите площадку на карте или в списке.</p>
          </div>
          {search()}
        </div>
        <div className="desktop-filters">{filters()}</div>

        <div className="explore">
          <CourtMap ref={mapActions} courts={courts} onCourtReady={handleCourtReady}>
            <div className="mobile-map-tools">
              <div className="mobile-map-tools__bar">
                <button className="map-filter" type="button" aria-expanded={mobileMenu === "sports"}
                  onClick={() => setMobileMenu(mobileMenu === "sports" ? null : "sports")}>
                  <Icon name="filter" />{sport === "all" ? "Площадки" : sports[sport].label}<Icon name="chevron" />
                </button>
                <button className="map-search" type="button" aria-label={mobileMenu === "search" ? "Закрыть поиск" : "Открыть поиск"}
                  aria-expanded={mobileMenu === "search"} onClick={() => setMobileMenu(mobileMenu === "search" ? null : "search")}>
                  <Icon name={mobileMenu === "search" ? "close" : "search"} />
                </button>
              </div>
              {mobileMenu === "sports" && filters(true)}
              {mobileMenu === "search" && search(true)}
            </div>
          </CourtMap>
          <section className="court-list" aria-labelledby="court-list-title">
            <div className="court-list__header">
              <div>
                <h2 id="court-list-title">{view === "favorites" ? "Избранное" : view === "list" ? "Все площадки" : "Рекомендации"}</h2>
                <p>Демонстрационное бронирование</p>
              </div>
              {view === "home" && <button className="court-list__all" type="button" onClick={() => {
                setDistrict("all");
                setSport("all");
                setQuery("");
                show("list");
              }}>Все <Icon name="arrow" /></button>}
              <span className="court-list__count" aria-live="polite" aria-label={`Найдено площадок: ${courts.length}`}>{courts.length}</span>
            </div>
            {courts.length ? (
              <ul>{courts.map((court) => <CourtCard key={court.id} court={court}
                saved={favorites.includes(court.id)} onToggle={() => toggleFavorite(court)} />)}</ul>
            ) : (
              <div className="empty">
                <p>{view === "favorites" ? "Нет избранных площадок по выбранным фильтрам" : "Площадки не найдены"}</p>
                {view !== "favorites" && <button type="button" onClick={() => { setDistrict("all"); setSport("all"); setQuery(""); }}>Сбросить фильтры</button>}
              </div>
            )}
          </section>
        </div>
      </main>
      <nav className="mobile-nav" aria-label="Навигация">
        <button type="button" aria-pressed={view === "home" || view === "list"} onClick={() => show("home")}><Icon name="home" />Главная</button>
        <button type="button" aria-pressed={view === "map"} onClick={() => show("map")}><Icon name="map" />Карта</button>
        <button type="button" aria-pressed={view === "favorites"} onClick={() => show("favorites")}><Icon name="heart" />Избранное</button>
      </nav>
      {scene && <CourtScene key={scene.preview.venue.id} preview={scene.preview} closing={scene.closing}
        onBack={() => mapActions.current?.close()} onClosed={clearScene} />}
    </>
  );
}

export default App;
