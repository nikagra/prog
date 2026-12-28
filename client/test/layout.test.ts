import { expect, test } from 'vitest';
import { GATE_WIDTH, gateHeight, groundAt, layOut, radiusOf } from '../src/layout';
import { crowd, loadWorld, stateOn } from '../src/world';

const world = loadWorld();
const layout = layOut(world.thresholds);

test('progi jednego gościa stoją obok siebie, każdy ma własny kierunek', () => {
  const runs = world.thresholds.filter((t, i, all) => t.guest !== all[i - 1]?.guest).map((t) => t.guest);
  expect(new Set(runs).size).toBe(runs.length);
  const angles = layout.places.map((p) => p.angle);
  for (let i = 1; i < angles.length; i++) expect(angles[i]).toBeGreaterThan(angles[i - 1]);
  expect(angles.at(-1)).toBeLessThan(2 * Math.PI);
});

test('sąsiednie bramy na kręgu nie nachodzą na siebie, także przy 200 progach', () => {
  for (const w of [world, crowd(world, 200)]) {
    const { inner, places } = layOut(w.thresholds);
    places.forEach((p, i) => {
      // Ostatnia brama sąsiaduje z pierwszą przez pełny obrót.
      const next = i + 1 < places.length ? places[i + 1].angle : places[0].angle + 2 * Math.PI;
      expect((next - p.angle) * inner).toBeGreaterThan(GATE_WIDTH + 0.24); // z nadprożem
    });
  }
});

test('wysokość rośnie logarytmicznie z liczbą elementów', () => {
  expect(gateHeight(180)).toBeGreaterThan(gateHeight(64));
  expect(gateHeight(64) - gateHeight(32)).toBeCloseTo(gateHeight(4) - gateHeight(2));
  expect(gateHeight(180)).toBeGreaterThan(3 * gateHeight(1));
});

test('nieodwiedzany próg z dnia na dzień oddala się, a ziemia pod nim opada', () => {
  const t = world.thresholds.find((x) => x.id === 't04')!; // ostatnia przyjęta wizyta w dniu 3
  let radius = 0;
  for (let day = 3; day < 63; day++) {
    const s = stateOn(t, day)!;
    if (s.stage === 'gone') throw new Error(`za wcześnie: ${day}`);
    const next = radiusOf(layout, s.vividness);
    expect(next).toBeGreaterThan(radius);
    radius = next;
  }
  expect(groundAt(layout, radius)).toBeLessThan(groundAt(layout, layout.inner) - 1);
  expect(stateOn(t, 63)!.stage).toBe('gone');
});

test('miejsce ruiny zależy tylko od identyfikatora i leży za krawędzią świata', () => {
  const shuffled = layOut([...world.thresholds].reverse().map((t) => ({ ...t, guest: 'ktoś' })));
  const n = world.thresholds.length;
  layout.places.forEach((p, i) => {
    expect(shuffled.places[n - 1 - i].ruinAngle).toBe(p.ruinAngle);
    expect(shuffled.places[n - 1 - i].ruinRadius / shuffled.outer).toBeCloseTo(p.ruinRadius / layout.outer, 10);
    expect(p.ruinRadius).toBeGreaterThan(layout.outer);
  });
});
