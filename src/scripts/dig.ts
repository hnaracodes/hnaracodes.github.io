// The page ships with the shaft already dug. This covers the part you haven't
// reached with blocks that match the ground around them, then breaks them.
// Scroll back up and the miner puts the pickaxe away and builds them back.
import { blockLook, crackStage, minerY, modeFor, PLACE_TIME, placeScale, type Mode } from '../lib/dig';

const ART = ['dirt', 'stone', 'cavern', 'stone-edge', 'cavern-edge', 'ember-edge', 'grass', 'cracks', 'miner', 'pickaxe'] as const;
type ArtName = (typeof ART)[number];
const DEBRIS: Record<string, string[]> = {
  dirt: ['#5a3826', '#7d5238', '#8f6244'],
  stone: ['#454953', '#646a75', '#777e8a'],
  cavern: ['#2d2645', '#483e6c', '#55c7d1'],
};
const DUST = ['#d8d2c4', '#b9b2a3', '#efe9dc'];
const HOP_TIME = 0.24;
const TAP_EVERY = 3; // seconds between idle taps while waiting at the surface
const TAP_TIME = 0.45;
const GRASS_RISE = 14;
const EDGE_RISE = 47;

interface Layer { name: string; top: number }
interface Chip { x: number; y: number; vx: number; vy: number; life: number; size: number; color: string }

async function loadArt() {
  const entries = await Promise.all(
    ART.map(async (name) => {
      const img = new Image();
      img.src = `/art/${name}.png`;
      await img.decode();
      return [name, img] as const;
    }),
  );
  return Object.fromEntries(entries) as Record<ArtName, HTMLImageElement>;
}

