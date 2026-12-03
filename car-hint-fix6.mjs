import fs from 'node:fs';
const LIB = 'client/src/lib/car-hint-popup.ts';
let lib = fs.readFileSync(LIB, 'utf8');

const oldWords = 'const HINT_WORDS = /hint|help|question|tooltip|info|istimara|qm/;';
const newWords = 'const HINT_WORDS = /question|hint|tooltip|help|istimara/;';
if (lib.indexOf(oldWords) !== -1) {
  lib = lib.replace(oldWords, newWords);
  console.log('WORDS_TIGHTENED');
}

const startMark = 'function kindOfField(trigger: Element): Kind | null {';
const start = lib.indexOf(startMark);
if (start === -1) { console.error('NO_KINDOF'); process.exit(1); }
const end = lib.indexOf('\n}\n', start);
if (end === -1) { console.error('NO_KINDOF_END'); process.exit(1); }

const NEW = [
'const CLASS_KINDS: Array<[RegExp, Kind]> = [',
'  [/date-hint|registration|regdate/i, "registrationDate"],',
'  [/seat/i, "seats"],',
'  [/cylind/i, "cylinders"],',
'  [/qid|user-?id|national/i, "userId"],',
'  [/vin|chassis/i, "vin"],',
'];',
'',
'function kindOfField(trigger: Element): Kind | null {',
'  let labelNode: Element | null = trigger;',
'  for (let depth = 0; labelNode && depth < 4; depth += 1, labelNode = labelNode.parentElement) {',
'    const cls = typeof labelNode.className === "string" ? labelNode.className : "";',
'    const label = (cls + " " + (labelNode.id || "")).toLowerCase();',
'    for (let i = 0; i < CLASS_KINDS.length; i += 1) {',
'      if (CLASS_KINDS[i][0].test(label)) return CLASS_KINDS[i][1];',
'    }',
'  }',
'  const box = trigger.getBoundingClientRect();',
'  let node: Element | null = trigger;',
'  for (let depth = 0; node && depth < 8; depth += 1, node = node.parentElement) {',
'    const controls = node.querySelectorAll("[data-local-field], [name], input, select, textarea");',
'    let best: Kind | null = null;',
'    let bestDist = Infinity;',
'    for (let i = 0; i < controls.length; i += 1) {',
'      const kind = KIND_BY_FIELD[fieldKey(controls[i])];',
'      if (!kind) continue;',
'      const r = controls[i].getBoundingClientRect();',
'      const dist = Math.abs(r.top + r.height / 2 - (box.top + box.height / 2));',
'      if (dist < bestDist) { bestDist = dist; best = kind; }',
'    }',
'    if (best) return best;',
'  }',
'  return null;',
'}',
'',
].join('\n');

lib = lib.slice(0, start) + NEW + lib.slice(end + 3);
fs.writeFileSync(LIB, lib, { encoding: 'utf8' });

const v = fs.readFileSync(LIB, 'utf8');
console.log('VERIFY_CLASS_KINDS =', v.includes('CLASS_KINDS'));
console.log('VERIFY_GEOMETRIC   =', v.includes('bestDist'));
console.log('VERIFY_WORDS       =', v.includes(newWords));
console.log('ok');