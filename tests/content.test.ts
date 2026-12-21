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

  test('leads with Llama-Emotion, then SynCode and GuideGlass', () => {
    expect(projects.map((p) => p.name)).toEqual(['Llama-Emotion', 'SynCode', 'GuideGlass']);
  });

  test('lists each piece of work once', () => {
    expect(research.map((r) => r.id)).not.toContain('llama-emotion');
  });

  test('marks the TPU kernel work and the cardiac twin as ongoing, and claims no results for them', () => {
    const ongoing = research.filter((r) => r.ongoing);
    expect(ongoing.map((r) => r.id)).toEqual(['tpu', 'cardiac']);
    expect(ongoing[1].text).toMatch(/no results yet/i);
    expect(ongoing[0].links[0].href).toBe('https://github.com/Art4v/gemma-hackathon-research');
  });

  test('warns that the SynCode live app needs an API key', () => {
    const live = projects.find((p) => p.id === 'syncode')!.links.find((l) => l.href.includes('cloudfront.net'));
    expect(live?.note).toMatch(/API key/);
  });

  test('does not claim more than the linked repos and papers show', () => {
    expect(all).not.toMatch(/nothing but a camera|camera-only|before the hazard does|paper is built on/i);
    expect(research.find((r) => r.id === 'fluorine')!.text).toMatch(/best one .*3\.31 ppm/);
  });

  test('says undergrad without a graduation year', () => {
    expect(site.intro).toMatch(/undergrad/);
    expect(site.intro).not.toMatch(/class of|20\d\d/i);
  });

  test('includes the Xu Lab cryo-ET protein localization project', () => {
    expect(research.find((r) => r.id === 'xu')!.text).toMatch(/cryo-ET.*protein/);
  });

  test('describes the racing work in plain words and names its stack', () => {
    const cmr = experience.find((e) => e.org === 'Carnegie Mellon Racing')!;
    expect(Object.keys(cmr)).not.toContain('points'); // one short paragraph, like the other entries
    expect(cmr.text).toMatch(/LiDAR lag/);
    expect(cmr.text).toMatch(/in half/);
    expect(cmr.text).toMatch(/offline SLAM/);
    expect(cmr.text).not.toMatch(/deskew|JCBB|min-point|—/i);
    expect(cmr.stack).toEqual(expect.arrayContaining(['ROS 2', 'C++', 'GTSAM', 'PCL']));
  });

  test('keeps the Llama-Emotion card short and plain', () => {
    const llama = projects.find((p) => p.id === 'llama-emotion')!;
    const words = [llama.summary, ...llama.details].join(' ');
    expect(llama.details.length).toBeLessThanOrEqual(2);
    expect(words).not.toMatch(/instead of|modeled on|the whole stack|—/i);
    expect(words).toMatch(/5 of 6/);
  });

  test('keeps the ongoing research cards short and plain', () => {
    for (const r of research.filter((item) => item.ongoing)) {
      expect(r.text.length, r.id).toBeLessThan(230);
      expect(r.text, r.id).not.toMatch(/:|—|It's early/);
    }
  });

  test('credits the chaos paper as second author', () => {
    expect(research[0].role).toMatch(/second author/i);
  });
});
