import { statSync } from 'node:fs';
import { join } from 'node:path';

/** First candidate in `publicDir` that exists and isn't empty, as a root-relative URL. */
export function findAsset(publicDir: string, candidates: string[]): string | null {
  const found = candidates.find((path) => {
    const stat = statSync(join(publicDir, path), { throwIfNoEntry: false });
    return stat?.isFile() && stat.size > 0;
  });
  return found ? `/${found}` : null;
}
