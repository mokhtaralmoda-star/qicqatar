import fs from 'node:fs';
const lines = fs.readFileSync('client/src/pages/OriginalFlowPage.tsx', 'utf8').split(/\r?\n/);
for (let i = 360; i < 440 && i < lines.length; i += 1) console.log(String(i + 1).padStart(4), '|', lines[i]);