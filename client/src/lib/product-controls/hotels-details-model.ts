/**
 * Pure helpers for the local Doha hotel details page. Labels, plurals,
 * rounding and cancellation wording follow the public qic.online city-app
 * (HotelRoomCard, StayPrice, HotelRatingSummary, HotelReviewCard).
 */
export type Rate = {
  x: string[];
  b: string[];
  cp: [number, number, number, string][];
  base: number | null;
  bpn: number | null;
  tax: number;
  tot: number;
  before: number | null;
  disc: number | null;
  hot: boolean;
  cur: string;
  diff: number;
};
export type Room = {
  name: string;
  sleeps: number | null;
  area: number | null;
  avail: number;
  imgs: string[];
  amen: string[];
  ref: Rate[];
  non: Rate[];
};
export type Review = {
  d: number | null;
  r: number | null;
  n: string;
  t: string;
  c: string | null;
  p: string | null;
  s: string | null;
  m: [number | null, string][];
};
export type HotelDetails = {
  id: string;
  name: string;
  stars: number | null;
  address: string;
  lat: number | null;
  lng: number | null;
  images: string[];
  amenities: [string, string | null][];
  highlights: [string, string][];
  policies: [string, string][];
  ratings: {
    user: number | null;
    count: number;
    amenities: number | null;
    condition: number | null;
    service: number | null;
    comfort: number | null;
    cleanliness: number | null;
  };
  reviews: Review[];
  nights: number;
  checkin: string;
  rooms: Room[];
};
export type Stay = {
  checkin: Date;
  checkout: Date;
  nights: number;
  adults: number;
  children: number;
};

const plural = new Intl.PluralRules("ar");
const pick = (n: number, forms: Partial<Record<Intl.LDMLPluralRule, string>>, other: string) =>
  (forms[plural.select(n)] ?? other).replace("{n}", String(n));

export function starsLabel(n: number): string {
  return pick(n, { zero: "فندق {n} نجمة", one: "فندق نجمة واحدة", two: "فندق نجمتين", many: "فندق {n} نجمة" }, "فندق {n} نجوم");
}
export function reviewsCountLabel(n: number): string {
  return pick(n, { one: "تقييم واحد", two: "تقييمين", few: "{n} تقييمات" }, "{n} تقييم");
}
export function imagesCountLabel(n: number): string {
  return pick(n, { few: "عرض {n} صور" }, "عرض {n} صورة");
}
export function roomsCountLabel(n: number): string {
  return pick(n, { one: "غرفة واحدة", two: "غرفتين", few: "{n} غرف" }, "{n} غرفة");
}
export function roomsLeftLabel(n: number): string {
  return pick(n, { few: "{n} غرف متبقية" }, "{n} غرفة متبقية");
}

/** Hotel-level grade (Nt). */
export function grade(score: number): string {
  if (score >= 4.9) return "استثنائي";
  if (score >= 4.5) return "ممتاز";
  if (score >= 4) return "جيد";
  if (score >= 3) return "مقبول";
  if (score >= 2) return "قابل للتحسين";
  return "سيء جداً";
}
/** Header shows the grade only for the top three grades and > 5 reviews. */
export function headerGrade(score: number, count: number): string | null {
  return score >= 4 && count > 5 ? grade(score) : null;
}
const REVIEW_GRADES = ["سيء جداً", "قابل للتحسين", "مقبول", "جيد", "ممتاز"];
export function reviewGrade(rating: number): string {
  return REVIEW_GRADES[Math.min(5, Math.max(1, Math.round(rating))) - 1];
}
export function oneDecimal(value: number): string {
  return value.toFixed(1);
}
export function upToOneDecimal(value: number): string {
  return String(Math.round(value * 10) / 10);
}
/** Five rating circles: full / half / empty from round(x·2)/2. */
export function ratingCircles(value: number): ("full" | "half" | "empty")[] {
  const rounded = Math.round(value * 2) / 2;
  return [1, 2, 3, 4, 5].map(i => (rounded >= i ? "full" : rounded >= i - 0.5 ? "half" : "empty"));
}

