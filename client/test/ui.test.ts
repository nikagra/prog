import { expect, test } from 'vitest';
import { describe as describeThreshold } from '../src/ui';
import { loadWorld, stateOn } from '../src/world';

const world = loadWorld();
const names = world.thresholds.flatMap((t) => [t.guestName, t.thingName]);

test('opis każdego progu w każdym dniu zgadza się ze stanem, a ruina nikogo nie zdradza', () => {
  for (const t of world.thresholds) {
    for (let day = t.opened; day <= world.days; day++) {
      const state = stateOn(t, day)!;
      const text = describeThreshold(t, state, day);
      const rows = Object.fromEntries(text.rows);
      if (state.stage === 'gone') {
        const all = JSON.stringify(text);
        for (const name of names) expect(all).not.toContain(name);
        expect(rows).toEqual({ Znikł: `dzień ${state.gone_on}`, Wyniesiono: state.taken ? 'tak' : 'nie' });
      } else {
        expect(text.title).toBe(t.guestName);
        expect(text.subtitle).toContain(t.thingName);
        expect(rows['Ostatnie przekroczenie']).toMatch(new RegExp(`^dzień ${state.last} `));
        expect(rows['Zniknie']).toMatch(new RegExp(`^dzień ${state.last + t.life},`));
        expect(rows['Wyniesiono']).toBe(state.taken === null ? undefined : `dzień ${state.taken}`);
      }
    }
  }
});

test('wizyta w dniu otwarcia to nie to samo co samo otwarcie', () => {
  const last = (id: string) => {
    const t = world.thresholds.find((x) => x.id === id)!;
    return Object.fromEntries(describeThreshold(t, stateOn(t, 40)!, 40).rows)['Ostatnie przekroczenie'];
  };
  expect(last('t08')).toBe('dzień 30 (10 dni temu)');
  expect(last('t11')).toBe('dzień 30 (10 dni temu, otwarcie progu)');
});
