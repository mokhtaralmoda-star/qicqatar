import fs from 'node:fs';

const URL = 'https://qic.online/ar/travel/hotels/jordan/amman';

function resolve(arr, i, seen) {
  const v = arr[i];
  if (v === null || typeof v !== 'object') return v;
  if (seen.has(i)) return seen.get(i);
  if (Array.isArray(v)) {
    if (typeof v[0] === 'string' && typeof v[1] === 'number' && v.length === 2) return resolve(arr, v[1], seen);
    const out = [];
    seen.set(i, out);
    for (const r of v) out.push(resolve(arr, r, seen));
    return out;
  }
  const out = {};
  seen.set(i, out);
  for (const k of Object.keys(v)) out[k] = resolve(arr, v[k], seen);
  return out;
}

function walk(node, hits, depth) {
  if (!node || typeof node !== 'object' || depth > 14) return;
  if (Array.isArray(node)) {
    if (node.length > 2 && node[0] && typeof node[0] === 'object' && node[0].name && ('stars' in node[0] || 'price' in node[0] || 'hotelId' in node[0])) {
      hits.push(node);
    }
    for (const item of node) walk(item, hits, depth + 1);
    return;
  }
  for (const k of Object.keys(node)) walk(node[k], hits, depth + 1);
}

const res = await fetch(URL, { headers: { 'user-agent': 'Mozilla/5.0' } });
const html = await res.text();
console.log('STATUS =', res.status, 'BYTES =', html.length);

const m = html.match(/id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
if (!m) { console.error('NO_PAYLOAD'); process.exit(1); }
const arr = JSON.parse(m[1]);
console.log('ARRAY_LEN =', arr.length);

const root = resolve(arr, 0, new Map());
const hits = [];
walk(root, hits, 0);
console.log('HOTEL_ARRAYS =', hits.map(h => h.length).join(','));

if (hits.length) {
  const sample = hits.sort((a, b) => b.length - a.length)[0][0];
  console.log('SAMPLE_KEYS =', Object.keys(sample).join(' | '));
  console.log('SAMPLE_NAME =', sample.name);
}