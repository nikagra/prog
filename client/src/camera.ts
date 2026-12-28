import { groundAt, RUIN_REACH, type Layout } from './layout';

type Vec3 = [number, number, number];
export interface Insets { top: number; bottom: number }

const PITCH = (35 * Math.PI) / 180;
const FOV = (32 * Math.PI) / 180;
const MAX_ZOOM = 6;

/** Kamera krąży wokół świata pod stałym kątem 35°. Wszystkie piksele to piksele CSS. */
export class Camera {
  yaw = 0.5;
  zoom = 1;
  width = 1;
  height = 1;
  private target: [number, number] = [0, 0];
  private distance = 50;
  private shift = 0;

  constructor(private layout: Layout) {}

  resize(width: number, height: number, insets: Insets) {
    this.width = width;
    this.height = height;
    this.fit(insets);
  }

  /** Najmniejsza odległość, z której mieści się krawędź świata, niezależnie od obrotu. */
  private fit(insets: Insets) {
    const { zoom, target, yaw } = this;
    this.zoom = 1;
    this.target = [0, 0];
    this.yaw = 0;
    this.shift = 0;
    // Najwyżej na ekranie bywa brama w połowie drogi, zanim ziemia mocniej opadnie, więc liczy się kilka promieni.
    const { inner, outer } = this.layout;
    const radii = [0, 0.2, 0.4, 0.6, 0.8, 1].map((k) => inner + (outer * RUIN_REACH - inner) * k);
    const tallest = Math.max(...this.layout.places.map((p) => p.height));
    const room = this.height - insets.top - insets.bottom;
    // W bardzo niskim oknie świat się nie zmieści, więc szukanie ma kres.
    for (this.distance = this.layout.outer * 1.5; this.distance < this.layout.outer * 20; this.distance *= 1.02) {
      let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * 2 * Math.PI;
        for (const [r, h] of radii.flatMap((r) => [[r, 0], [r, tallest]])) {
          const p = this.project([Math.cos(a) * r, groundAt(this.layout, r) + h, Math.sin(a) * r]);
          left = Math.min(left, p[0]); right = Math.max(right, p[0]);
          top = Math.min(top, p[1]); bottom = Math.max(bottom, p[1]);
        }
      }
      if (left >= 0 && right <= this.width && bottom - top <= room) {
        // Wolne miejsce zostaje głównie na dole, gdzie na telefonie otwiera się karta progu.
        this.shift = insets.top + (room - (bottom - top)) * 0.25 - top;
        break;
      }
    }
    this.zoom = zoom;
    this.target = target;
    this.yaw = yaw;
  }

  private basis() {
    const cp = Math.cos(PITCH), sp = Math.sin(PITCH);
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    const forward: Vec3 = [-sy * cp, -sp, -cy * cp];
    const right: Vec3 = [cy, 0, -sy];
    const up: Vec3 = [-sy * sp, cp, -cy * sp];
    const d = this.distance / this.zoom;
    const eye: Vec3 = [this.target[0] - forward[0] * d, -forward[1] * d, this.target[1] - forward[2] * d];
    return { forward, right, up, eye };
  }

  /** Macierz widoku i rzutu, kolumnami, z przesunięciem robiącym miejsce na suwak. */
  matrix(): Float32Array {
    const { forward: f, right: r, up: u, eye: e } = this.basis();
    const s = 1 / Math.tan(FOV / 2);
    const sx = s / (this.width / this.height);
    const near = 0.5, far = this.distance + this.layout.outer * 4;
    const a = (far + near) / (far - near), b = (-2 * far * near) / (far - near);
    const dot = (v: Vec3) => v[0] * e[0] + v[1] * e[1] + v[2] * e[2];
    const lift = (-2 * this.shift) / this.height;
    const m = new Float32Array(16);
    for (let c = 0; c < 3; c++) {
      m[c * 4] = r[c] * sx;
      m[c * 4 + 1] = u[c] * s + f[c] * lift;
      m[c * 4 + 2] = f[c] * a;
      m[c * 4 + 3] = f[c];
    }
    m[12] = -dot(r) * sx;
    m[13] = -dot(u) * s - dot(f) * lift;
    m[14] = -dot(f) * a + b;
    m[15] = -dot(f);
    return m;
  }

  /** Punkt świata na ekranie; trzecia liczba to odległość od kamery. */
  project([x, y, z]: Vec3, m = this.matrix()): Vec3 {
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    const cx = (m[0] * x + m[4] * y + m[8] * z + m[12]) / w;
    const cy = (m[1] * x + m[5] * y + m[9] * z + m[13]) / w;
    return [((cx + 1) / 2) * this.width, ((1 - cy) / 2) * this.height, w];
  }

  /** Punkt płaskiej ziemi pod palcem. */
  private groundUnder(px: number, py: number): [number, number] {
    const { forward: f, right: r, up: u, eye: e } = this.basis();
    const t = Math.tan(FOV / 2);
    const x = ((px / this.width) * 2 - 1) * t * (this.width / this.height);
    const y = (1 - ((py - this.shift) / this.height) * 2) * t;
    const d = [0, 1, 2].map((i) => f[i] + r[i] * x + u[i] * y);
    const k = -e[1] / Math.min(d[1], -0.05);
    return [e[0] + d[0] * k, e[2] + d[2] * k];
  }

  /** Przybliża tak, żeby miejsce pod palcami zostało na miejscu. */
  zoomBy(factor: number, px: number, py: number) {
    const before = this.groundUnder(px, py);
    this.zoom = Math.min(MAX_ZOOM * Math.max(1, this.layout.inner / 8), Math.max(1, this.zoom * factor));
    const after = this.groundUnder(px, py);
    this.moveTarget(before[0] - after[0], before[1] - after[1]);
  }

  /** Przesuwa świat razem z palcami. */
  pan(fromX: number, fromY: number, toX: number, toY: number) {
    const a = this.groundUnder(fromX, fromY);
    const b = this.groundUnder(toX, toY);
    this.moveTarget(a[0] - b[0], a[1] - b[1]);
  }

  private moveTarget(dx: number, dz: number) {
    if (this.whole) {
      this.target = [0, 0];
      return;
    }
    let [x, z] = [this.target[0] + dx, this.target[1] + dz];
    const far = Math.hypot(x, z) / this.layout.outer;
    if (far > 1) { x /= far; z /= far; }
    this.target = [x, z];
  }

  /** Czy widać cały świat, bez przybliżenia. */
  get whole() {
    return this.zoom <= 1.001;
  }

  rotate(dx: number) {
    this.yaw -= (dx / Math.min(this.width, 900)) * Math.PI / this.zoom ** 0.5;
  }

  reset() {
    this.zoom = 1;
    this.target = [0, 0];
  }
}
