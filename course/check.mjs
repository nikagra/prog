// Sprawdza, czy kod pokazany w lekcjach jest dosłownie taki jak w Progu.
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const shaders = '../client/src/render/shaders/';
const sources = { vert: 'sky.vert', main: 'sky.frag', hash: 'common.glsl', dusk: 'common.glsl', dither: 'common.glsl' };
const lesson = read('01-sky.html');

let failed = 0;
for (const [key, file] of Object.entries(sources)) {
  const snippet = lesson.match(new RegExp(`^${key}: \`([^\`]*)\``, 'm'))?.[1];
  const ok = Boolean(snippet) && read(shaders + file).includes(snippet);
  if (!ok) failed++;
  console.log(`${ok ? 'ok' : 'ROZJAZD'}  ${key}  ${file}`);
}
process.exit(failed ? 1 : 0);
