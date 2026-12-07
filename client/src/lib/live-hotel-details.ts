import { parseStay, type HotelDetails, type Room, type Stay } from "./product-controls/hotels-details-model";
import { defaultStay } from "./product-controls/hotels-search";

const BASE = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const ENDPOINT = `${BASE ?? ""}/functions/v1/hotel-details`;

export type LiveInfo = Omit<HotelDetails, "nights" | "checkin" | "rooms">;

const infoRequests = new Map<string, Promise<LiveInfo | null>>();
const roomRequests = new Map<string, Promise<Room[] | null>>();

export const isoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function getJson(url: string, timeout: number): Promise<unknown> {
  return fetch(url, { signal: AbortSignal.timeout(timeout) })
    .then(r => (r.ok ? r.json() : null))
    .catch(() => null);
}

/** Deduplicated across hover prefetch and the details page; failures are not kept. */
function remember<T>(map: Map<string, Promise<T | null>>, key: string, load: () => Promise<T | null>): Promise<T | null> {
  let promise = map.get(key);
  if (!promise) {
    promise = load();
    map.set(key, promise);
    promise.then(v => v || map.delete(key));
  }
  return promise;
}

export function liveInfo(id: string): Promise<LiveInfo | null> {
  if (!BASE) return Promise.resolve(null);
  return remember(infoRequests, id, () =>
    getJson(`${ENDPOINT}?${new URLSearchParams({ id, part: "info" })}`, 15000).then(v =>
      v && typeof v === "object" && typeof (v as LiveInfo).name === "string" && (v as LiveInfo).name ? (v as LiveInfo) : null
    )
  );
}

export function liveRooms(id: string, stay: Stay): Promise<Room[] | null> {
  if (!BASE) return Promise.resolve(null);
  const q = new URLSearchParams({
    id,
    part: "rooms",
    checkin: isoDate(stay.checkin),
    checkout: isoDate(stay.checkout),
    adults: String(stay.adults),
    children: String(stay.children),
  });
  return remember(roomRequests, q.toString(), () =>
    getJson(`${ENDPOINT}?${q}`, 25000).then(v => (Array.isArray(v) ? (v as Room[]) : null))
  );
}

/** Starts loading a hotel's details as soon as its card is hovered or touched in the results. */
export function installHotelPrefetch(): void {
  const warm = (event: Event) => {
    const card = (event.target as Element | null)?.closest?.<HTMLAnchorElement>("a[data-local-hotel-id]");
    const id = card?.dataset.localHotelId;
    if (!card || !id) return;
    const query = new URL(card.href, window.location.href).searchParams;
    const stay = parseStay(query, defaultStay(new Date()));
    liveInfo(id);
    if (stay.checkin >= new Date(new Date().toDateString())) liveRooms(id, stay);
  };
  document.addEventListener("pointerover", warm, { passive: true });
  document.addEventListener("touchstart", warm, { passive: true });
  document.addEventListener("focusin", warm);
}
