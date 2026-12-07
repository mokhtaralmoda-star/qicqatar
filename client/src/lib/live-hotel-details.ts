import { parseStay } from "./product-controls/hotels-details-model";
import { defaultStay } from "./product-controls/hotels-search";

const DETAILS_RE = /^\/qic-product-assets\/hotels-doha\/details\/(?:rooms\/)?([A-Za-z0-9_-]{6,40}?)(?:_\d+_\d+)?\.json$/;
const SNAPSHOT_VERSION = "v=3";

const isoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function liveUrl(id: string, rooms: boolean): string {
  const today = new Date();
  const stay = parseStay(new URLSearchParams(window.location.search), defaultStay(today));
  const q = new URLSearchParams({
    id,
    checkin: isoDate(stay.checkin),
    checkout: isoDate(stay.checkout),
    adults: String(stay.adults),
    children: String(stay.children),
  });
  if (rooms) q.set("part", "rooms");
  return `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/hotel-details?${q}`;
}

/** Hotel pages read live details for the current stay; the bundled snapshot (cache-busted) is the fallback. */
export function installLiveHotelDetails(): void {
  const base = import.meta.env.VITE_SUPABASE_URL;
  const original = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(raw, window.location.href);
    const match = url.origin === window.location.origin ? url.pathname.match(DETAILS_RE) : null;
    if (!match) return original(input, init);
    const snapshot = () => original(`${url.pathname}?${SNAPSHOT_VERSION}`, init);
    if (!base) return snapshot();
    const rooms = url.pathname.includes("/rooms/");
    return original(liveUrl(match[1], rooms), { signal: AbortSignal.timeout(20000) })
      .then(async res => {
        if (!res.ok) return snapshot();
        const body = await res.clone().json().catch(() => null);
        const valid = rooms ? Array.isArray(body) : !!body && typeof body === "object" && typeof body.name === "string" && !!body.name;
        return valid ? res : snapshot();
      })
      .catch(snapshot);
  };
}
