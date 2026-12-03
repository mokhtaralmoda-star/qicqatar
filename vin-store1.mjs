import fs from 'node:fs';

const V = 'client/src/lib/car-vehicle-controls.ts';
let v = fs.readFileSync(V, 'utf8');
const a1 = '    const shown = plate ?? vin ?? "-";';
if (v.indexOf(a1) === -1) { console.error('NO_SHOWN'); process.exit(1); }
if (!v.includes('qic-car-vin')) {
  v = v.replace(a1, a1 + '\n    try {\n      if (vin) window.sessionStorage.setItem("qic-car-vin", vin);\n    } catch {\n      /* ignore */\n    }');
  fs.writeFileSync(V, v, { encoding: 'utf8' });
  console.log('STORE_WRITE_ADDED');
}

const I = 'client/src/lib/car-insured-observed-controls.ts';
let i2 = fs.readFileSync(I, 'utf8');
const oldVin = 'vin: field(main, "vin")?.value || getCarQuoteState().vin || null,';
const newVin = 'vin:\n        field(main, "vin")?.value ||\n        getCarQuoteState().vin ||\n        (() => {\n          try {\n            return window.sessionStorage.getItem("qic-car-vin");\n          } catch {\n            return null;\n          }\n        })() ||\n        null,';
if (i2.indexOf(oldVin) === -1) { console.error('NO_VIN_LINE'); process.exit(1); }
i2 = i2.replace(oldVin, newVin);
fs.writeFileSync(I, i2, { encoding: 'utf8' });
console.log('INSURED_READ_ADDED');

const Q = 'client/src/lib/car-quote-controls.ts';
let q = fs.readFileSync(Q, 'utf8');
const oldCh = '    chassis: state.vin ?? "",';
const newCh = '    chassis:\n      state.vin ??\n      (() => {\n        try {\n          return window.sessionStorage.getItem("qic-car-vin");\n        } catch {\n          return "";\n        }\n      })() ??\n      "",';
if (q.indexOf(oldCh) === -1) { console.error('NO_CHASSIS'); process.exit(1); }
q = q.replace(oldCh, newCh);
fs.writeFileSync(Q, q, { encoding: 'utf8' });
console.log('SUMMARY_READ_ADDED');

console.log('VERIFY_STORE =', fs.readFileSync(V, 'utf8').includes('setItem("qic-car-vin"'));
console.log('VERIFY_INS   =', fs.readFileSync(I, 'utf8').includes('getItem("qic-car-vin"'));
console.log('VERIFY_SUM   =', fs.readFileSync(Q, 'utf8').includes('getItem("qic-car-vin"'));
console.log('ok');