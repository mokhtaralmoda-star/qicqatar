import fs from 'node:fs';
const R = 'client/src/lib/product-controls/hotels-results.ts';
let r = fs.readFileSync(R, 'utf8');
const EOL = r.includes('\r\n') ? '\r\n' : '\n';

const start = r.indexOf('let dataPromise:');
const mark = r.indexOf('return dataPromise;', start);
const close = mark < 0 ? -1 : r.indexOf('}', mark);
if (start < 0 || mark < 0 || close < 0) { console.error('NO_LOAD_BLOCK'); process.exit(1); }
const after = close + 1;

const newLoad = [
  'const SNAPSHOTS = import.meta.glob("./hotels-results-*.json");',
  '',
  'const dataPromises = new Map();',
  'function loadData(destId = "") {',
  '  const key = `./hotels-results-${destId}.json`;',
  '  const loader = SNAPSHOTS[key] ?? SNAPSHOTS["./hotels-results-doha.json"];',
  '  let promise = dataPromises.get(key);',
  '  if (!promise) {',
  '    promise = loader().then(',
  '      module => ((module as any).default ?? module) as ResultsData',
  '    );',
  '    dataPromises.set(key, promise);',
  '  }',
  '  return promise;',
  '}',
].join(EOL);

r = r.slice(0, start) + newLoad + r.slice(after);

const d1 = '  const destCity = base.get("destination") || "الدوحة";';
if (r.indexOf(d1) === -1) { console.error('NO_DEST_CITY'); process.exit(1); }
if (r.indexOf('const destId = base.get("destid")') === -1) {
  r = r.replace(d1, d1 + EOL + '  const destId = base.get("destid") || "";');
}

const c1 = '  loadData()';
if (r.indexOf(c1) === -1) { console.error('NO_CALL'); process.exit(1); }
r = r.replace(c1, '  loadData(destId)');

fs.writeFileSync(R, r, 'utf8');
console.log('VERIFY_GLOB', r.includes('import.meta.glob'));
console.log('VERIFY_DESTID', r.includes('const destId = base.get("destid")'));
console.log('VERIFY_CALL', r.includes('loadData(destId)'));