// Fails if a file the live site needs hasn't been added to public/ yet.
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const publicDir = process.argv[2] ?? 'public';
const media = JSON.parse(readFileSync(new URL('../src/data/media.json', import.meta.url), 'utf8'));
const required = ['resume', 'syncodeVideo', 'guideglassPhoto'];

const exists = (path) => {
  const stat = statSync(join(publicDir, path), { throwIfNoEntry: false });
  return Boolean(stat?.isFile() && stat.size > 0);
};

const missing = required.filter((key) => !media[key].some(exists));
if (missing.length) {
  console.error('Not ready to launch. Add these to public/:');
  for (const key of missing) console.error(`  ${media[key].join('  or  ')}`);
  process.exit(1);
}
console.log('All launch files are in place.');
