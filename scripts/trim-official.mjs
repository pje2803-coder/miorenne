import { readFileSync, writeFileSync } from 'fs';

const KEEP_IDS = new Set([
  "work-mx2tz8fp-8yj55c",
  "work-mwt0b0o5-935job",
  "work-mwkass1q-zzhf1j",
  "work-mwsw2eua-jjopar",
  "work-mwsvwzha-pusxgn",
  "work-mwkaykgz-p7987f",
  "work-mwsvjt5u-podzd1",
  "work-mwsvr61a-517bvu",
]);

const raw = readFileSync('src/lib/official.ts', 'utf8');

const arrayStart = raw.indexOf('[\n', raw.indexOf('export const OFFICIAL_WORKS'));
const arrayEnd = raw.lastIndexOf('\n]');
const arrayContent = raw.slice(arrayStart + 2, arrayEnd);

// Parse work objects by brace depth
const works = [];
let depth = 0;
let start = -1;
for (let i = 0; i < arrayContent.length; i++) {
  const ch = arrayContent[i];
  if (ch === '{') {
    if (depth === 0) start = i;
    depth++;
  } else if (ch === '}') {
    depth--;
    if (depth === 0 && start !== -1) {
      works.push(arrayContent.slice(start, i + 1));
      start = -1;
    }
  }
}

console.log(`Total works found: ${works.length}`);

const kept = works.filter(w => {
  const m = w.match(/id:\s*"([^"]+)"/);
  return m && KEEP_IDS.has(m[1]);
});

console.log(`Kept: ${kept.length}`);
kept.forEach(w => { const m = w.match(/id:\s*"([^"]+)"/); console.log(' -', m?.[1]); });

const newArray = kept.map(w => '  ' + w.replace(/\n/g, '\n  ')).join(',\n');
const newFile = `import type { Work } from "./store";\n\n/** Built-in works - public only */\n\nexport const OFFICIAL_WORKS: Work[] = [\n${newArray},\n];\n`;

const buf = Buffer.from(newFile, 'utf8');
writeFileSync('src/lib/official.ts', buf);
console.log('Done. New file size:', buf.length, 'bytes');
