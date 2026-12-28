import { expect, test } from 'vitest';
import { gateHeight, groundAt, layOut, radiusOf } from '../src/layout';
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
    for (let i = 1; i < places.length; i++) {
      expect((places[i].angle - places[i - 1].angle) * inner).toBeGreaterThan(1.5);
    }
  }
});

test('wysokość rośnie logarytmicznie z liczbą elementów', () => {
  expect(gateHeight(180)).toBeGreaterThan(gateHeight(64));
  expect(gateHeight(64) - gateHeight(32)).toBeCloseTo(gateHeight(4) - gateHeight(2));
  expect(gateHeight(180)).toBeGreaterThan(3 * gateHeight(1));
});

test('nieodwiedzany próg z dnia na dzień oddala się i opada za horyzont', () => {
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
    expect(p.ruinRadius).toBeGreaterThan(layout.outer);
  });
});
