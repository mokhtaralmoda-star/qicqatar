import fs from 'node:fs';
const D = 'client/public/qic-product-assets/hotels-doha/details';
const files = fs.readdirSync(D).filter(f => f.endsWith('.json'));
console.log('FILES', files.length);
const f = files[0];
console.log('SAMPLE', f);
const j = JSON.parse(fs.readFileSync(D + '/' + f, 'utf8'));
console.log('KEYS', JSON.stringify(Object.keys(j)));
console.log('JSON', JSON.stringify(j).slice(0, 2600));