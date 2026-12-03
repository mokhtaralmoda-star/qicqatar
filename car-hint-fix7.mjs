import fs from 'node:fs';
const LIB = 'client/src/lib/car-hint-popup.ts';
let lib = fs.readFileSync(LIB, 'utf8');

lib = lib.replace(/^const HINT_WORDS = .*;\r?\n/m, '');
console.log('WORDS_REMOVED =', lib.indexOf('HINT_WORDS') === -1);

const start = lib.indexOf('function isHint(el: Element): boolean {');
if (start === -1) { console.error('NO_ISHINT'); process.exit(1); }
const end = lib.indexOf('\n}\n', start);
if (end === -1) { console.error('NO_ISHINT_END'); process.exit(1); }

const NEW = [
'function isHint(el: Element): boolean {',
'  if (el.closest(".qic-hint-overlay")) return false;',
'  const cls = typeof el.className === "string" ? el.className : "";',
'  if (cls.indexOf("question-button") !== -1) return true;',
'  const text = (el.textContent || "").trim();',
'  if (text === "?" || text === "\u061f") return true;',
'  const alt = (el.getAttribute("alt") || "").trim();',
'  if (alt === "?" || alt === "\u061f") return true;',
'  const aria = (el.getAttribute("aria-label") || "").toLowerCase();',
'  if (/hint|help|question/.test(aria)) return true;',
'  if (el.tagName === "IMG") {',
'    const src = (el.getAttribute("src") || "").toLowerCase();',
'    if (/hint|question|qm/.test(src)) return true;',
'  }',
'  return false;',
'}',
'',
].join('\n');

lib = lib.slice(0, start) + NEW + lib.slice(end + 3);
fs.writeFileSync(LIB, lib, { encoding: 'utf8' });

const v = fs.readFileSync(LIB, 'utf8');
console.log('VERIFY_NO_WORDS =', v.indexOf('HINT_WORDS') === -1);
console.log('VERIFY_STRICT   =', v.indexOf('question-button') !== -1);
console.log('ok');