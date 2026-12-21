// Draws every image on the site from code. Run with `npm run art`.
// Same seed in, same pixels out, so the results can be committed and diffed.
import { mkdirSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const OUT = new URL('../public/art/', import.meta.url);
mkdirSync(OUT, { recursive: true });

const TILE = 16;
const FIELD = 256; // ground textures repeat every 16 tiles

const RAMP = {
  dirt: ['#5a3826', '#6b442e', '#7d5238', '#8f6244'],
  stone: ['#454953', '#535862', '#646a75', '#777e8a'],
  cavern: ['#231d36', '#2d2645', '#393157', '#483e6c'],
  ember: ['#1f1520', '#2b1b29', '#3a2433', '#4b2f3d'],
};
const INK = '#1b1526';

// ---------- helpers ----------

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

class Art {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.png = new PNG({ width: w, height: h });
    this.png.data.fill(0);
  }
  set(x, y, hex, wrap = false) {
    x = Math.round(x);
    y = Math.round(y);
    if (wrap) {
      x = ((x % this.w) + this.w) % this.w;
      y = ((y % this.h) + this.h) % this.h;
    }
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    if (!hex) return void this.png.data.fill(0, i, i + 4);
    const [r, g, b] = rgb(hex);
    this.png.data.set([r, g, b, 255], i);
  }
  has(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return false;
    return this.png.data[(y * this.w + x) * 4 + 3] > 0;
  }
  rect(x, y, w, h, hex) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, hex);
  }
  line(x0, y0, x1, y1, hex) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.set(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, hex);
  }
  blob(cx, cy, rx, ry, hex) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.set(x, y, hex);
  }
  sprite(rows, palette, ox = 0, oy = 0) {
    rows.forEach((row, y) => [...row].forEach((c, x) => c !== '.' && this.set(ox + x, oy + y, palette[c])));
  }
  outline(hex = INK) {
    const edge = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++)
        if (!this.has(x, y) && (this.has(x - 1, y) || this.has(x + 1, y) || this.has(x, y - 1) || this.has(x, y + 1)))
          edge.push([x, y]);
    edge.forEach(([x, y]) => this.set(x, y, hex));
  }
  save(name) {
    writeFileSync(new URL(`${name}.png`, OUT), PNG.sync.write(this.png, { deflateLevel: 9 }));
  }
}

/** Smooth noise that repeats every `cells` lattice points, in 0..1. */
function tileNoise(seed, cells) {
  const r = rng(seed);
  const g = Array.from({ length: cells * cells }, r);
  const at = (x, y) => g[(((y % cells) + cells) % cells) * cells + (((x % cells) + cells) % cells)];
  const ease = (t) => t * t * (3 - 2 * t);
  return (u, v) => {
    const x = u * cells;
    const y = v * cells;
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = ease(x - xi);
    const fy = ease(y - yi);
    const top = at(xi, yi) * (1 - fx) + at(xi + 1, yi) * fx;
    const low = at(xi, yi + 1) * (1 - fx) + at(xi + 1, yi + 1) * fx;
    return top * (1 - fy) + low * fy;
  };
}

// ---------- ground ----------

function groundColor(ramp, seed) {
  const big = tileNoise(seed, 16);
  const mid = tileNoise(seed + 1, 48);
  const fine = tileNoise(seed + 2, 128);
  return (x, y) => {
    const n = big(x / FIELD, y / FIELD) * 0.45 + mid(x / FIELD, y / FIELD) * 0.35 + fine(x / FIELD, y / FIELD) * 0.2;
    return ramp[Math.max(0, Math.min(3, Math.floor((n - 0.28) * 9)))];
  };
}

/** Shade some block edges so the mass reads as separate mineable blocks. */
function blockEdges(art, ramp, seed) {
  const r = rng(seed);
  for (let ty = 0; ty < art.h / TILE; ty++)
    for (let tx = 0; tx < art.w / TILE; tx++) {
      const x = tx * TILE;
      const y = ty * TILE;
      for (let i = 0; i < TILE; i++) {
        if (r() < 0.5) art.set(x + i, y + 15, ramp[0]);
        if (r() < 0.5) art.set(x + 15, y + i, ramp[0]);
        if (r() < 0.16) art.set(x + i, y, ramp[3]);
      }
    }
}

function ore(art, seed, count, colors) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    const cx = Math.floor(r() * FIELD);
    const cy = Math.floor(r() * FIELD);
    for (let k = 0; k < 5 + r() * 5; k++) {
      const x = cx + Math.round((r() - 0.5) * 14);
      const y = cy + Math.round((r() - 0.5) * 12);
      art.set(x, y, colors[1], true);
      art.set(x + 1, y, colors[1], true);
      art.set(x, y + 1, colors[0], true);
      art.set(x + 1, y + 1, colors[0], true);
      art.set(x, y, colors[2], true);
    }
  }
}

function pebbles(art, seed, count, ramp) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    const x = Math.floor(r() * FIELD);
    const y = Math.floor(r() * FIELD);
    const w = 3 + Math.floor(r() * 4);
    for (let j = 0; j < w; j++) {
      art.set(x + j, y, ramp[3], true);
      art.set(x + j, y + 1, ramp[2], true);
      if (j > 0) art.set(x + j, y + 2, ramp[1], true);
    }
  }
}