const qar = new Map<number, Intl.NumberFormat>();
/** Source currency V(): ar, QAR, latn digits; 2 decimals unless integer. */
export function currency(value: number): string {
  const digits = Number.isInteger(value) ? 0 : 2;
  let format = qar.get(digits);
  if (!format) {
    format = new Intl.NumberFormat("ar", {
      style: "currency",
      currency: "QAR",
      numberingSystem: "latn",
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
    qar.set(digits, format);
  }
  return format.format(value);
}
/** Stay price total: `${round(total)} ر.ق` (no currency formatter). */
export function plainQar(value: number): string {
  return `${Math.round(value).toLocaleString("en-US")} ر.ق`;
}
/** Breakdown values: "QAR 610.42". */
export function breakdownQar(value: number): string {
  return `QAR ${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
/** Cancellation date (jr): "1 ديسمبر, 2:59 م" in local time. */
export function cancellationDate(seconds: number): string {
  const date = new Date(seconds * 1000);
  const h = date.getHours();
  const m = date.getMinutes();
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${date.getDate()} ${MONTHS[date.getMonth()]}, ${hour}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "ص" : "م"}`;
}
/** Review date (Ia): "8 فبراير 2026". */
export function reviewDate(seconds: number): string {
  const date = new Date(seconds * 1000);
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}
/** Rooms subtitle date range: "2 – 4 ديسمبر" / "30 ديسمبر – 2 يناير". */
export function dateRange(start: Date, end: Date): string {
  if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear())
    return `${start.getDate()} – ${end.getDate()} ${MONTHS[end.getMonth()]}`;
  return `${start.getDate()} ${MONTHS[start.getMonth()]} – ${end.getDate()} ${MONTHS[end.getMonth()]}`;
}

/** Cancellation lines (Mr). */
export function cancellationLines(policies: Rate["cp"]): string[] {
  const sorted = [...policies].sort((a, b) => a[0] - b[0]);
  if (sorted.length === 1 && !sorted[0][2]) return ["بدون رسوم"];
  return sorted.map(([start, end, amount], index) => {
    const last = index === sorted.length - 1;
    if (!amount)
      return last
        ? `إلغاء مجاني بعد ${cancellationDate(start)}`
        : `إلغاء مجاني حتى ${cancellationDate(end)}`;
    const value = currency(amount);
    if (sorted.length === 1) return `${value} رسوم`;
    return last
      ? `بعد ${cancellationDate(start)}: رسوم بقيمة ${value}`
      : `حتى ${cancellationDate(end)}: رسوم بقيمة ${value}`;
  });
}
/** Default cancellation toggle (Tr). */
export function refundableDefault(room: Room): boolean {
  if (!room.non.length) return true;
  if (!room.ref.length) return false;
  const min = (rates: Rate[]) => Math.min(...rates.map(r => r.tot));
  return min(room.ref) < min(room.non);
}
/** Rates shown for the toggle state, sorted by price difference (Er). */
export function ratesFor(room: Room, refundable: boolean): Rate[] {
  return [...(refundable ? room.ref : room.non)].sort((a, b) => a.diff - b.diff);
}
export function cheapestRate(rooms: Room[]): Rate | null {
  let best: Rate | null = null;
  rooms.forEach(room =>
    [...room.ref, ...room.non].forEach(rate => {
      if (!best || rate.tot < best.tot) best = rate;
    })
  );
  return best;
}

/**
 * The snapshot is a 2-night stay from `snapshotCheckin`. Another stay scales
 * every amount by nights/2 (per-night amounts unchanged) and shifts the
 * cancellation deadlines by the check-in offset.
 */
export function adaptRooms(rooms: Room[], snapshotNights: number, snapshotCheckin: string, stay: Stay): Room[] {
  const k = stay.nights / snapshotNights;
  const [y, m, d] = snapshotCheckin.split("-").map(Number);
  const shift =
    Math.round(
      (Date.UTC(stay.checkin.getFullYear(), stay.checkin.getMonth(), stay.checkin.getDate()) - Date.UTC(y, m - 1, d)) /
        86400000
    ) * 86400;
  const money = (v: number | null) => (v === null ? null : Math.round(v * k * 100) / 100);
  const rate = (r: Rate): Rate => ({
    ...r,
    cp: r.cp.map(([s, e, a, c]) => [s + shift, e + shift, Math.round(a * k * 100) / 100, c]),
    base: money(r.base),
    tax: money(r.tax) ?? 0,
    tot: money(r.tot) ?? 0,
    before: money(r.before),
    diff: money(r.diff) ?? 0,
  });
  return rooms.map(room => ({ ...room, ref: room.ref.map(rate), non: room.non.map(rate) }));
}

function parseDate(value: string | null): Date | null {
  const m = value?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}
export function parseStay(query: URLSearchParams, fallback: [Date, Date]): Stay {
  let checkin = parseDate(query.get("checkin_date"));
  let checkout = parseDate(query.get("checkout_date"));
  if (!checkin || !checkout || checkout <= checkin) [checkin, checkout] = fallback;
  const nights = Math.max(1, Math.round((checkout.getTime() - checkin.getTime()) / 86400000));
  const a = Number(query.get("qty_adults"));
  const c = Number(query.get("qty_children"));
  return {
    checkin,
    checkout,
    nights,
    adults: Number.isInteger(a) && a >= 1 && a <= 30 ? a : 2,
    children: Number.isInteger(c) && c >= 0 && c <= 8 ? c : 0,
  };
}

/** Page buttons (with "ellipsis") as rendered by PageNavigation. */
export function pageItems(current: number, total: number, compact: boolean): (number | "ellipsis")[] {
  const edge = compact ? 3 : 4;
  if (total <= edge + 2) return Array.from({ length: total }, (_, i) => i + 1);
  if (current < edge) return [...Array.from({ length: edge }, (_, i) => i + 1), "ellipsis", total];
  if (current > total - edge + 1)
    return [1, "ellipsis", ...Array.from({ length: edge }, (_, i) => total - edge + 1 + i)];
  const around = compact ? [current] : [current - 1, current, current + 1];
  return [1, "ellipsis", ...around, "ellipsis", total];
}

const COMPANION: Record<string, string> = {
  self: "مسافر منفرد",
  partner: "زوجان",
  family_with_children: "مع الأطفال",
  family: "الأسرة",
  friends: "الأصدقاء",
  pet: "مع الحيوانات الأليفة",
};
const REASON: Record<string, string> = {
  leisure: "الترفيه",
  business: "الأعمال",
  business_and_leisure: "الأعمال والترفيه",
  friends_and_family: "زيارة العائلة أو الأصدقاء",
};
export function reviewTrip(review: Review): string | null {
  if (review.c) return COMPANION[review.c] ?? null;
  if (review.p) return REASON[review.p] ?? null;
  return null;
}
export function reviewSource(review: Review): string | null {
  if (review.s === "Expedia Group verified review") return "من Expedia";
  if (review.s === "Hotels.com verified review") return "من موقع Hotels.com";
  return null;
}
