import './style.css';
import { Camera } from './camera';
import { GATE_WIDTH, groundAt, layOut, radiusOf } from './layout';
import { Renderer, type Look } from './render/renderer';
import { describe, renderCard, renderList } from './ui';
import { crowd, loadWorld, stateOn, vividnessAtEnd } from './world';

// Parametry do sprawdzania: ?day=60 dzień na start, ?n=200 sztuczny tłum, ?fps pomiar klatek.
const params = new URLSearchParams(location.search);
const size = Number(params.get('n'));
const world = size > 0 ? crowd(loadWorld(), Math.min(size, 1000)) : loadWorld();
const { thresholds } = world;
const layout = layOut(thresholds);

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('world');
const slider = $<HTMLInputElement>('slider');
const dayLabel = $('day'), card = $('card'), list = $('list'), whole = $('whole');
const listToggle = $<HTMLButtonElement>('list-toggle');

const camera = new Camera(layout);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const TOUCH = 22; // zapas na palec, w pikselach CSS
const STILL = 6; // tyle palec może drgnąć, zanim stuknięcie stanie się obrotem

let day = 0;
let selected = -1;
let renderer: Renderer | null = null;
let looks: Look[] = [];
let targets: Look[] = [];

function lookOn(index: number): Look {
  const t = thresholds[index];
  const state = stateOn(t, day);
  if (!state) return { vividness: 1, gate: 0, ruin: 0, taken: 0 };
  if (state.stage === 'gone') {
    return { vividness: vividnessAtEnd(t, state.gone_on), gate: 0, ruin: 1, taken: Number(state.taken) };
  }
  return { vividness: state.vividness, gate: 1, ruin: 0, taken: Number(state.taken !== null) };
}

function setDay(next: number) {
  day = Math.min(world.days, Math.max(0, Math.round(next) || 0));
  slider.value = String(day);
  slider.setAttribute('aria-valuetext', `Dzień ${day} z ${world.days}`);
  dayLabel.textContent = `Dzień ${day}`;
  targets = thresholds.map((_, i) => lookOn(i));
  if (!looks.length || calm.matches) looks = targets.map((l) => ({ ...l }));
  if (selected >= 0 && !stateOn(thresholds[selected], day)) selected = -1;
  showCard();
  renderList(list, world, day);
  requestDraw();
}

function select(index: number) {
  selected = index;
  showCard();
  requestDraw();
}

function showCard() {
  const state = selected < 0 ? null : stateOn(thresholds[selected], day);
  renderCard(card, state && describe(thresholds[selected], state, day), () => select(-1));
}

/** Rysuje tylko wtedy, gdy coś się zmienia. */
let frame = 0;
let previous = 0;
const requestDraw = () => {
  if (!frame) frame = requestAnimationFrame(draw);
};

function draw(now: number) {
  frame = 0;
  const step = 1 - Math.exp(-Math.min(0.1, previous ? (now - previous) / 1000 : 0.016) * 9);
  previous = now;
  let moving = false;
  looks.forEach((look, i) => {
    for (const key of ['vividness', 'gate', 'ruin', 'taken'] as const) {
      const rest = targets[i][key] - look[key];
      if (Math.abs(rest) < 0.001) look[key] = targets[i][key];
      else {
        look[key] += rest * step;
        moving = true;
      }
    }
  });
  renderer?.draw(looks, camera, selected, Math.min(devicePixelRatio, 2));
  whole.hidden = camera.whole;
  document.documentElement.dataset.settled = String(!moving);
  if (moving || meter) requestDraw();
  else previous = 0;
  meter?.(now);
}

/** Gdzie stoi próg albo jego ruina; null, gdy nic nie widać. */
function standing(i: number) {
  const look = targets[i], place = layout.places[i];
  if (!look.gate && !look.ruin) return null;
  const angle = look.gate ? place.angle : place.ruinAngle;
  const radius = look.gate ? radiusOf(layout, look.vividness) : place.ruinRadius;
  const height = look.gate ? place.height : 0.6;
  const base: [number, number, number] = [Math.cos(angle) * radius, groundAt(layout, radius), Math.sin(angle) * radius];
  const top: typeof base = [base[0], base[1] + height, base[2]];
  return { angle, base, top, ruin: !look.gate };
}

/** Próg albo ruina najbliżej palca. */
function pick(x: number, y: number): number {
  const m = camera.matrix();
  let best = -1, bestScore = TOUCH;
  targets.forEach((_, i) => {
    const place = standing(i);
    if (!place) return;
    const { angle, base } = place;
    const [bx, by, depth] = camera.project(base, m);
    const [, ty] = camera.project(place.top, m);
    // Połowa widocznej szerokości: brama stojąca bokiem jest wąska.
    const edge = GATE_WIDTH / 2;
    const [ex] = camera.project([base[0] - Math.sin(angle) * edge, base[1], base[2] + Math.cos(angle) * edge], m);
    const dx = Math.max(0, Math.abs(x - bx) - Math.abs(ex - bx));
    const dy = Math.max(0, ty - y, y - by);
    // Przy remisie wygrywa środek bramy, a potem brama bliższa kamery.
    const score = Math.hypot(dx, dy) + Math.abs(x - bx) * 0.05 + depth * 0.001;
    if (score < bestScore) { best = i; bestScore = score; }
  });
  return best;
}