function ground(name, seed, decorate) {
  const ramp = RAMP[name];
  const color = groundColor(ramp, seed);
  const art = new Art(FIELD, FIELD);
  for (let y = 0; y < FIELD; y++) for (let x = 0; x < FIELD; x++) art.set(x, y, color(x, y));
  blockEdges(art, ramp, seed + 9);
  decorate?.(art);
  art.save(name);

  // Ragged strip that sits on top of the layer and hides the straight seam.
  const edge = new Art(FIELD, 24);
  const rough = tileNoise(seed + 20, 24);
  const rougher = tileNoise(seed + 21, 80);
  for (let x = 0; x < FIELD; x++) {
    const top = Math.floor(2 + rough(x / FIELD, 0.1) * 13 + rougher(x / FIELD, 0.1) * 7);
    for (let y = top; y < 24; y++) edge.set(x, y, y === top ? ramp[0] : color(x, y));
  }
  edge.save(`${name}-edge`);
}

ground('dirt', 11, (a) => {
  pebbles(a, 12, 34, RAMP.stone);
  ore(a, 13, 7, ['#8c4a22', '#c9753a', '#f0a868']);
});
ground('stone', 31, (a) => {
  pebbles(a, 32, 26, RAMP.dirt);
  ore(a, 33, 8, ['#9a7420', '#dcae37', '#fbe48b']);
});
ground('cavern', 51, (a) => {
  ore(a, 53, 7, ['#2b7f93', '#55c7d1', '#c5f6f2']);
  ore(a, 54, 4, ['#8a3d86', '#d470c4', '#f9c6ee']);
});
ground('ember', 71, (a) => ore(a, 73, 8, ['#8f2f1d', '#e0642b', '#ffc15c']));

// The open shaft: the same rock, much darker, with support beams in the page CSS.
for (const [name, ramp] of Object.entries(RAMP)) {
  const color = groundColor(ramp, 90);
  const art = new Art(128, 128);
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const c = rgb(color(x * 2, y * 2)).map((v) => Math.round(v * 0.4));
      art.set(x, y, `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`);
    }
  art.save(`${name}-wall`);
}

{
  const art = new Art(FIELD, 22);
  const r = rng(5);
  const low = tileNoise(6, 40);
  const greens = ['#2f7a35', '#43983f', '#5fb84a', '#8ad660'];
  for (let x = 0; x < FIELD; x++) {
    const blade = 6 - Math.floor(r() * 5);
    const hang = 13 + Math.floor(low(x / FIELD, 0.2) * 8);
    for (let y = blade; y < hang; y++) {
      const depth = (y - blade) / (hang - blade);
      art.set(x, y, depth < 0.18 ? greens[3] : depth < 0.5 ? greens[2] : depth < 0.8 ? greens[1] : greens[0]);
    }
    if (r() < 0.2) art.set(x, hang, greens[0]);
  }
  art.save('grass');
}

// ---------- sky ----------

