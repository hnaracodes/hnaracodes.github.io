import { describe, expect, test } from 'vitest';
import { experience, projects, research, site, skills } from '../src/data/site';

const all = JSON.stringify({ site, projects, experience, skills, research });

function hrefs(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(hrefs);
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([k, v]) =>
      k === 'href' && typeof v === 'string' ? [v] : hrefs(v));
  }
  return [];
}

describe('content', () => {
  test('contains nothing the accuracy rules forbid', () => {
    expect(all).not.toMatch(/Salience|care finder|blood.flow|online SLAM|first author|of 10\b|336.?1777/i);
  });

  test('every link is https or mailto', () => {
    const links = hrefs({ site, projects, experience, research });
    expect(links.length).toBeGreaterThanOrEqual(9);
    for (const href of links) expect(href).toMatch(/^(https:\/\/|mailto:)/);
  });

  test('uses the LinkedIn address Hruday confirmed', () => {
    expect(site.linkedin.href).toBe('https://www.linkedin.com/in/sai-hruday-nara');
  });

  test('launches with SynCode first, then GuideGlass', () => {
    expect(projects.map((p) => p.name)).toEqual(['SynCode', 'GuideGlass']);
  });

  test('warns that the SynCode live app needs an API key', () => {
    const live = projects[0].links.find((l) => l.href.includes('cloudfront.net'));
    expect(live?.note).toMatch(/API key/);
  });

  test('does not claim more than the linked repos and papers show', () => {
    expect(all).not.toMatch(/nothing but a camera|camera-only|before the hazard does|paper is built on/i);
    expect(research.find((r) => r.id === 'fluorine')!.text).toMatch(/best one .*3\.31 ppm/);
  });

  test('tells recruiters when Hruday graduates', () => {
    expect(site.intro).toMatch(/class of 2029/);
  });

  test('includes the Xu Lab cryo-ET protein localization project', () => {
    expect(research.find((r) => r.id === 'xu')!.text).toMatch(/cryo-ET.*protein/);
  });

  test('credits the chaos paper as second author', () => {
    expect(research[0].role).toMatch(/second author/i);
  });
});
