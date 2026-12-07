const ZOOM = 16;
const TILE = 256;
const MAP_LINK = 'a[href*="google.com/maps"]';

type GeoPoint = { lat: number; lon: number };
declare global {
  interface Window {
    __qicGeo?: GeoPoint;
  }
}

function tileImg(x: number, y: number, left: number, top: number): string {
  const osm = `https://tile.openstreetmap.org/${ZOOM}/${x}/${y}.png`;
  const esri = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${ZOOM}/${y}/${x}`;
  return `<img src="${osm}" alt="" decoding="async" draggable="false" onerror="this.onerror=null;this.src='${esri}'" style="position:absolute;left:${left.toFixed(1)}px;top:${top.toFixed(1)}px;width:${TILE}px;height:${TILE}px;max-width:none;max-height:none;margin:0;padding:0;border:0;user-select:none">`;
}

function tilesHtml(lat: number, lng: number): string {
  const n = 2 ** ZOOM * TILE;
  const px = ((lng + 180) / 360) * n;
  const latR = (lat * Math.PI) / 180;
  const py = ((1 - Math.log(Math.tan(latR) + 1 / Math.cos(latR)) / Math.PI) / 2) * n;
  const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
  const ox = px - tx * TILE, oy = py - ty * TILE;
  const imgs: string[] = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -3; dx <= 3; dx++) imgs.push(tileImg(tx + dx, ty + dy, dx * TILE - ox, dy * TILE - oy));
  return `<div style="position:absolute;left:50%;top:50%;width:0;height:0">${imgs.join("")}</div><span style="position:absolute;right:4px;bottom:2px;font-size:10px;line-height:1.5;color:#333;background:rgba(255,255,255,.8);padding:0 4px;border-radius:2px;pointer-events:none">&copy; OpenStreetMap</span>`;
}

function linkCoords(link: Element | null | undefined): [number, number] | null {
  const m = link?.getAttribute("href")?.match(/query=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (!m) return null;
  const lat = parseFloat(m[1]), lng = parseFloat(m[2]);
  return Math.abs(lat) <= 85 && Math.abs(lng) <= 180 ? [lat, lng] : null;
}

function render() {
  document.querySelectorAll<HTMLElement>(".hotel-map .qic-map").forEach(canvas => {
    const c = linkCoords(canvas.closest(".hotel-location__map")?.querySelector(MAP_LINK));
    if (!c) return;
    const key = c.join(",");
    if (canvas.dataset.tiles === key) return;
    canvas.dataset.tiles = key;
    canvas.style.setProperty("background-image", "none", "important");
    canvas.style.overflow = "hidden";
    canvas.innerHTML = tilesHtml(c[0], c[1]);
  });
}

// Legacy page scripts guess coordinates from unrelated API responses; the hotel's own map link is authoritative.
function preferHotelLinkCoords() {
  let guessed = window.__qicGeo;
  Object.defineProperty(window, "__qicGeo", {
    configurable: true,
    get() {
      const c = linkCoords(document.querySelector(`.hotel-location ${MAP_LINK}`) ?? document.querySelector(MAP_LINK));
      return c ? { lat: c[0], lon: c[1] } : guessed;
    },
    set(value: GeoPoint | undefined) {
      guessed = value;
    },
  });
}

export function installHotelMapTiles() {
  preferHotelLinkCoords();
  render();
  new MutationObserver(render).observe(document.documentElement, { childList: true, subtree: true });
}