{
  const hills = (name, seed, h, base, colors) => {
    const art = new Art(FIELD, h);
    for (let x = 0; x < FIELD; x++) {
      const t = (x / FIELD) * Math.PI * 2;
      const top = Math.round(h * base + Math.sin(t + seed) * h * 0.14 + Math.sin(t * 3 + seed * 2) * h * 0.08 + Math.sin(t * 7 + seed) * 2);
      for (let y = top; y < h; y++) art.set(x, y, y - top < 2 ? colors[0] : y - top < 9 ? colors[1] : colors[2]);
    }
    art.save(name);
  };
  hills('hills-far', 1.2, 84, 0.34, ['#a9d3dd', '#93c3d3', '#86b8cb']);
  hills('hills-near', 3.4, 64, 0.42, ['#85c48f', '#68ad7c', '#589d70']);

  const cloud = (name, w, h, seed) => {
    const art = new Art(w, h);
    const r = rng(seed);
    const puffs = Array.from({ length: 7 }, (_, i) => [w * (0.14 + i * 0.12), h * (0.62 - Math.sin(((i + 0.5) / 7) * Math.PI) * 0.22), w * (0.1 + r() * 0.05), h * (0.26 + r() * 0.12)]);
    puffs.forEach(([x, y, rx, ry]) => art.blob(x, y + 2, rx, ry, '#c9e4f1'));
    puffs.forEach(([x, y, rx, ry]) => art.blob(x, y - 1, rx, ry * 0.86, '#f7fcff'));
    for (let x = 0; x < w; x++) for (let y = Math.floor(h * 0.84); y < h; y++) art.set(x, y, null);
    art.save(name);
  };
  cloud('cloud-a', 72, 26, 1);
  cloud('cloud-b', 46, 18, 8);

  const tree = (name, w, h, seed) => {
    const art = new Art(w, h);
    const r = rng(seed);
    const cx = w / 2;
    for (let y = Math.floor(h * 0.45); y < h; y++) {
      const flare = y > h - 4 ? h - y < 3 ? 2 : 1 : 0;
      for (let x = -2 - flare; x <= 2 + flare; x++) art.set(cx + x, y, x < -1 ? '#8a5a36' : x > 0 ? '#553420' : '#6f462a');
    }
    const puffs = Array.from({ length: 9 }, () => [cx + (r() - 0.5) * w * 0.52, h * (0.16 + r() * 0.32), w * (0.17 + r() * 0.08), h * (0.11 + r() * 0.05)]);
    puffs.forEach(([x, y, a, b]) => art.blob(x, y + 2, a, b, '#2f7a35'));
    puffs.forEach(([x, y, a, b]) => art.blob(x, y, a * 0.92, b * 0.9, '#43983f'));
    puffs.forEach(([x, y, a, b]) => art.blob(x - 1, y - 2, a * 0.62, b * 0.55, '#5fb84a'));
    for (let i = 0; i < 40; i++) {
      const x = Math.floor(r() * w);
      const y = Math.floor(r() * h * 0.5);
      if (art.has(x, y)) art.set(x, y, '#8ad660');
    }
    art.outline();
    art.save(name);
  };
  tree('tree-a', 54, 78, 3);
  tree('tree-b', 42, 60, 17);

  const sun = new Art(30, 30);
  sun.blob(14.5, 14.5, 14, 14, '#ffe9a0');
  sun.blob(14.5, 14.5, 11, 11, '#ffd75e');
  sun.blob(12.5, 12.5, 6, 6, '#fff4c9');
  sun.save('sun');

  // Night: a moon with craters, two star fields that twinkle in turn.
  const moon = new Art(30, 30);
  moon.blob(14.5, 14.5, 14, 14, '#c9d3ee');
  moon.blob(14.5, 14.5, 12, 12, '#eef2ff');
  [[10, 10, 3, '#d3dbf2'], [19, 16, 2.4, '#d3dbf2'], [12, 20, 1.8, '#d3dbf2'], [20, 8, 1.4, '#dfe5f8']].forEach(([x, y, rr, col]) => moon.blob(x, y, rr, rr, col));
  moon.save('moon');

  for (const [name, seed] of [['stars-a', 61], ['stars-b', 62]]) {
    const st = new Art(320, 200);
    const r = rng(seed);
    for (let i = 0; i < 46; i++) {
      const x = Math.floor(r() * 320);
      const y = Math.floor(r() * 200);
      const color = r() < 0.7 ? '#ffffff' : r() < 0.5 ? '#cfe0ff' : '#ffe9a0';
      st.set(x, y, color);
      if (r() < 0.18) [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => st.set(x + dx, y + dy, '#8fa6d8'));
    }
    st.save(name);
  }

  // A bird by day and a bat by night, two wing frames side by side.
  const flyer = (name, body, wing, tip) => {
    const f = new Art(20, 8);
    [0, 1].forEach((n) => {
      const x = n * 10;
      f.rect(x + 4, 4, 3, 2, body);
      f.set(x + 7, 4, body);
      if (n === 0) { f.line(x + 1, 1, x + 4, 4, wing); f.line(x + 9, 1, x + 6, 4, wing); f.set(x + 1, 1, tip); f.set(x + 9, 1, tip); }
      else { f.line(x + 1, 6, x + 4, 5, wing); f.line(x + 9, 6, x + 6, 5, wing); f.set(x + 1, 6, tip); f.set(x + 9, 6, tip); }
    });
    f.save(name);
  };
  flyer('bird', '#2b3145', '#2b3145', '#454953');
  flyer('bat', '#2a1f3d', '#3f2d5c', '#5a4380');

  const c = new Art(64, 50);
  c.rect(8, 22, 48, 28, '#9a6a3f');
  for (let y = 22; y < 50; y += 5) c.rect(8, y, 48, 1, '#7a4f2d');
  for (let i = 0; i < 20; i++) c.rect(12 + i - 10, 21 - i, 60 - i * 2 + 0, 1, i % 4 === 0 ? '#8f3524' : '#b54a31');
  c.rect(46, 2, 7, 14, '#777e8a');
  c.rect(46, 2, 7, 2, '#535862');
  c.rect(16, 32, 10, 18, '#5a3826');
  c.rect(17, 33, 8, 17, '#6b442e');
  c.set(23, 41, '#ffd75e');
  c.rect(36, 30, 13, 11, '#5a3826');
  c.rect(37, 31, 11, 9, '#ffe08a');
  c.rect(42, 31, 1, 9, '#5a3826');
  c.rect(37, 35, 11, 1, '#5a3826');
  c.outline();
  c.save('cabin');
}

// ---------- characters and props ----------

const P = {
  K: INK, Y: '#f2b632', y: '#c98a1f', L: '#fff6c2', S: '#c98a5e', s: '#a66a44', H: '#2b1c18',
  B: '#3b6fc0', b: '#2a5193', R: '#d2503a', r: '#a13a2a', G: '#6b442e', C: '#b9c4d2', c: '#8390a3',
  W: '#a06a3c', w: '#744a28',
};

