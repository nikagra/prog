import worldData from '../../data/world.json';
import eventsText from '../../data/events.jsonl?raw';
import { byThreshold, stateAt } from '../../reference/replay.mjs';

export type Stage = 'alive' | 'fading' | 'crumbling' | 'gone';
export interface LivingState { stage: Exclude<Stage, 'gone'>; vividness: number; last: number; taken: number | null }
export interface GoneState { stage: 'gone'; gone_on: number; taken: boolean }
export type State = LivingState | GoneState;

export interface WorldEvent { day: number; type: 'open' | 'cross' | 'take' | 'close'; threshold: string; ok: boolean }

export interface Threshold {
  id: string;
  guest: string;
  guestName: string;
  thingName: string;
  items: number;
  opened: number;
  life: number;
  events: WorldEvent[];
}

export interface World { days: number; thresholds: Threshold[] }

export function loadWorld(): World {
  const events: WorldEvent[] = eventsText.trim().split('\n').map((line) => JSON.parse(line));
  const groups: Map<string, WorldEvent[]> = byThreshold(events);
  const guests = new Map(worldData.guests.map((g) => [g.id, g]));
  const things = new Map(worldData.things.map((t) => [t.id, t]));
  const guestOrder = [...guests.keys()];
  const thresholds = worldData.thresholds.map((t) => ({
    id: t.id,
    guest: t.guest,
    guestName: guests.get(t.guest)!.name,
    thingName: things.get(t.thing)!.name,
    items: things.get(t.thing)!.items,
    opened: t.opened,
    life: t.life,
    events: groups.get(t.id) ?? [],
  }));
  thresholds.sort((a, b) => guestOrder.indexOf(a.guest) - guestOrder.indexOf(b.guest));
  return { days: worldData.days, thresholds };
}

/** Sztuczny tłum do pomiaru płynności: te same dzieje pod nowymi identyfikatorami. */
export function crowd(world: World, count: number): World {
  const copies = Array.from({ length: count }, (_, i) => {
    const source = world.thresholds[i % world.thresholds.length];
    const round = Math.floor(i / world.thresholds.length);
    return { ...source, id: `${source.id}-${round}`, guest: `${source.guest}-${round}` };
  });
  return { ...world, thresholds: copies };
}

export function stateOn(t: Threshold, day: number): State | null {
  return stateAt(t.life, t.events, day) as State | null;
}

/** Blask, z jakim próg znikł: 0 ze starości, więcej, gdy zamknął go właściciel. */
export function vividnessAtEnd(t: Threshold, goneOn: number): number {
  const unclosed = stateOn({ ...t, events: t.events.filter((e) => e.type !== 'close') }, goneOn);
  return !unclosed || unclosed.stage === 'gone' ? 0 : unclosed.vividness;
}