function start(art: Record<ArtName, HTMLImageElement>, signal: AbortSignal) {
  const root = document.documentElement;
  const world = document.querySelector<HTMLElement>('[data-world]')!;
  const shaft = document.querySelector<HTMLElement>('[data-shaft]')!;
  const chamber = document.querySelector<HTMLElement>('[data-chamber]')!;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  // Safari blurs a scaled pattern even with smoothing off, so each texture is
  // enlarged once to device pixels and the pattern itself is never scaled up.
  const patterns = new Map<ArtName, { zoom: number; pattern: CanvasPattern }>();
  const pattern = (name: ArtName) => {
    const zoom = Math.max(1, Math.round(2 * view.dpr));
    let made = patterns.get(name);
    if (made?.zoom !== zoom) {
      const img = art[name];
      const big = document.createElement('canvas');
      big.width = img.width * zoom;
      big.height = img.height * zoom;
      const bctx = big.getContext('2d')!;
      bctx.imageSmoothingEnabled = false;
      bctx.drawImage(img, 0, 0, big.width, big.height);
      made = { zoom, pattern: ctx.createPattern(big, 'repeat')! };
      patterns.set(name, made);
    }
    return made;
  };

  let view = { w: 0, h: 0, left: 0, ground: 0, depth: 0, floor: 0, shaftTop: 0, block: 32, cols: 5, zoom: 3, dpr: 1 };
  let layers: Layer[] = [];
  let chips: Chip[] = [];
  let feet = NaN;
  let lastDepth = NaN;
  let lastTarget = NaN;
  let mode: Mode = 'dig';
  let now = 0;
  let hopStart = -1;
  let tapTimer = 0;
  const placed = new Map<string, number>(); // "row,col" -> when it went back in, for the pop-in
  let lastTime = 0;
  let frame = 0;

  const pageTop = (el: Element) => el.getBoundingClientRect().top + scrollY;

  function measure() {
    const box = shaft.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const cols = box.width >= 150 ? 5 : box.width >= 90 ? 3 : 2;
    const ground = pageTop(world);
    view = {
      w: box.width, h: innerHeight, left: box.left, ground,
      depth: pageTop(chamber) - ground,
      floor: ground + world.offsetHeight,
      shaftTop: box.top + scrollY,
      cols, block: box.width / cols, zoom: box.width >= 150 ? 3 : 2, dpr,
    };
    layers = ['dirt', 'stone', 'cavern', 'ember'].map((name) => ({ name, top: pageTop(world.querySelector(`.layer.${name}`)!) }));
    const w = Math.round(view.w * dpr);
    const h = Math.round(view.h * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      canvas.style.height = `${view.h}px`;
    }
    feet = NaN;
    lastDepth = NaN;
    lastTarget = NaN;
    hopStart = -1;
    placed.clear();
    chips = [];
    request();
  }

  // Blocks in a row give way one at a time, the last one exactly at the row's end.
  const breakPoint = (row: number, col: number) => 0.55 + 0.45 * (((row * 7 + col * 3) % view.cols) / Math.max(1, view.cols - 1));
  const stage = (row: number, col: number, depth: number) =>
    depth >= view.depth ? 3 : crackStage(row * view.block, depth, view.block * breakPoint(row, col)); // the last row can be a partial one
  const layerAt = (y: number) => layers.reduce((a, l) => (l.top <= y ? l : a), layers[0]);

  /** Rock chips for blocks broken on the way down. */
  function burst(from: number, to: number) {
    const { block, cols, ground } = view;
    for (let row = Math.floor(from / block); row <= Math.floor(to / block); row++) {
      for (let col = 0; col < cols; col++) {
        if (stage(row, col, from) === 3 || stage(row, col, to) !== 3) continue;
        const y = ground + (row + 0.5) * block;
        const colors = DEBRIS[layerAt(y).name] ?? DEBRIS.dirt;
        for (let i = 0; i < 4 && chips.length < 90; i++) {
          chips.push({
            x: (col + Math.random()) * block, y, vx: (Math.random() - 0.5) * 220, vy: -80 - Math.random() * 180,
            life: 0.55, size: 4 + 2 * Math.floor(Math.random() * 2), color: colors[Math.floor(Math.random() * colors.length)],
          });
        }
      }
    }
  }

  /** Blocks put back on the way up: each pops in with a puff of dust. */
  function place(from: number, to: number) {
    const { block, cols, ground } = view;
    for (let row = Math.floor(to / block); row <= Math.floor(from / block); row++) {
      for (let col = 0; col < cols; col++) {
        if (stage(row, col, from) !== 3 || stage(row, col, to) === 3) continue;
        placed.set(`${row},${col}`, now);
        const y = ground + row * block;
        for (let i = 0; i < 2 && chips.length < 60; i++) {
          chips.push({
            x: (col + Math.random()) * block, y, vx: (Math.random() - 0.5) * 90, vy: -50 - Math.random() * 70,
            life: 0.3, size: 4, color: DUST[i % DUST.length],
          });
        }
      }
    }
  }

  function drawBlocks(depth: number, top: number) {
    const { block, cols, ground, h, w, left } = view;
    const end = ground + view.depth;
    const first = Math.max(Math.floor(depth / block), Math.floor((top - ground) / block), 0);
    const last = Math.min(Math.ceil((top + h - ground) / block), Math.ceil(view.depth / block));
    const standing: { x: number; y: number; cracks: number }[] = [];

    ctx.save();
    ctx.beginPath();
    for (let row = first; row < last; row++) {
      for (let col = 0; col < cols; col++) {
        const look = blockLook(stage(row, col, depth), mode);
        if (!look.shown) continue;
        const x = col * block;
        const y = ground + row * block;
        const rise = row === 0 ? GRASS_RISE : 0;
        const key = `${row},${col}`;
        const at = placed.get(key);
        const k = at === undefined ? 1 : placeScale(now - at);
        const size = block * k;
        const height = Math.min(block, end - y) + rise;
        ctx.rect(x + (block - size) / 2, y - rise + (height - height * k) / 2, size, height * k);
        if (look.cracks) standing.push({ x, y, cracks: look.cracks });
      }
    }
    ctx.clip();
    const paint = (name: ArtName, y: number, height: number) => {
      const { pattern: p, zoom } = pattern(name);
      p.setTransform(new DOMMatrix().translate(-left, y).scale(2 / zoom));
      ctx.fillStyle = p;
      ctx.fillRect(0, y, w, height);
    };
    layers.forEach((l, i) => {
      if (l.name !== 'ember') paint(l.name as ArtName, l.top, layers[i + 1].top - l.top);
    });
    layers.slice(1).forEach((l) => paint(`${l.name}-edge` as ArtName, l.top - EDGE_RISE, EDGE_RISE));
    paint('grass', ground - GRASS_RISE, 44);
    if (root.dataset.sky === 'night') {
      ctx.globalCompositeOperation = 'source-atop'; // darken the blades, not the sky between them
      ctx.fillStyle = 'rgb(0 0 0 / 0.45)'; // match the CSS dimming on the rest of the grass
      ctx.fillRect(0, ground - GRASS_RISE, w, 44);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();

    for (const b of standing) ctx.drawImage(art.cracks, (b.cracks - 1) * 16, 0, 16, 16, b.x, b.y, block, block);
  }

  function drawMiner(depth: number) {
    const { zoom, w } = view;
    const x = Math.round(Math.max(2, Math.min(w / 2 - 7 * zoom, w - 24.5 * zoom))); // keep the pickaxe inside the shaft
    const t = hopStart < 0 ? 1 : (now - hopStart) / HOP_TIME;
    const lift = t < 1 ? Math.sin(t * Math.PI) * 6 * zoom : 0;
    const y = Math.round(feet - 22 * zoom - lift);
    const working = depth > 0 && depth < view.depth;
    const tap = now % TAP_EVERY;
    const idle = depth === 0 && tap < TAP_TIME ? 0.45 * Math.sin((tap / TAP_TIME) * Math.PI) : 0;
    const swing = working ? 0.5 - 0.5 * Math.cos((depth / view.block) * Math.PI * 2) : idle;
    ctx.drawImage(art.miner, x, y, 14 * zoom, 22 * zoom);
    if (mode === 'build' && working) {
      // Pickaxe away, holding the next block of whatever layer he's in.
      const [dark, mid, light] = DEBRIS[layerAt(feet + 1).name] ?? DEBRIS.dirt;
      const bx = Math.round(x + 9 * zoom);
      const by = Math.round(y + (10 + 3 * swing) * zoom);
      const s = 5 * zoom;
      ctx.fillStyle = '#1b1526';
      ctx.fillRect(bx - zoom, by - zoom, s + 2 * zoom, s + 2 * zoom);
      ctx.fillStyle = mid;
      ctx.fillRect(bx, by, s, s);
      ctx.fillStyle = light;
      ctx.fillRect(bx, by, s, zoom);
      ctx.fillRect(bx, by, zoom, s);
      ctx.fillStyle = dark;
      ctx.fillRect(bx, by + s - zoom, s, zoom);
      ctx.fillRect(bx + s - zoom, by, zoom, s);
      return;
    }
    ctx.save();
    ctx.translate(x + 10.5 * zoom, y + 12.5 * zoom);
    ctx.rotate(-0.55 + swing * 1.75);
    ctx.drawImage(art.pickaxe, -2 * zoom, -12 * zoom, 15 * zoom, 14 * zoom);
    ctx.restore();
  }

  function render(time: number) {
    frame = 0;
    const dt = Math.min(0.05, Math.max(0, (time - lastTime) / 1000));
    lastTime = time;
    now = time / 1000;
    const { ground, block, dpr, h, shaftTop, floor } = view;
    const depth = minerY({ scrollY, viewportH: h, shaftTop: ground, shaftH: view.depth });
    const target = depth >= view.depth ? floor : ground + Math.floor(depth / block) * block;

    if (Number.isNaN(feet) || Math.abs(target - feet) > h) feet = target;
    else feet += (target - feet) * (1 - Math.exp(-dt * 20));
    if (Math.abs(target - feet) < 0.5) feet = target;

    mode = modeFor(mode, lastDepth, depth);
    canvas.dataset.mode = mode;
    const near = Math.abs(depth - lastDepth) < h * 0.8; // no effects for a jump across the page
    if (depth > lastDepth && near) burst(lastDepth, depth);
    if (depth < lastDepth && near) place(lastDepth, depth);
    if (mode === 'build' && target < lastTarget && Math.abs(target - feet) < h) hopStart = now; // hop up onto the new block
    lastDepth = depth;
    lastTarget = target;
    for (const [key, at] of placed) if (now - at >= PLACE_TIME) placed.delete(key);

    const top = Math.max(shaftTop, Math.min(scrollY, floor - h));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, view.w, h);
    ctx.imageSmoothingEnabled = false;
    ctx.translate(0, -top);
    drawBlocks(depth, top);
    drawMiner(depth);

    chips = chips.filter((c) => (c.life -= dt) > 0);
    for (const c of chips) {
      c.vy += 900 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      ctx.fillStyle = c.color;
      ctx.fillRect(Math.round(c.x), Math.round(c.y), c.size, c.size);
    }
    const hopping = hopStart >= 0 && now - hopStart < HOP_TIME;
    if (chips.length || feet !== target || placed.size || hopping) request();
    // Waiting at the surface: wake up for a tap every few seconds, and sleep in between.
    clearTimeout(tapTimer);
    if (depth === 0) {
      const tap = now % TAP_EVERY;
      if (tap < TAP_TIME) request();
      else tapTimer = window.setTimeout(request, (TAP_EVERY - tap) * 1000);
    }
  }

  function request() {
    if (!frame && !signal.aborted) frame = requestAnimationFrame(render);
  }

  const scenery = [...document.querySelectorAll<HTMLElement>('[data-parallax]')];
  const onScroll = () => {
    if (scrollY < innerHeight) for (const el of scenery) el.style.transform = `translateY(${Math.round(scrollY * Number(el.dataset.parallax))}px)`;
    request();
  };

  shaft.append(canvas);
  root.classList.add('digging');
  const resized = new ResizeObserver(measure);
  const nightfall = new MutationObserver(request);
  nightfall.observe(root, { attributeFilter: ['data-sky'] });
  resized.observe(world);
  addEventListener('resize', measure, { signal });
  addEventListener('scroll', onScroll, { signal, passive: true });
  measure();

  signal.addEventListener('abort', () => {
    resized.disconnect();
    nightfall.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(tapTimer);
    canvas.remove();
    root.classList.remove('digging');
    scenery.forEach((el) => el.style.removeProperty('transform'));
  });
}

const still = matchMedia('(prefers-reduced-motion: reduce)');
let running: AbortController | null = null;

async function sync() {
  running?.abort();
  running = null;
  if (still.matches) return;
  const mine = (running = new AbortController());
  try {
    const art = await loadArt();
    if (!mine.signal.aborted) start(art, mine.signal);
  } catch {
    document.documentElement.classList.add('dug'); // art failed to load: show the finished shaft
  }
}
still.addEventListener('change', sync);
sync();