const MINER = [
  '....KKKKKK....',
  '...KYYYYYYK...',
  '..KYYYYYYLLK..',
  '..KYYyyyyLLK..',
  '.KyyyyyyyyyyK.',
  '..KHSSSSSSK...',
  '..KHSSKSSKK...',
  '..KHSSSSSSK...',
  '...KSSssSK....',
  '....KKSKK.....',
  '...KRBRRBK....',
  '..KRRBRRBRK...',
  '..KRRBBBBRK...',
  '..KSKBBBBKK...',
  '...KKBBBBK....',
  '...KBBBBBBK...',
  '...KBBBBBBK...',
  '...KBBKKBBK...',
  '...KBbK.KBbK..',
  '...KBbK.KBbK..',
  '..KGGGK.KGGGK.',
  '..KKKKK.KKKKK.',
];
{
  const a = new Art(14, 22);
  a.sprite(MINER, P);
  a.save('miner');

  const pick = new Art(15, 14);
  pick.sprite(
    [
      '....KKKKKK.....',
      '...KCCCCCCKK...',
      '....KKKcCCCCK..',
      '.......KKcCCCK.',
      '.......KWKcCCK.',
      '......KWwK.KcCK',
      '.....KWwK..KcCK',
      '....KWwK...KcCK',
      '...KWwK.....KcK',
      '..KWwK......KcK',
      '.KWwK........K.',
      'KWwK...........',
      'KwK............',
      '.K.............',
    ],
    P,
  );
  pick.save('pickaxe');

  // Resume, drawn as a sheet of paper, plus the other hotbar icons.
  const icon = (name, draw) => {
    const i = new Art(16, 16);
    draw(i);
    i.outline();
    i.save(`icon-${name}`);
  };
  icon('day', (i) => {
    i.blob(7.5, 7.5, 4.2, 4.2, '#ffd75e');
    i.blob(6.5, 6.5, 2, 2, '#fff4c9');
    [[7, 0], [7, 14], [0, 7], [14, 7], [2, 2], [12, 2], [2, 12], [12, 12]].forEach(([x, y]) => i.rect(x, y, 2, 2, '#ffd75e'));
  });
  icon('night', (i) => {
    i.blob(7.5, 7.5, 6, 6, '#eef2ff');
    i.blob(10.5, 5.5, 5, 5, null);
    i.set(4, 9, '#c9d3ee');
    i.set(6, 12, '#c9d3ee');
  });
  icon('projects', (i) => i.sprite(['...CCCC.......', '..CCCCCCC.....', '.....cCCCC....', '......WcCCC...', '.....WwwcCCC..', '....Ww...cCC..', '...Ww.....cC..', '..Ww......cC..', '.Ww........c..', 'Ww............', 'w.............'], P, 1, 2));
  icon('experience', (i) => {
    i.rect(2, 5, 12, 9, '#a06a3c');
    i.rect(2, 5, 12, 2, '#c98a5e');
    i.rect(2, 9, 12, 1, '#744a28');
    i.rect(6, 2, 4, 1, '#744a28');
    i.rect(5, 3, 1, 2, '#744a28');
    i.rect(10, 3, 1, 2, '#744a28');
    i.rect(7, 8, 2, 3, '#ffd75e');
  });
  icon('research', (i) => {
    i.rect(6, 1, 4, 1, '#c5f6f2');
    i.rect(7, 2, 2, 4, '#c5f6f2');
    for (let y = 6; y < 14; y++) i.rect(8 - Math.ceil((y - 4) / 2), y, Math.ceil((y - 4) / 2) * 2, 1, y < 9 ? '#c5f6f2' : '#d470c4');
    i.set(6, 11, '#f9c6ee');
    i.set(9, 12, '#f9c6ee');
  });
  icon('contact', (i) => {
    i.rect(1, 4, 14, 9, '#f5e6c4');
    i.line(1, 4, 7, 9, '#b5935c');
    i.line(14, 4, 8, 9, '#b5935c');
    i.rect(7, 8, 2, 3, '#d2503a');
  });
  icon('resume', (i) => {
    i.rect(3, 1, 10, 14, '#f5e6c4');
    i.rect(5, 3, 4, 2, '#3b6fc0');
    for (let y = 7; y < 14; y += 2) i.rect(5, y, y === 13 ? 4 : 6, 1, '#b5935c');
  });

  // Two torch frames side by side.
  const t = new Art(20, 20);
  [0, 1].forEach((f) => {
    const x = f * 10;
    t.rect(x + 4, 10, 2, 9, P.W);
    t.rect(x + 5, 10, 1, 9, P.w);
    t.blob(x + 4.5, 6.5, 2.6, 3.6, '#f0702c');
    t.blob(x + 4.5, 7, 1.7, 2.5, '#ffc23f');
    t.set(x + 4 + f, 2, '#f0702c');
    t.set(x + 5 - f, 1 + f, '#ffc23f');
    t.rect(x + 4, 7, 2, 2, '#fff4c9');
  });
  t.save('torch');

  const crystal = (name, dark, mid, light) => {
    const k = new Art(30, 26);
    const shard = (x, w, h) => {
      for (let y = 0; y < h; y++) {
        const half = Math.min(w, 1 + y * 0.6) / 2;
        for (let i = -half; i < half; i++) k.set(x + i, 25 - h + y, i < -half * 0.25 ? light : i < half * 0.4 ? mid : dark);
      }
    };
    shard(7, 5, 12);
    shard(23, 6, 14);
    shard(15, 8, 22);
    shard(11, 4, 8);
    shard(19, 4, 9);
    k.outline();
    k.save(name);
  };
  crystal('crystal-teal', '#2b7f93', '#55c7d1', '#c5f6f2');
  crystal('crystal-pink', '#8a3d86', '#d470c4', '#f9c6ee');

  const m = new Art(26, 18);
  [[7, 6, 5], [18, 3, 6], [13, 10, 3]].forEach(([x, y, r]) => {
    m.rect(x - 1, y + 2, 2, 16 - y, '#cfd9f2');
    m.blob(x - 0.5, y + 2, r, r * 0.65, '#4a7fe0');
    for (let i = -r; i <= r; i++) for (let j = 3; j < 6; j++) if (Math.abs(i) > 1) m.has(x + i, y + j) && m.set(x + i, y + j, '#2c4fa8');
    m.set(x - 2, y + 1, '#bfe3ff');
    m.set(x + 1, y, '#bfe3ff');
  });
  m.outline();
  m.save('mushrooms');

  const s = new Art(20, 20);
  const bone = '#cfc7b4';
  for (let i = 0; i < 95; i++) {
    const ang = i * 0.17;
    const rad = 0.7 + i * 0.085;
    s.blob(9.5 + Math.cos(ang) * rad, 9.5 + Math.sin(ang) * rad, 1.1, 1.1, i % 6 < 2 ? '#978f7e' : bone);
  }
  s.outline('#3a3d45');
  s.save('fossil');

  // Two campfire frames.
  const f = new Art(56, 24);
  [0, 1].forEach((n) => {
    const x = n * 28;
    f.blob(x + 14, 13, 6, 9, '#e0522a');
    f.blob(x + 13 + n * 2, 15, 4.4, 6.5, '#ff9a2e');
    f.blob(x + 14, 17, 2.8, 4, '#ffe08a');
    f.set(x + 9 + n * 8, 3, '#ff9a2e');
    f.line(x + 4, 22, x + 23, 18, P.W);
    f.line(x + 4, 23, x + 23, 19, P.w);
    f.line(x + 4, 18, x + 23, 22, P.W);
    f.line(x + 4, 19, x + 23, 23, P.w);
  });
  f.save('campfire');

  // Three crack stages side by side, drawn over any block.
  const cr = new Art(48, 16);
  const paths = [[[8, 8], [5, 5], [4, 2]], [[8, 8], [12, 10], [14, 14]], [[8, 8], [11, 4], [14, 3]], [[8, 8], [6, 12], [2, 13]], [[8, 8], [9, 12], [8, 15]], [[5, 5], [1, 7]]];
  [2, 4, 6].forEach((count, stage) =>
    paths.slice(0, count).forEach((p) => {
      for (let i = 1; i < p.length; i++) {
        cr.line(stage * 16 + p[i - 1][0], p[i - 1][1], stage * 16 + p[i][0], p[i][1], '#120d1b');
      }
    }),
  );
  cr.save('cracks');

}

