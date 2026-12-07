import { useEffect, useState } from "react";
import { venues } from "./venues";
import type { CityId, Venue } from "./venues";

const emptyVenues: Venue[] = [];

export function useCityVenues(city: CityId, enabled = true) {
  const [results, setResults] = useState<Venue[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (city !== "moscow" || !enabled) return;
    const request = new AbortController();
    setFailed(false);
    fetch("/api/venues?city=moscow", { signal: request.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Venue request failed");
        const data = await response.json() as Venue[];
        if (!request.signal.aborted) setResults(data);
      })
      .catch(() => {
        if (!request.signal.aborted) setFailed(true);
      });
    return () => request.abort();
  }, [city, enabled]);

  if (city === "yaroslavl") return { venues, loading: false, failed: false };
  return { venues: results ?? emptyVenues, loading: results === null && !failed, failed };
}
