// Porównuje replay.mjs z danymi wzorcowymi z rdzenia w Pythonie.
//
//   node reference/check.mjs

import { readFile } from 'node:fs/promises';
import { deepStrictEqual, strictEqual } from 'node:assert';
import { byThreshold, stateAt } from './replay.mjs';

const load = (name) => readFile(new URL(`../data/${name}`, import.meta.url), 'utf8');
const world = JSON.parse(await load('world.json'));
const events = (await load('events.jsonl')).trim().split('\n').map((line) => JSON.parse(line));
const expected = JSON.parse(await load('expected_states.json'));
const groups = byThreshold(events);

let states = 0;
for (const [day, want] of Object.entries(expected)) {
  const got = {};
  for (const t of world.thresholds) {
    const s = stateAt(t.life, groups.get(t.id), Number(day));
    if (s?.vividness !== undefined) s.vividness = Math.round(s.vividness * 1e4) / 1e4;
    if (s) got[t.id] = s;
  }
  deepStrictEqual(got, want, `dzień ${day}`);
  states += Object.keys(want).length;
}
for (const t of world.thresholds) {
  stateAt(t.life, groups.get(t.id), world.days, (e, accepted) =>
    strictEqual(accepted, e.ok, `${t.id}, dzień ${e.day}`));
}
console.log(`zgodne: ${states} stanów w ${Object.keys(expected).length} dniach i ${events.length} zdarzeń`);
