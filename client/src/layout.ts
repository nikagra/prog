import type { Threshold } from './world';

/** Szerokość bramy w jednostkach świata. */
export const GATE_WIDTH = 1.3;
/** Szerokość jednego słupa. */
export const GATE_POST = 0.26;
/** Najdalsza ruina, w promieniach krawędzi świata. Kamera musi ją objąć. */
export const RUIN_REACH = 1.13;
const SLOT = 1.7;
const GUEST_GAP = 0.45; // przerwa między gośćmi, w szerokościach miejsca

export interface Place { angle: number; height: number; ruinAngle: number; ruinRadius: number }
export interface Layout { inner: number; outer: number; curve: number; places: Place[] }

/** Wysokość rośnie z logarytmem liczby elementów: furtka dla jednego pliku, brama dla całego kalendarza. */
export const gateHeight = (items: number) => 1.35 + 0.52 * Math.log2(Math.max(1, items));

/** Odległość od środka: używane stoją na kręgu, zużyte na krawędzi świata. To samo liczy `common.glsl`. */
export const radiusOf = (layout: Pick<Layout, 'inner' | 'outer'>, vividness: number) =>
  layout.inner + (layout.outer - layout.inner) * (1 - vividness);

/** Równina jest płaska w kręgu i opada poza nim, więc horyzont jest z każdej strony. To samo liczy `common.glsl`. */
export const groundAt = (layout: Pick<Layout, 'inner' | 'curve'>, radius: number) =>
  -layout.curve * Math.max(0, radius - layout.inner) ** 2;

/** Skrót identyfikatora w [0, 1). Różne `salt` dają niezależne liczby. */
export function hash01(id: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Zakłada, że progi jednego gościa leżą obok siebie na liście. */
export function layOut(thresholds: Threshold[]): Layout {
  let cursor = 0;
  const slots = thresholds.map((t, i) => {
    if (i > 0 && thresholds[i - 1].guest !== t.guest) cursor += GUEST_GAP;
    return cursor++;
  });
  const total = cursor + GUEST_GAP;
  const inner = Math.max(5, (total * SLOT) / (2 * Math.PI));
  const outer = inner * 1.85;
  return {
    inner,
    outer,
    curve: 0.33 / inner,
    places: thresholds.map((t, i) => ({
      angle: (slots[i] / total) * 2 * Math.PI,
      height: gateHeight(t.items),
      // Tylko z identyfikatora: kierunek dawnego progu zdradzałby gościa.
      ruinAngle: hash01(t.id, 1) * 2 * Math.PI,
      ruinRadius: outer * (RUIN_REACH - 0.08 * hash01(t.id, 2)),
    })),
  };
}
