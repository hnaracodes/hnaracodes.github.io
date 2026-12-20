import { advance, layout, reach, START, type Point, type State } from '../lib/pendulum';

const NUDGE = 0.001; // radians between the two pendulums
const COLORS = ['#f08be0', '#55e0c8'];
const TRAIL = 420;
const STEP_MS = 1000 / 240;

function setUp(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const readout = root.querySelector<HTMLElement>('[data-gap]')!;
  const resting = readout.textContent!;
  const nudged = (s: State): State => [s[0] + NUDGE, s[1], s[2], s[3]];

  let pair: State[] = [nudged(START), START];
  let trails: Point[][] = [[], []];
  let running = false;
  let visible = false;
  let dragging = false;
  let size = 0;
  let frame = 0;
  let last = 0;
  let owed = 0;
  let nextReadout = 0;

  function draw() {
    ctx.clearRect(0, 0, size, size);
    trails.forEach((trail, n) => {
      ctx.strokeStyle = COLORS[n];
      ctx.lineWidth = 2;
      for (let i = 1; i < trail.length; i++) {
        ctx.globalAlpha = (i / trail.length) * 0.75;
        ctx.beginPath();
        ctx.moveTo(trail[i - 1].x * size, trail[i - 1].y * size);
        ctx.lineTo(trail[i].x * size, trail[i].y * size);
        ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
    const ball = (p: Point, r: number, color: string) => {
      ctx.fillStyle = '#1b1526';
      ctx.fillRect(Math.round(p.x - r - 3), Math.round(p.y - r - 3), 2 * r + 6, 2 * r + 6);
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(p.x - r), Math.round(p.y - r), 2 * r, 2 * r);
    };
    pair.forEach((s, n) => {
      const { pivot, mid, tip } = layout(s, size);
      ctx.strokeStyle = COLORS[n];
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(pivot.x, pivot.y);
      ctx.lineTo(mid.x, mid.y);
      ctx.lineTo(tip.x, tip.y);
      ctx.stroke();
      ball(mid, 5, COLORS[n]);
      ball(tip, 9, COLORS[n]);
    });
    ball({ x: size / 2, y: size / 2 }, 4, '#c6ccf5');
  }

  function showGap() {
    const d = pair[0][1] - pair[1][1];
    const degrees = Math.round(Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * (180 / Math.PI));
    readout.textContent = `They started 0.06° apart. Now it's ${degrees}°.`;
  }

  function tick(time: number) {
    frame = 0;
    if (!running || !visible) return;
    owed += Math.min(time - last, 50);
    last = time;
    const whole = Math.floor(owed / STEP_MS) * STEP_MS;
    owed -= whole;
    pair = pair.map((s) => advance(s, whole));
    pair.forEach((s, n) => {
      const { tip } = layout(s, 1);
      trails[n].push(tip);
      if (trails[n].length > TRAIL) trails[n].shift();
    });
    if (time >= nextReadout) {
      showGap();
      nextReadout = time + 250;
    }
    draw();
    frame = requestAnimationFrame(tick);
  }

  function resume() {
    if (frame || !running || !visible) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function hold(pose: State) {
    running = false;
    cancelAnimationFrame(frame);
    frame = 0;
    owed = 0;
    trails = [[], []];
    pair = [nudged(pose), pose];
    readout.textContent = resting;
    draw();
  }
  function drop() {
    if (running) hold(START);
    running = true;
    nextReadout = 0;
    resume();
  }

  const at = (e: { clientX: number; clientY: number }): Point => {
    const box = canvas.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };
  const onBall = (p: Point) => {
    const { mid, tip } = layout(pair[1], size);
    return [mid, tip].some((b) => Math.hypot(b.x - p.x, b.y - p.y) < 34);
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !onBall(at(e))) return;
    dragging = true;
    canvas.setPointerCapture(e.pointerId);
    hold([pair[1][0], pair[1][1], 0, 0]);
    root.classList.add('grabbing');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (dragging) hold(reach(at(e), size, pair[1]));
  });
  const release = () => {
    if (!dragging) return;
    dragging = false;
    root.classList.remove('grabbing');
    running = true;
    nextReadout = 0;
    resume();
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  // Only a touch that lands on a ball stops the page from scrolling.
  canvas.addEventListener('touchstart', (e) => { if (onBall(at(e.touches[0]))) e.preventDefault(); }, { passive: false });

  root.querySelector('[data-drop]')!.addEventListener('click', drop);
  root.querySelector('[data-reset]')!.addEventListener('click', () => hold(START));

  new ResizeObserver(() => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    size = canvas.clientWidth;
    canvas.width = canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    resume();
  }).observe(canvas);
}

document.querySelectorAll<HTMLElement>('[data-pendulum]').forEach(setUp);
