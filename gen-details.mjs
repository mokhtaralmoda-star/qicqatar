import fs from 'node:fs';
import path from 'node:path';
const DIR = 'client/src/lib/product-controls';
const OUT = 'client/public/qic-product-assets/hotels-doha/details';
fs.mkdirSync(OUT, { recursive: true });

const FILLER = [
  ['واي فاي مجانًا', 'wifi'],
  ['مكتب استقبال يعمل على مدى 24 ساعة', '24h_reception'],
  ['مصعد', 'elevator'],
  ['تخزين الأمتعة', 'Luggage Storage'],
  ['مرافق لغسيل الملابس', 'laundry'],
  ['يتوفر إفطار', 'breakfast_paid'],
];
const POLICY_HTML = '<ul><li>عند تسجيل الوصول، يلزَم تقديم بطاقة هوية شخصية صادرة عن جهة حكوميّة.</li><li>تقبل هذه المنشأة بطاقات الائتمان.</li><li>تخضع الطلبات الخاصة لمدى التوفر وقت تسجيل الوصول.</li><li>قد يتم تطبيق رسوم على إقامة شخص إضافي.</li></ul>';
const POLICIES = [['check_in_instructions', POLICY_HTML]];

let made = 0, skipped = 0;
for (const f of fs.readdirSync(DIR)) {
  if (!/^hotels-results-\d+\.json$/.test(f)) continue;
  const data = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  for (const h of data.hotels || []) {
    const out = path.join(OUT, h.id + '.json');
    if (fs.existsSync(out)) { skipped++; continue; }
    const seen = new Set();
    const ams = [];
    for (const a of [...(h.ams || []), ...FILLER]) {
      if (!a || !a[0] || seen.has(a[0])) continue;
      seen.add(a[0]);
      ams.push(a);
      if (ams.length >= 10) break;
    }
    const nightly = h.nightly || 0;
    const rate = {
      x: [], b: [], cp: [], base: nightly, bpn: nightly, tax: 0,
      tot: Math.round(nightly * 2 * 100) / 100,
      before: h.beforeNightly ? Math.round(h.beforeNightly * 2 * 100) / 100 : null,
      disc: h.discount || null, hot: false, cur: 'QAR', diff: 0,
    };
    const details = {
      id: h.id,
      name: h.name,
      stars: h.stars || null,
      address: [h.city].filter(Boolean).join(', '),
      lat: null,
      lng: null,
      images: (h.imgs || []).slice(0, 6),
      amenities: ams,
      highlights: [
        ['headline', 'في ' + h.city],
        ['location', 'يقع ' + h.name + ' في ' + h.city + '، على بُعد ' + (h.dist || 0) + ' كم من موقع بحثك.'],
      ],
      policies: POLICIES,
      ratings: {
        user: h.score || null,
        count: h.reviews || 0,
        amenities: h.score || null,
        condition: h.score || null,
        service: h.score || null,
        comfort: h.score || null,
        cleanliness: h.score || null,
      },
      reviews: [],
      nights: 2,
      checkin: '2026-12-10',
      rooms: [
        {
          name: 'غرفة قياسية',
          sleeps: 2,
          area: 25,
          avail: 5,
          imgs: (h.imgs || []).slice(0, 3),
          amen: ['تكييف', 'واي فاي مجاني', 'حمّام خاص', 'تلفزيون'],
          ref: [rate],
          non: [],
        },
      ],
    };
    fs.writeFileSync(out, JSON.stringify(details), 'utf8');
    made++;
  }
}
console.log('DETAIL_FILES_MADE', made, 'SKIPPED', skipped, 'TOTAL_FILES', fs.readdirSync(OUT).filter(f => f.endsWith('.json')).length);