import { GATE_POST as POST, GATE_WIDTH, hash01, type Layout } from '../layout';
import type { Threshold } from '../world';

export const STONE_FLOATS = 20;
export const MARK_FLOATS = 6;

const DEPTH = 0.34;
const LINTEL = 0.3;

/** Sześcian o boku 1: pozycja i normalna, 36 wierzchołków. */
export function cube(): Float32Array {
  const out: number[] = [];
  for (let axis = 0; axis < 3; axis++) {
    for (const side of [-1, 1]) {
      const u = (axis + 1) % 3, v = (axis + 2) % 3;
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
        const p = [0, 0, 0], n = [0, 0, 0];
        p[axis] = side / 2; p[u] = a / 2; p[v] = b / 2; n[axis] = side;
        out.push(...p, ...n);
      }
    }
  }
  return new Float32Array(out);
}

/** Kratka kwadratu jako trójkąty; `map` ustala współrzędne z zakresu 0..1. */
export function grid(columns: number, rows: number, map: (u: number, v: number) => [number, number]): Float32Array {
  const out: number[] = [];
  for (let i = 0; i < columns; i++) {
    for (let j = 0; j < rows; j++) {
      const at = (a: number, b: number) => map((i + a) / columns, (j + b) / rows);
      out.push(...at(0, 0), ...at(1, 0), ...at(1, 1), ...at(0, 0), ...at(1, 1), ...at(0, 1));
    }
  }
  return new Float32Array(out);
}

export function ground(layout: Layout): Float32Array {
  // Gęściej przy kręgu; ostatni pierścień ginie we mgle.
  return grid(96, 40, (u, v) => [u * 2 * Math.PI, layout.outer * 2.4 * v ** 1.2]);
}

/** Kamienie wszystkich bram i ruin. Jeden słup nigdy nie spada, żeby do końca było widać wysokość. */
export function stones(thresholds: Threshold[], layout: Layout): Float32Array {
  const out: number[] = [];
  thresholds.forEach((t, gate) => {
    let salt = 10;
    const random = () => hash01(t.id, salt++);
    const wobble = (size: number) => (random() - 0.5) * size;
    const height = layout.places[gate].height;
    const side = (GATE_WIDTH - POST) / 2;

    const add = (center: number[], size: number[], fallAt = 0, ruin = 0) => {
      // Spadające kamienie lądują po stronie słupa, który się kruszy.
      const fall = [side + wobble(1.3), Math.min(...size) * 0.42, wobble(1.5)];
      // Upadek mieści się między dwoma dniami, więc w żadnym dniu kamień nie wisi w powietrzu.
      const dawn = fallAt ? (Math.floor(fallAt * t.life + 1e-6) + 0.9) / t.life : 0;
      out.push(...center, gate, ...size, ruin,
        wobble(0.03), wobble(0.05), wobble(0.03), random(),
        ...fall, dawn, wobble(1.2), wobble(3), wobble(1.2), 0.8 / t.life);
    };

    add([0, 0.05, 0], [GATE_WIDTH + 0.2, 0.1, DEPTH + 0.3]);
    const count = Math.max(2, Math.round((height - LINTEL) / 0.62));
    const block = (height - LINTEL) / count;
    for (let i = 0; i < count; i++) {
      const y = block * (i + 0.5);
      add([-side, y, 0], [POST + wobble(0.04), block * 0.985, DEPTH + wobble(0.04)]);
      add([side, y, 0], [POST + wobble(0.04), block * 0.985, DEPTH + wobble(0.04)], 0.06 + 0.17 * ((i + 1) / count));
    }
    const third = (GATE_WIDTH + 0.24) / 3;
    const top = height - LINTEL / 2;
    add([third, top, 0], [third * 0.985, LINTEL, DEPTH + 0.1], 1 / 3); // pierwszy dzień kruszenia
    add([0, top, 0], [third * 0.985, LINTEL * 1.12, DEPTH + 0.12], 0.28);
    add([-third, top, 0], [third * 0.985, LINTEL, DEPTH + 0.1]);

    for (let i = 0; i < 9; i++) {
      const size = 0.24 + 0.26 * random();
      const a = random() * 2 * Math.PI, r = i < 6 ? 0.2 + 0.5 * random() : 0.25 * random();
      add([Math.cos(a) * r, i < 6 ? size * 0.3 : size * 0.8, Math.sin(a) * r],
        [size * 1.25, size * 0.75, size], 0, 1);
      out.splice(out.length - STONE_FLOATS + 8, 3, wobble(0.45), wobble(3), wobble(0.45)); // obrót
    }
  });
  return new Float32Array(out);
}

/** Płaskie znaki: światło, cień, ślady stóp, poświata, zaznaczenie, cień ruiny. Numery rodzajów opisuje `decal.vert`. */
export function marks(count: number): Float32Array {
  const out: number[] = [];
  for (let gate = 0; gate < count; gate++) {
    out.push(gate, 1, 0, 0, 1.25, 0.65);
    out.push(gate, 6, 0, 0, 1.2, 1.1);
    out.push(gate, 0, 0, -0.7, 2.5, 2.5);
    for (const kind of [2, 3]) {
      for (let step = 0; step < 6; step++) {
        out.push(gate, kind, step % 2 ? 0.2 : -0.2, 0.75 + step * 0.52, 0.11, 0.21);
      }
    }
    out.push(gate, 4, 0, 0, 1.9, 1.2);
    out.push(gate, 5, 0, 0, 1.15, 1.15);
  }
  return new Float32Array(out);
}
