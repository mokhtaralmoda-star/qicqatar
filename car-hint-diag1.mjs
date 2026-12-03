import fs from 'node:fs';

const LIB  = 'client/src/lib/car-hint-popup.ts';
const PAGE = 'client/src/pages/OriginalFlowPage.tsx';
const read  = (p) => fs.readFileSync(p, 'utf8');
const write = (p, s) => fs.writeFileSync(p, s, { encoding: 'utf8' });

console.log('--- 1) DIAGNOSE IMPORT ---');
let page = read(PAGE);
const impRe = /import\s*\{([^}]*)\}\s*from\s*['"][^'"]*car-hint-popup['"]/;
const m = page.match(impRe);
const named = m ? m[1].split(',').map(s => s.trim()).filter(Boolean) : [];
const need = ['installCarHintPopup', 'openCarHintPopup'];
const missing = need.filter(n => !named.includes(n));

console.log('PAGE_IMPORT_FOUND      =', !!m);
console.log('PAGE_IMPORT_NAMES      =', JSON.stringify(named));
console.log('PAGE_MISSING           =', JSON.stringify(missing));
console.log('PAGE_HAS_INSTALL_CALL  =', /installCarHintPopup\s*\(/.test(page));

if (!m) {
  const lastImport = [...page.matchAll(/^import[^\n]*\n/gm)].pop();
  if (!lastImport) { console.error('NO_IMPORT_ANCHOR'); process.exit(1); }
  const at = lastImport.index + lastImport[0].length;
  page = page.slice(0, at) +
    `import { installCarHintPopup, openCarHintPopup } from '../lib/car-hint-popup';\n` +
    page.slice(at);
  console.log('FIX: import inserted');
} else if (missing.length) {
  page = page.replace(impRe, (_all, names) => {
    const merged = [...new Set([...names.split(',').map(s => s.trim()).filter(Boolean), ...missing])];
    return `import { ${merged.join(', ')} } from '../lib/car-hint-popup'`;
  });
  console.log('FIX: import names merged');
}

if (!/installCarHintPopup\s*\(/.test(page)) {
  const anchor = 'installObservedCarInsuredCompanyControls(';
  const i = page.indexOf(anchor);
  if (i === -1) { console.error('NO_CALL_ANCHOR'); process.exit(1); }
  const eol = page.indexOf('\n', i);
  page = page.slice(0, eol + 1) + '      installCarHintPopup();\n' + page.slice(eol + 1);
  console.log('FIX: install call inserted');
}
write(PAGE, page);

console.log('--- 2) BEACON IN MODULE ---');
let lib = read(LIB);
if (!lib.includes('__carHint')) {
  const fn = /export function installCarHintPopup\s*\([^)]*\)\s*\{/;
  const fm = lib.match(fn);
  if (!fm) { console.error('NO_INSTALL_FN'); process.exit(1); }
  const at = fm.index + fm[0].length;
  lib = lib.slice(0, at) +
    `\n  (window as any).__carHint = { installs: 0, clicks: 0, last: null };\n` +
    lib.slice(at);

  const lm = /addEventListener\(\s*['"](\w+)['"]/;
  const lmMatch = lib.match(lm);
  if (lmMatch) {
    lib = lib.replace(lm, (all) =>
      all + `\n    (window as any).__carHint.clicks++;\n    (window as any).__carHint.last = (e.target as any)?.outerHTML?.slice(0, 160) ?? null;`);
    console.log('FIX: click beacon added on', lmMatch[1]);
  } else {
    console.log('WARN: no addEventListener found in lib');
  }
  write(LIB, lib);
} else {
  console.log('BEACON already present');
}

console.log('--- 3) VERIFY ---');
const p2 = read(PAGE);
console.log('VERIFY_IMPORT =', /car-hint-popup/.test(p2));
console.log('VERIFY_CALL   =', /installCarHintPopup\s*\(/.test(p2));
console.log('VERIFY_BEACON =', read(LIB).includes('__carHint'));
console.log('ok');