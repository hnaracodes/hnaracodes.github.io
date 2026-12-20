import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { beforeEach, describe, expect, test } from 'vitest';
import { findAsset } from '../src/lib/assets';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'portfolio-assets-'));
  mkdirSync(join(dir, 'media'));
});

describe('findAsset', () => {
  test('returns null when no candidate exists', () => {
    expect(findAsset(dir, ['media/a.mp4', 'media/a.webm'])).toBeNull();
  });

  test('returns the first candidate that exists as a root-relative URL', () => {
    writeFileSync(join(dir, 'media/a.webm'), 'x');
    expect(findAsset(dir, ['media/a.mp4', 'media/a.webm'])).toBe('/media/a.webm');
  });

  test('ignores an empty file', () => {
    writeFileSync(join(dir, 'media/a.mp4'), '');
    expect(findAsset(dir, ['media/a.mp4'])).toBeNull();
  });
});

describe('release check', () => {
  const run = () => spawnSync('node', ['scripts/check-release.mjs', dir], { encoding: 'utf8' });

  test('fails without the resume', () => {
    const r = run();
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/resume\.pdf/);
  });

  test('passes with just the resume, and says which media is still missing', () => {
    writeFileSync(join(dir, 'resume.pdf'), 'x');
    const r = run();
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/media\/syncode\.mp4/);
    expect(r.stdout).toMatch(/media\/guideglass\.jpg/);
  });

  test('passes when the resume and both media files are there', () => {
    for (const f of ['resume.pdf', 'media/syncode.mp4', 'media/guideglass.jpg']) writeFileSync(join(dir, f), 'x');
    expect(run().status).toBe(0);
  });
});