// ---------- caves ----------
// Open pockets in the rock around the cards. Each layer gets its own kind:
// roots in the dirt, stalactites and webs in the stone, mushrooms, crystals
// and a pool in the cavern, lava at the bottom.

const mix = (a, b, t) => `#${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
const shade = (hex, k) => mix('#000000', hex, k);

function cave(name, layer, w, h, seed, lobes, furnish) {
  const ramp = RAMP[layer];
  const r = rng(seed);
  const wobble = tileNoise(seed + 1, 5);
  const wall = groundColor(ramp, 90);
  // A union of a few wobbly ellipses, snapped to 2px steps so the edges look dug out of blocks.
  const inside = new Uint8Array(w * h);
  for (let y = 0; y < h; y += 2)
    for (let x = 0; x < w; x += 2) {
      const cx = x + 1;
      const cy = y + 1;
      const open = lobes.some(([lx, ly, rx, ry]) => ((cx - lx * w) / (rx * w)) ** 2 + ((cy - ly * h) / (ry * h)) ** 2 < 0.72 + wobble(cx / w, cy / h) * 0.5);
      if (open) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) inside[(y + j) * w + x + i] = 1;
    }
  for (let x = 0; x < w; x++) inside[x] = inside[(h - 1) * w + x] = 0;
  for (let y = 0; y < h; y++) inside[y * w] = inside[y * w + w - 1] = 0;
  const open = (x, y) => x >= 0 && y >= 0 && x < w && y < h && inside[y * w + x] === 1;

  const a = new Art(w, h);
  const ceilings = [];
  const floors = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (open(x, y)) {
        const lip = !open(x, y - 1) || !open(x, y - 2);
        const side = !open(x - 1, y) || !open(x + 1, y);
        a.set(x, y, shade(wall(x * 2, y * 2), lip ? 0.26 : side ? 0.33 : 0.42));
        if (!open(x, y - 1)) ceilings.push([x, y]);
        if (!open(x, y + 1)) floors.push([x, y]);
      } else if (open(x, y + 1)) a.set(x, y, ramp[0]); // ceiling rim
      else if (open(x, y - 1)) a.set(x, y, ramp[3]); // floor ledge catches the light
      else if (open(x - 1, y) || open(x + 1, y)) a.set(x, y, ramp[0]);
    }
  const pick = (list) => list[Math.floor(r() * list.length)];
  furnish?.({ a, r, open, ceilings, floors, pick, ramp, w, h });
  a.save(name);
}

/** Fill the bottom of the pocket with liquid and light the rock above it. */
function pool(t, depth, deep, surface, glow) {
  const bottom = Math.max(...t.floors.map(([, y]) => y));
  const level = bottom - depth;
  for (let y = 0; y < t.h; y++)
    for (let x = 0; x < t.w; x++) {
      if (!t.open(x, y)) continue;
      if (y >= level) t.a.set(x, y, y === level ? surface : (x + y) % 7 === 0 ? mix(deep, surface, 0.35) : deep);
      else if (glow && level - y < 10) t.a.set(x, y, mix(rgbHex(t.a, x, y), glow, 0.28 * (1 - (level - y) / 10)));
    }
  return level;
}
const rgbHex = (art, x, y) => {
  const i = (y * art.w + x) * 4;
  return `#${[0, 1, 2].map((k) => art.png.data[i + k].toString(16).padStart(2, '0')).join('')}`;
};

function hangers(t, count, draw) {
  const used = new Set();
  for (let i = 0; i < count * 4 && used.size < count; i++) {
    const [x, y] = t.pick(t.ceilings);
    if ([...used].some((u) => Math.abs(u - x) < 4)) continue;
    used.add(x);
    draw(x, y);
  }
}

function standers(t, count, draw, above = Infinity) {
  const used = new Set();
  for (let i = 0; i < count * 6 && used.size < count; i++) {
    const [x, y] = t.pick(t.floors);
    if (y >= above || [...used].some((u) => Math.abs(u - x) < 6)) continue;
    used.add(x);
    draw(x, y);
  }
}

