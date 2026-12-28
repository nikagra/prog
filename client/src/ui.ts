import { stateOn, type State, type Threshold, type World } from './world';

const plural = new Intl.PluralRules('pl');
const count = (n: number, one: string, few: string, many: string) =>
  `${n} ${{ one, few }[plural.select(n) as 'one' | 'few'] ?? many}`;
const elements = (n: number) => count(n, 'element', 'elementy', 'elementów');
const ago = (n: number) => (n === 0 ? 'dziś' : `${count(n, 'dzień', 'dni', 'dni')} temu`);

const STAGES = { alive: 'używany', fading: 'przykurzony', crumbling: 'kruszy się' } as const;

type Row = [label: string, value: string];
export interface Description { title: string; subtitle: string; rows: Row[] }

/** Wspólny opis dla karty i listy, żeby obie mówiły to samo. */
export function describe(t: Threshold, state: State, day: number): Description {
  if (state.stage === 'gone') {
    // Ruina nie zdradza gościa ani rzeczy.
    return {
      title: 'Ruina',
      subtitle: 'Nie wiadomo już, czyj był ten próg.',
      rows: [['Znikł', `dzień ${state.gone_on}`], ['Wyniesiono', state.taken ? 'tak' : 'nie']],
    };
  }
  // Gość mógł przyjść już w dniu otwarcia, więc sama data nie wystarczy.
  const visited = t.events.some((e) => e.ok && e.type !== 'open' && e.type !== 'close' && e.day === state.last);
  const opening = visited ? '' : ', otwarcie progu';
  const rows: Row[] = [
    ['Stan', STAGES[state.stage]],
    ['Ostatnie przekroczenie', `dzień ${state.last} (${ago(day - state.last)}${opening})`],
    ['Zniknie', `dzień ${state.last + t.life}, jeśli nikt nie wróci`],
  ];
  if (state.taken !== null) rows.push(['Wyniesiono', `dzień ${state.taken}`]);
  return { title: t.guestName, subtitle: `${t.thingName}, ${elements(t.items)}`, rows };
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', ...children: Node[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  node.append(...children);
  return node;
}

export function renderCard(card: HTMLElement, description: Description | null, onClose: () => void) {
  card.hidden = !description;
  if (!description) {
    card.replaceChildren();
    return;
  }
  const facts = element('dl');
  for (const [label, value] of description.rows) facts.append(element('div', '', element('dt', label), element('dd', value)));
  const close = element('button', '×');
  close.type = 'button';
  close.setAttribute('aria-label', 'Zamknij kartę');
  close.addEventListener('click', onClose);
  card.replaceChildren(element('h2', description.title), element('p', description.subtitle), facts, close);
}

export function renderList(list: HTMLElement, world: World, day: number) {
  const living = element('ul'), ruins = element('ul');
  for (const t of world.thresholds) {
    const state = stateOn(t, day);
    if (!state) continue;
    const { title, subtitle, rows } = describe(t, state, day);
    const gone = state.stage === 'gone';
    const item = element('li', '',
      element('strong', gone ? title : `${title} · ${subtitle}`),
      element('span', rows.map(([label, value]) => `${label}: ${value}`).join(' · ')));
    (gone ? ruins : living).append(item);
  }
  // Kolejność ruin też nie może zdradzać gościa.
  ruins.replaceChildren(...[...ruins.children].sort((a, b) => a.textContent!.localeCompare(b.textContent!, 'pl', { numeric: true })));
  list.replaceChildren(
    element('h2', `Progi (${living.children.length})`), living,
    element('h2', `Ruiny (${ruins.children.length})`), ruins);
}
