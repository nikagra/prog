// Odtwarza świat wyłącznie na podstawie docs/SPEC.md, niezależnie od rdzenia w Pythonie.
// Czyste funkcje bez zależności, gotowe do użycia w kliencie etapu 1.

export function stage(elapsed, life) {
  if (3 * elapsed < life) return 'alive';
  if (3 * elapsed < 2 * life) return 'fading';
  if (elapsed < life) return 'crumbling';
  return 'gone';
}

export const vividness = (elapsed, life) => Math.max(0, 1 - elapsed / life);

/** Zdarzenia pogrupowane według progu, w kolejności zapisu. */
export function byThreshold(events) {
  const map = new Map();
  for (const e of events) {
    if (!map.has(e.threshold)) map.set(e.threshold, []);
    map.get(e.threshold).push(e);
  }
  return map;
}

/**
 * Stan jednego progu na koniec dnia `day`; null, jeśli jeszcze go nie otwarto.
 * Koszt zależy tylko od liczby zdarzeń progu, więc nadaje się do suwaka czasu.
 */
export function stateAt(life, events, day, onEvent = () => {}) {
  let last = null, taken = null, goneOn = null;
  for (const e of events) {
    if (e.day > day) break;
    if (goneOn === null && last !== null && e.day - last >= life) goneOn = last + life; // starzenie przed zdarzeniami
    const accepted = goneOn === null;
    onEvent(e, accepted);
    if (!accepted) continue;
    if (e.type === 'close') { goneOn = e.day; continue; }
    last = e.day;
    if (e.type === 'take') taken = e.day;
  }
  if (last === null) return null;
  if (goneOn === null && day - last >= life) goneOn = last + life;
  if (goneOn !== null) return { stage: 'gone', gone_on: goneOn, taken: taken !== null };
  return { stage: stage(day - last, life), vividness: vividness(day - last, life), last, taken };
}
