import fs from 'node:fs';

const S = 'client/src/lib/product-controls/hotels-search.ts';
let s = fs.readFileSync(S, 'utf8');
const s1 = '    params.set("destination", destination.name);';
if (s.indexOf(s1) === -1) { console.error('NO_SEARCH_ANCHOR'); process.exit(1); }
if (s.indexOf('params.set("destid"') === -1) {
  s = s.replace(s1, s1 + '\n    params.set("destid", destination.id);');
  fs.writeFileSync(S, s, 'utf8');
}
console.log('SEARCH_OK', s.includes('params.set("destid"'));

const R = 'client/src/lib/product-controls/hotels-results.ts';
let r = fs.readFileSync(R, 'utf8');

const oldLoad = [
  'let dataPromise: Promise | null = null;',
  'function loadData(): Promise {',
  '  dataPromise ??= import("./hotels-results-doha.json").then(',
  '    module => (module.default ?? module) as unknown as ResultsData',
  '  );',
  '  return dataPromise;',
  '}',
].join('\n');
if (r.indexOf(oldLoad) === -1) { console.error('NO_LOAD_BLOCK'); process.exit(1); }

const newLoad = [
  'const SNAPSHOTS = import.meta.glob<{ default: ResultsData }>("./hotels-results-*.json");',
  '',
  'const dataPromises = new Map>();',
  'function loadData(destId = ""): Promise {',
  '  const key = `./hotels-results-${destId}.json`;',
  '  const loader = SNAPSHOTS[key] ?? SNAPSHOTS["./hotels-results-doha.json"];',
  '  let promise = dataPromises.get(key);',
  '  if (!promise) {',
  '    promise = loader().then(',
  '      module => (module.default ?? module) as unknown as ResultsData',
  '    );',
  '    dataPromises.set(key, promise);',
  '  }',
  '  return promise;',
  '}',
].join('\n');
r = r.replace(oldLoad, newLoad);

const d1 = '  const destCity = base.get("destination") || "الدوحة";';
if (r.indexOf(d1) === -1) { console.error('NO_DEST_CITY'); process.exit(1); }
if (r.indexOf('const destId = base.get("destid")') === -1) {
  r = r.replace(d1, d1 + '\n  const destId = base.get("destid") || "";');
}

const c1 = '  loadData()';
if (r.indexOf(c1) === -1) { console.error('NO_CALL'); process.exit(1); }
r = r.replace(c1, '  loadData(destId)');

fs.writeFileSync(R, r, 'utf8');
console.log('VERIFY_GLOB', r.includes('import.meta.glob'));
console.log('VERIFY_DESTID', r.includes('const destId = base.get("destid")'));
console.log('VERIFY_CALL', r.includes('loadData(destId)'));