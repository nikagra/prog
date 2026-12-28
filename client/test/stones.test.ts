import { expect, test } from 'vitest';
import { layOut } from '../src/layout';
import { STONE_FLOATS, stones } from '../src/render/geometry';
import { loadWorld } from '../src/world';

const sample = loadWorld().thresholds[0];

/** Jak daleko spadł każdy kruchy kamień, tak samo jak w stone.vert: 0 stoi, 1 leży. */
function falls(life: number, elapsed: number): number[] {
  const one = [{ ...sample, life }];
  const data = stones(one, layOut(one));
  const out: number[] = [];
  for (let i = 0; i < data.length; i += STONE_FLOATS) {
    const start = data[i + 15], span = data[i + 19];
    if (start > 0) out.push(Math.min(1, Math.max(0, (start - (1 - elapsed / life)) / span)));
  }
  return out;
}

test.each([14, 30, 60])('życie %i dni: kruszenie zaczyna się dokładnie z etapem crumbling', (life) => {
  for (let elapsed = 0; elapsed < life; elapsed++) {
    const fallen = falls(life, elapsed);
    expect(fallen.length).toBeGreaterThan(0);
    expect(fallen.every((t) => t === 0 || t === 1), `kamień w powietrzu, dzień ${elapsed}`).toBe(true);
    expect(fallen.some((t) => t === 1), `dzień ${elapsed}`).toBe(3 * elapsed >= 2 * life);
  }
});