// Tylko dla testów e2e: miejsca progów na ekranie i obrót widoku. Testy sprawdzają zbudowaną wersję, więc to zostaje.
function spots() {
  const m = camera.matrix();
  return targets.flatMap((_, i) => {
    const place = standing(i);
    if (!place) return [];
    const [x, bottom] = camera.project(place.base, m);
    const [topX, top] = camera.project(place.top, m);
    return [{ id: thresholds[i].id, x: (x + topX) / 2, y: (top + bottom) / 2, top, bottom, ruin: place.ruin }];
  });
}
Object.assign(window, { prog: { spots, turn: (yaw: number) => { camera.yaw = yaw; requestDraw(); } } });

// Dotyk: jeden palec obraca, dwa przybliżają i przesuwają, stuknięcie wybiera.
const fingers = new Map<number, { x: number; y: number }>();
let travelled = 0;
const middle = () => {
  const [a, b] = [...fingers.values()];
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, spread: Math.hypot(a.x - b.x, a.y - b.y) };
};
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || e.ctrlKey) return; // menu kontekstowe połyka pointerup
  canvas.setPointerCapture(e.pointerId);
  if (!fingers.size) travelled = 0;
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size > 1) travelled = Infinity;
});
canvas.addEventListener('pointermove', (e) => {
  const finger = fingers.get(e.pointerId);
  if (!finger) return;
  const dx = e.clientX - finger.x, dy = e.clientY - finger.y;
  if (fingers.size === 2) {
    const before = middle();
    finger.x = e.clientX; finger.y = e.clientY;
    const after = middle();
    camera.pan(before.x, before.y, after.x, after.y);
    if (before.spread > 0) camera.zoomBy(after.spread / before.spread, after.x, after.y);
  } else {
    finger.x = e.clientX; finger.y = e.clientY;
    travelled += Math.hypot(dx, dy);
    if (travelled <= STILL) return;
    camera.rotate(dx);
  }
  requestDraw();
});
canvas.addEventListener('pointerup', (e) => {
  if (fingers.delete(e.pointerId) && travelled <= STILL) select(pick(e.clientX, e.clientY));
});
for (const lost of ['pointercancel', 'lostpointercapture'] as const) {
  canvas.addEventListener(lost, (e) => fingers.delete(e.pointerId));
}
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  camera.zoomBy(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), e.clientX, e.clientY);
  requestDraw();
}, { passive: false });
// Safari na iOS przybliża stronę własnym gestem.
document.addEventListener('gesturestart', (e) => e.preventDefault());

whole.addEventListener('click', () => { camera.reset(); requestDraw(); });
slider.addEventListener('input', () => setDay(Number(slider.value)));
listToggle.addEventListener('click', () => {
  const hidden = list.classList.toggle('sr-only');
  listToggle.setAttribute('aria-expanded', String(!hidden));
  listToggle.textContent = hidden ? 'Lista' : 'Świat';
});

function resize() {
  camera.resize(innerWidth, innerHeight, {
    top: document.querySelector('header')!.getBoundingClientRect().bottom,
    bottom: innerHeight - $('time').getBoundingClientRect().top,
  });
  requestDraw();
}

function startRenderer() {
  try {
    renderer = new Renderer(canvas, thresholds, layout);
  } catch (error) {
    console.error(error);
    if (list.classList.contains('sr-only')) listToggle.click(); // bez WebGL2 zostaje lista
  }
}
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); renderer = null; });
canvas.addEventListener('webglcontextrestored', () => { startRenderer(); requestDraw(); });

let meter: ((now: number) => void) | null = null;
if (params.has('fps')) {
  const label = document.body.appendChild(document.createElement('div'));
  label.id = 'fps';
  let since = 0, frames = 0, worst = 0, last = 0;
  meter = (now) => {
    if (last) worst = Math.max(worst, now - last);
    last = now;
    frames++;
    if (!since) { since = now; frames = 0; }
    if (now - since > 1000) {
      label.textContent = `${Math.round((frames * 1000) / (now - since))} kl./s, najdłuższa ${Math.round(worst)} ms`;
      since = now; frames = 0; worst = 0;
    }
  };
}

// Kadr zależy od wysokości paska i suwaka, a w Safari skrypt potrafi ruszyć przed arkuszem stylów.
if (document.readyState !== 'complete') await new Promise((ready) => addEventListener('load', ready, { once: true }));
slider.max = String(world.days);
startRenderer();
setDay(Number(params.get('day')));
resize();
addEventListener('resize', resize);
