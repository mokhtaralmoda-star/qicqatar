import { parseStay } from "./product-controls/hotels-details-model";
import { defaultStay } from "./product-controls/hotels-search";

const BASE = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const ENDPOINT = `${BASE ?? ""}/functions/v1/hotel-details`;
const DETAILS_RE = /^\/qic-product-assets\/hotels-doha\/details\/(?:rooms\/)?([A-Za-z0-9_-]{6,40}?)(?:_\d+_\d+)?\.json$/;
const SNAPSHOT_VERSION = "v=3";

type Live = { body: string } | null;
const requests = new Map<string, Promise<Live>>();

const isoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function liveQuery(id: string, search: string, rooms: boolean): string {
  const stay = parseStay(new URLSearchParams(search), defaultStay(new Date()));
  const q = new URLSearchParams({
    id,
    checkin: isoDate(stay.checkin),
    checkout: isoDate(stay.checkout),
    adults: String(stay.adults),
    children: String(stay.children),
  });
  if (rooms) q.set("part", "rooms");
  return q.toString();
}

/** One request per hotel and stay, shared by the hover prefetch and the details page; failures are not kept. */
function loadLive(fetcher: typeof fetch, query: string, rooms: boolean): Promise<Live> {
  let promise = requests.get(query);
  if (!promise) {
    promise = fetcher(`${ENDPOINT}?${query}`, { signal: AbortSignal.timeout(20000) })
      .then(r => (r.ok ? r.text() : null))
      .then(text => {
        if (!text) return null;
        const body = JSON.parse(text);
        const valid = rooms ? Array.isArray(body) : !!body && typeof body.name === "string" && !!body.name;
        return valid ? { body: text } : null;
      })
      .catch(() => null);
    requests.set(query, promise);
    promise.then(v => v || requests.delete(query));
  }
  return promise;
}

/** Hotel pages read live details for the current stay; the bundled snapshot (cache-busted) is the fallback. */
export function installLiveHotelDetails(): void {
  const original = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(raw, window.location.href);
    const match = url.origin === window.location.origin ? url.pathname.match(DETAILS_RE) : null;
    if (!match) return original(input, init);
    const snapshot = () => original(`${url.pathname}?${SNAPSHOT_VERSION}`, init);
    if (!BASE) return snapshot();
    const rooms = url.pathname.includes("/rooms/");
    return loadLive(original, liveQuery(match[1], window.location.search, rooms), rooms).then(live =>
      live ? new Response(live.body, { status: 200, headers: { "Content-Type": "application/json" } }) : snapshot()
    );
  };

  const warm = (event: Event) => {
    const card = (event.target as Element | null)?.closest?.<HTMLAnchorElement>("a[data-local-hotel-id]");
    const id = card?.dataset.localHotelId;
    if (!BASE || !card || !id) return;
    loadLive(original, liveQuery(id, new URL(card.href, window.location.href).search, false), false);
  };
  document.addEventListener("pointerover", warm, { passive: true });
  document.addEventListener("touchstart", warm, { passive: true });
  document.addEventListener("focusin", warm);
}
