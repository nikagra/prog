import { expect, test } from 'vitest';
import expected from '../../data/expected_states.json';
import { crowd, loadWorld, stateOn, vividnessAtEnd } from '../src/world';

const world = loadWorld();

test('stany w kliencie zgadzają się z wzorcem dla każdego zapisanego dnia', () => {
  let compared = 0;
  for (const [day, want] of Object.entries(expected)) {
    const got: Record<string, unknown> = {};
    for (const t of world.thresholds) {
      const s = stateOn(t, Number(day));
      if (s) got[t.id] = s.stage === 'gone' ? s : { ...s, vividness: Math.round(s.vividness * 1e4) / 1e4 };
    }
    expect(got, `dzień ${day}`).toEqual(want);
    compared += Object.keys(want).length;
  }
  expect(compared).toBe(436);
});

test('próg zamknięty przez właściciela znika z blaskiem, a zapomniany bez', () => {
  const byId = (id: string) => world.thresholds.find((t) => t.id === id)!;
  expect(vividnessAtEnd(byId('t10'), 50)).toBeGreaterThan(0.5);
  expect(vividnessAtEnd(byId('t04'), 63)).toBe(0);
});

test('sztuczny tłum ma własne identyfikatory', () => {
  const many = crowd(world, 200);
  expect(new Set(many.thresholds.map((t) => t.id)).size).toBe(200);
});
