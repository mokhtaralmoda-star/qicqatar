import fs from 'node:fs';
const F = 'client/src/lib/car-insured-observed-controls.ts';
let src = fs.readFileSync(F, 'utf8');

console.log('--- VIN REFERENCES ---');
src.split(/\r?\n/).forEach((l, i) => {
  if (/vin/i.test(l)) console.log(String(i + 1).padStart(4), '|', l.trim().slice(0, 140));
});

const anchor = 'export function installObservedCarInsuredCompanyControls(';
const ai = src.indexOf(anchor);
if (ai === -1) { console.error('NO_INSTALL_FN'); process.exit(1); }
const brace = src.indexOf('{', src.indexOf(')', ai));
if (brace === -1) { console.error('NO_BRACE'); process.exit(1); }

const BLOCK = [
'',
'  if (!document.getElementById("qic-vin-hidden-style")) {',
'    const st = document.createElement("style");',
'    st.id = "qic-vin-hidden-style";',
'    st.textContent = ".qic-vin-hidden{display:none !important}";',
'    document.head.appendChild(st);',
'  }',
'  const hideVinBlock = () => {',
'    const root = document.querySelector(',
'      \'[data-product-id="car-flow-insured-info"] [data-test="vin-input-root"]\'',
'    );',
'    const section = root ? root.closest("section.rythm-wrap") : null;',
'    if (section) section.classList.add("qic-vin-hidden");',
'  };',
'  hideVinBlock();',
'',
].join('\n');

src = src.slice(0, brace + 1) + BLOCK + src.slice(brace + 1);
fs.writeFileSync(F, src, { encoding: 'utf8' });

const v = fs.readFileSync(F, 'utf8');
console.log('VERIFY_HIDE =', v.includes('hideVinBlock'));
console.log('VERIFY_STYLE =', v.includes('qic-vin-hidden'));
console.log('ok');