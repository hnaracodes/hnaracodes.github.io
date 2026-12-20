// The page ships with the shaft already dug. This covers the part you haven't
// reached with blocks that match the ground around them, then breaks them.
import { crackStage, minerY } from '../lib/dig';

const ART = ['dirt', 'stone', 'cavern', 'stone-edge', 'cavern-edge', 'ember-edge', 'grass', 'cracks', 'miner', 'pickaxe'] as const;
type ArtName = (typeof ART)[number];
const DEBRIS: Record<string, string[]> = {
  dirt: ['#5a3826', '#7d5238', '#8f6244'],
  stone: ['#454953', '#646a75', '#777e8a'],
  cavern: ['#2d2645', '#483e6c', '#55c7d1'],
};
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
    chips = [];
    request();
  }

  // Blocks in a row give way one at a time, the last one exactly at the row's end.
  const breakPoint = (row: number, col: number) => 0.55 + 0.45 * (((row * 7 + col * 3) % view.cols) / Math.max(1, view.cols - 1));
  const stage = (row: number, col: number, depth: number) =>
    depth >= view.depth ? 3 : crackStage(row * view.block, depth, view.block * breakPoint(row, col)); // the last row can be a partial one
  const layerAt = (y: number) => layers.reduce((a, l) => (l.top <= y ? l : a), layers[0]);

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

  function drawBlocks(depth: number, top: number) {
    const { block, cols, ground, h, w, left } = view;
    const end = ground + view.depth;
    const first = Math.max(Math.floor(depth / block), Math.floor((top - ground) / block), 0);
    const last = Math.min(Math.ceil((top + h - ground) / block), Math.ceil(view.depth / block));
    const standing: { x: number; y: number; stage: number }[] = [];

    ctx.save();
    ctx.beginPath();
    for (let row = first; row < last; row++) {
      for (let col = 0; col < cols; col++) {
        const s = stage(row, col, depth);
        if (s === 3) continue;
        const x = col * block;
        const y = ground + row * block;
        const rise = row === 0 ? GRASS_RISE : 0;
        ctx.rect(x, y - rise, block, Math.min(block, end - y) + rise);
        if (s > 0) standing.push({ x, y, stage: s });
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
    ctx.restore();

    for (const b of standing) ctx.drawImage(art.cracks, (b.stage - 1) * 16, 0, 16, 16, b.x, b.y, block, block);
  }

  function drawMiner(depth: number) {
    const { zoom, w } = view;
    const x = Math.round(Math.max(2, Math.min(w / 2 - 7 * zoom, w - 24.5 * zoom))); // keep the pickaxe inside the shaft
    const y = Math.round(feet - 22 * zoom);
    const working = depth > 0 && depth < view.depth;
    const swing = working ? 0.5 - 0.5 * Math.cos((depth / view.block) * Math.PI * 2) : 0;
    ctx.drawImage(art.miner, x, y, 14 * zoom, 22 * zoom);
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
    const { ground, block, dpr, h, shaftTop, floor } = view;
    const depth = minerY({ scrollY, viewportH: h, shaftTop: ground, shaftH: view.depth });
    const target = depth >= view.depth ? floor : ground + Math.floor(depth / block) * block;

    if (Number.isNaN(feet) || Math.abs(target - feet) > h) feet = target;
    else feet += (target - feet) * (1 - Math.exp(-dt * 20));
    if (Math.abs(target - feet) < 0.5) feet = target;

    if (depth > lastDepth && depth - lastDepth < h * 0.8) burst(lastDepth, depth);
    lastDepth = depth;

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
    if (chips.length || feet !== target) request();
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
  resized.observe(world);
  addEventListener('resize', measure, { signal });
  addEventListener('scroll', onScroll, { signal, passive: true });
  measure();

  signal.addEventListener('abort', () => {
    resized.disconnect();
    cancelAnimationFrame(frame);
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
