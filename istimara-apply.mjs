import fs from 'node:fs';
const V = 'client/src/lib/car-vehicle-controls.ts';
const S = 'client/src/lib/car-quote-state.ts';
const v = fs.readFileSync(V, 'utf8').split(/\r?\n/);
const s = fs.readFileSync(S, 'utf8').split(/\r?\n/);
console.log('--- APPLY ISTIMARA 2091-2160 ---');
for (let i = 2090; i < 2160 && i < v.length; i += 1) console.log(String(i + 1).padStart(4), '|', v[i]);
console.log('--- QUOTE STATE 1-60 ---');
for (let i = 0; i < 60 && i < s.length; i += 1) console.log(String(i + 1).padStart(4), '|', s[i]);