const roots = (t) =>
  hangers(t, Math.round(t.w / 14), (x, y) => {
    const len = 3 + Math.floor(t.r() * 9);
    let rx = x;
    for (let i = 0; i < len && t.open(rx, y + i); i++) {
      t.a.set(rx, y + i, i < 2 ? '#8a6240' : '#a8805a');
      if (t.r() < 0.3) rx += t.r() < 0.5 ? -1 : 1;
      if (i === 3 && t.r() < 0.5) t.a.set(rx + 1, y + i + 1, '#a8805a');
    }
  });

const spikes = (t, colors, count, up) =>
  (up ? standers : hangers)(t, count, (x, y) => {
    const len = 4 + Math.floor(t.r() * (up ? 4 : 9));
    const half = 1 + Math.floor(t.r() * 2);
    for (let i = 0; i < len; i++) {
      const wd = Math.max(0, Math.round(half * (1 - i / len)));
      for (let k = -wd; k <= wd; k++) {
        const yy = up ? y - i : y + i;
        if (t.open(x + k, yy)) t.a.set(x + k, yy, k < 0 ? colors[2] : k > 0 ? colors[0] : colors[1]);
      }
    }
  });

function web(t) {
  // Tuck a cobweb into the highest upper-left corner.
  const [cx, cy] = t.ceilings.reduce((b, c) => (c[1] + c[0] * 0.4 < b[1] + b[0] * 0.4 ? c : b));
  const silk = '#b8bdc9';
  for (const [dx, dy] of [[9, 0], [7, 5], [3, 8], [0, 9]]) t.a.line(cx, cy, cx + dx, cy + dy, silk);
  for (const k of [3, 6]) t.a.line(cx + k, cy, cx, cy + k, silk);
  for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) if (!t.open(x, y) && rgbHex(t.a, x, y) === silk) t.a.set(x, y, null);
}

function mushroom(t, x, y) {
  for (let i = 1; i <= 3; i++) t.a.set(x, y - i, '#cfd9f2');
  t.a.rect(x - 2, y - 5, 5, 2, '#4a7fe0');
  t.a.rect(x - 1, y - 6, 3, 1, '#4a7fe0');
  t.a.set(x - 1, y - 6, '#bfe3ff');
  t.a.set(x - 2, y - 4, '#2c4fa8');
  t.a.set(x + 2, y - 4, '#2c4fa8');
}

function glowAround(t, x, y, color, radius) {
  for (let j = -radius; j <= radius; j++)
    for (let i = -radius; i <= radius; i++) {
      const d = Math.hypot(i, j) / radius;
      if (d < 1 && t.open(x + i, y + j)) t.a.set(x + i, y + j, mix(rgbHex(t.a, x + i, y + j), color, 0.3 * (1 - d)));
    }
}

function shard(t, x, y, hgt, colors, down) {
  for (let i = 0; i < hgt; i++) {
    const wd = i < hgt - 2 ? 1 : 0;
    for (let k = -wd; k <= wd; k++) {
      const yy = down ? y + i : y - i;
      if (t.open(x + k, yy)) t.a.set(x + k, yy, k < 0 ? colors[2] : k > 0 ? colors[0] : colors[1]);
    }
  }
}

const TEAL = ['#2b7f93', '#55c7d1', '#c5f6f2'];
const PINK = ['#8a3d86', '#d470c4', '#f9c6ee'];

const furnish = {
  dirt: (t) => {
    roots(t);
    standers(t, Math.round(t.w / 30), (x, y) => {
      t.a.rect(x - 1, y - 1, 3, 2, RAMP.stone[2]);
      t.a.set(x - 1, y - 1, RAMP.stone[3]);
    });
  },
  stone: (t) => {
    spikes(t, RAMP.stone.slice(1), Math.round(t.w / 12), false);
    spikes(t, RAMP.stone.slice(1), Math.round(t.w / 22), true);
    if (t.w > 60) web(t);
  },
  cavern: (t) => {
    const level = t.w > 60 ? pool(t, 6, '#24477f', '#7fb7ff', '#4f8fe0') : Infinity;
    hangers(t, Math.round(t.w / 12), (x, y) => {
      if (t.r() < 0.35) return shard(t, x, y, 3 + Math.floor(t.r() * 4), t.r() < 0.6 ? TEAL : PINK, true);
      const len = 4 + Math.floor(t.r() * 10);
      for (let i = 0; i < len && t.open(x, y + i); i++) t.a.set(x, y + i, i % 3 === 2 ? '#8fdca0' : '#3f8f6e');
    });
    standers(t, Math.max(1, Math.round(t.w / 26)), (x, y) => { glowAround(t, x, y - 4, '#4a7fe0', 7); mushroom(t, x, y); }, level);
    standers(t, Math.max(1, Math.round(t.w / 40)), (x, y) => { shard(t, x - 1, y, 4, TEAL, false); shard(t, x + 1, y, 6, TEAL, false); }, level);
  },
  ember: (t) => {
    const level = pool(t, 8, '#e0642b', '#ffc15c', '#ff8a3c');
    spikes(t, ['#1f1520', '#3a2433', '#5d3a4a'], Math.round(t.w / 14), false);
    for (let i = 0; i < t.w / 10; i++) {
      const [x, y] = t.pick(t.ceilings);
      const yy = y + 4 + Math.floor(t.r() * Math.max(1, level - y - 6));
      if (t.open(x, yy) && yy < level) t.a.set(x, yy, t.r() < 0.5 ? '#ffc15c' : '#ff8a3c');
    }
  },
};

