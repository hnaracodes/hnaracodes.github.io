// Stops a launch without the resume. Missing media only gets a note, because the
// project cards show an illustration until the recording and photo are added.
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const publicDir = process.argv[2] ?? 'public';
const media = JSON.parse(readFileSync(new URL('../src/data/media.json', import.meta.url), 'utf8'));

const exists = (path) => {
  const stat = statSync(join(publicDir, path), { throwIfNoEntry: false });
  return Boolean(stat?.isFile() && stat.size > 0);
};
const missing = (keys) => keys.filter((key) => !media[key].some(exists));

if (missing(['resume']).length) {
  console.error(`Not ready to launch. Add ${media.resume[0]} to public/.`);
  process.exit(1);
}
const later = missing(['syncodeVideo', 'guideglassPhoto']);
if (later.length) {
  console.log('Ready to launch. These still show an illustration until you add them to public/:');
  for (const key of later) console.log(`  ${media[key].join('  or  ')}`);
} else {
  console.log('Ready to launch, with every file in place.');
}