const SHAPES = {
  a: [160, 52, [[0.3, 0.55, 0.26, 0.42], [0.62, 0.5, 0.3, 0.45], [0.86, 0.6, 0.12, 0.3]]],
  b: [104, 64, [[0.42, 0.5, 0.34, 0.4], [0.7, 0.6, 0.22, 0.3]]],
  c: [30, 100, [[0.5, 0.35, 0.38, 0.28], [0.45, 0.7, 0.3, 0.24]]],
};
let caveSeed = 300;
for (const layer of ['dirt', 'stone', 'cavern', 'ember'])
  for (const [variant, [w, h, lobes]] of Object.entries(SHAPES))
    if (layer !== 'ember' || variant === 'a') cave(`cave-${layer}-${variant}`, layer, w, h, (caveSeed += 17), lobes, furnish[layer]);

// ---------- project illustrations, used until real media is added ----------

{
  const person = (a, x, y, hair, shirt) => {
    a.blob(x, y, 6, 6, hair);
    a.rect(x - 2, y + 5, 4, 3, '#c98a5e');
    a.rect(x - 8, y + 8, 16, 18, shirt);
    a.rect(x - 9, y + 10, 18, 16, shirt);
  };

  const s = new Art(160, 90);
  s.rect(0, 0, 160, 90, '#3a2a3f');
  for (let y = 0; y < 90; y += 10) {
    s.rect(0, y, 160, 1, '#2e2033');
    for (let x = (y / 10) % 2 ? 14 : 34; x < 160; x += 40) s.rect(x, y, 1, 10, '#2e2033');
  }
  s.rect(30, 8, 100, 56, INK);
  s.rect(32, 10, 96, 52, '#17233f');
  s.rect(32, 10, 96, 6, '#2c3f6b');
  ['#ff7a6b', '#ffd75e', '#7ddc7a'].forEach((c, i) => s.rect(35 + i * 4, 12, 2, 2, c));
  const r = rng(44);
  for (let y = 0; y < 8; y++) {
    let x = 37 + (y % 4 > 1 ? 6 : 0);
    for (let k = 0; k < 2 + r() * 3; k++) {
      const w = 5 + Math.floor(r() * 13);
      if (x + w > 88) break;
      s.rect(x, 20 + y * 5, w, 2, ['#7fb6ff', '#9be08d', '#f3b0e2', '#ffd75e', '#c9d4ee'][Math.floor(r() * 5)]);
      x += w + 3;
    }
  }
  const cursor = (x, y, c) => {
    for (let i = 0; i < 6; i++) s.rect(x, y + i, Math.max(1, i < 5 ? i + 1 : 2), 1, c);
    s.rect(x + 5, y + 6, 8, 3, c);
  };
  cursor(52, 27, '#ff9a5c');
  cursor(76, 37, '#55e0c8');
  cursor(44, 47, '#f08be0');
  // The room's "block this" prompt
  s.rect(94, 22, 28, 32, '#f5e6c4');
  s.rect(94, 22, 28, 1, '#fffdf3');
  s.blob(107.5, 32.5, 6.5, 6.5, '#d2503a');
  s.rect(103, 31, 10, 3, '#fffdf3');
  s.rect(97, 44, 10, 6, '#d2503a');
  s.rect(109, 44, 10, 6, '#b9ad90');
  s.rect(76, 64, 8, 6, INK);
  s.rect(0, 70, 160, 20, '#6b442e');
  s.rect(0, 70, 160, 2, '#a06a3c');
  person(s, 36, 60, '#2b1c18', '#c8623a');
  person(s, 80, 63, '#6a3d22', '#2c9a8c');
  person(s, 124, 60, '#1f1a2c', '#a9559c');
  s.save('syncode-illustration');

  const g = new Art(160, 90);
  const bands = ['#f7b267', '#f9c784', '#fbd9a0', '#fce8c2'];
  for (let y = 0; y < 66; y++) g.rect(0, y, 160, 1, bands[Math.min(3, Math.floor(y / 17))]);
  g.blob(120, 44, 13, 13, '#fff1c9');
  [[0, 22, 24], [26, 34, 18], [48, 16, 22], [104, 30, 20], [128, 20, 32]].forEach(([x, y, w], n) => {
    g.rect(x, y, w, 66 - y, n % 2 ? '#8a6488' : '#775578');
    for (let j = y + 5; j < 58; j += 8) for (let i = x + 4; i < x + w - 4; i += 7) g.rect(i, j, 3, 4, (i + j) % 3 ? '#a583a0' : '#ffe08a');
  });
  g.rect(0, 66, 160, 24, '#6d6a7c');
  g.rect(0, 66, 160, 2, '#8f8ca0');
  for (let x = 0; x < 160; x += 20) g.rect(x, 79, 11, 2, '#8f8ca0');
  // What the camera sees
  for (let i = 0; i < 62; i++) {
    const h = i * 0.36;
    if (i % 3 === 0) for (let y = -h; y < h + 6; y += 2) g.set(61 + i, 39 + y, '#2fb9b0');
  }
  // Walker with glasses and cane
  g.blob(51, 36, 7, 8, '#2b1c18');
  g.rect(48, 34, 10, 10, '#b87a50');
  g.rect(50, 36, 10, 4, INK);
  g.rect(55, 37, 4, 2, '#55e0c8');
  g.rect(50, 44, 4, 3, '#a66a44');
  g.rect(43, 47, 15, 19, '#3b6fc0');
  g.rect(43, 47, 4, 19, '#2a5193');
  g.rect(44, 66, 5, 14, '#33304a');
  g.rect(52, 66, 5, 14, '#33304a');
  g.rect(43, 80, 8, 3, INK);
  g.rect(52, 80, 8, 3, INK);
  g.rect(56, 50, 10, 4, '#2a5193');
  g.rect(65, 50, 3, 4, '#b87a50');
  g.line(67, 53, 84, 82, '#fffdf3');
  g.line(68, 53, 85, 82, '#fffdf3');
  // The hazard, boxed by the detector
  for (let y = 0; y < 22; y++) g.rect(118 - Math.floor(y * 0.32), 59 + y, 3 + Math.floor(y * 0.64), 1, y % 8 > 4 ? '#fffdf3' : '#f0702c');
  g.rect(109, 81, 20, 3, '#b8481c');
  [[105, 55], [131, 55], [105, 87], [131, 87]].forEach(([x, y], n) => {
    const sx = n % 2 ? -1 : 1;
    const sy = n > 1 ? -1 : 1;
    for (let k = 0; k < 7; k++) {
      g.set(x + sx * k, y, '#d2503a');
      g.set(x, y + sy * k, '#d2503a');
      g.set(x + sx * k, y + sy, '#d2503a');
      g.set(x + sx, y + sy * k, '#d2503a');
    }
  });
  g.save('guideglass-illustration');
}

{
  const a = new Art(160, 90);
  a.rect(0, 0, 160, 90, '#231d36');
  for (let y = 0; y < 90; y += 6) a.rect(0, y, 160, 1, '#2a2340');
  // Spike trains coming in
  a.rect(8, 18, 46, 52, INK);
  a.rect(10, 20, 42, 48, '#17233f');
  const r = rng(9);
  [['#f08be0', 0.32], ['#55e0c8', 0.2], ['#ffd75e', 0.26], ['#f08be0', 0.14]].forEach(([c, p], row) => {
    const y = 24 + row * 11;
    a.rect(12, y + 7, 38, 1, '#2c3f6b');
    for (let x = 13; x < 49; x += 2) if (r() < p) a.rect(x, y, 1, 7, c);
  });
  for (let x = 56; x < 74; x += 3) a.rect(x, 44, 2, 2, '#55e0c8');
  a.rect(74, 42, 2, 6, '#55e0c8');
  a.rect(76, 43, 1, 4, '#55e0c8');
  // The llama, drawn at 2x
  const LLAMA = [
    '......KK....KK.........',
    '.....KWK...KWK.........',
    '.....KPWK..KPWK........',
    '.....KPWK..KPWK........',
    '....KWWWKKKWWWK........',
    '...KWWWWWWWWWWWK.......',
    '..KWWWWWWWWWWWWWK......',
    '..KWWWWWWWWKKWWWWK.....',
    '..KWWWWWWWWKEWWWWWK....',
    '..KwWWWWWWWWWWWWWWWK...',
    '..KwWWWWWWWWWWWWWWWWKK.',
    '..KwWWWWWWWWWWWWWWWWWWK',
    '..KwwWWWWWWWWWWWWWWWNNK',
    '...KwWWWWWWWWWWWWWWWWWK',
    '...KwWWWWWWWWWKKKWWWWK.',
    '...KwWWWWWWWWK...KKKK..',
    '...KwWWWWWWWK..........',
    '...KwwWWWWWWK..........',
    '..KwwwWWWWWWWK.........',
    '..KwwwWWWWWWWK.........',
    '.KwwwwWWWWWWWWK........',
    '.KwwwwWWWWWWWWK........',
  ];
  const LP = { K: INK, W: '#f3e8d2', w: '#cfbb98', P: '#e7a3a3', E: INK, N: '#8a6a55' };
  LLAMA.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && a.rect(78 + x * 2, 22 + y * 2, 2, 2, LP[ch])));
  a.rect(78, 66, 32, 24, '#6b442e');
  a.rect(78, 66, 32, 2, '#a06a3c');
  // Moods coming out
  const bubble = (x, y, w, h) => {
    a.rect(x, y, w, h, INK);
    a.rect(x + 1, y + 1, w - 2, h - 2, '#fffdf3');
    a.rect(x - 3, y + h - 6, 4, 3, '#fffdf3');
    a.rect(x - 4, y + h - 4, 2, 2, INK);
  };
  bubble(124, 12, 28, 24);
  a.blob(137.5, 23.5, 8, 8, '#ffd75e');
  a.rect(134, 20, 2, 3, INK);
  a.rect(140, 20, 2, 3, INK);
  a.rect(133, 26, 2, 1, INK);
  a.rect(135, 27, 6, 1, INK);
  a.rect(141, 26, 2, 1, INK);
  bubble(124, 44, 28, 24);
  a.sprite(['.PP.PP.', 'PPPPPPP', 'PPPPPPP', '.PPPPP.', '..PPP..', '...P...'], { P: '#f08be0' }, 135, 52);
  a.sprite(['.PP.PP.', 'PPPPPPP', 'PPPPPPP', '.PPPPP.', '..PPP..', '...P...'], { P: '#f08be0' }, 135, 53);
  a.save('llama-emotion-illustration');
}

{
  const fav = new Art(32, 32);
  const m = new Art(14, 22);
  m.sprite(MINER.slice(0, 10), P);
  for (let y = 0; y < 10; y++)
    for (let x = 0; x < 14; x++) {
      const c = MINER[y][x];
      if (c !== '.') fav.rect(2 + x * 2, 6 + y * 2, 2, 2, P[c]);
    }
  fav.save('favicon');
}

console.log('Art written to public/art/');
