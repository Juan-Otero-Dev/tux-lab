import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { coachJs, LESSONS } from '../src/js-coach.js';
import { readJs } from '../src/read-js.js';

const rules = text => coachJs(text).map(t => t.rule);

const GOOD = String.raw`// a == b in a comment
import { a } from './a.js';
const text = "if (a = b) { var x == 1", half = 10 / 2 / 5, find = /[/"'(]+\/==/gi;
let n = 0, big = 1_000n, x = a?.b ?? .5;
const nest = ${'`'}one ${'${'}[1, 2].map(i => ${'`'}<b>${'${'}{ i }.i}</b>${'`'}).join('')} two } == ${'`'};
if (n === 1 && x == null) n = 2;
while ((m = find.exec(text))) n++;
if (list.some(i => { const y = i; return y; })) n = 3;
for (const k of [1]) { if (Number.isNaN(k)) continue; }
button.addEventListener('click', go);
button.addEventListener('click', () => go());
button.addEventListener('input', debounce(go, 200));
button.onclick = go;
thing.var = 1; const o = { var: 1, catch: 2 }; o.catch;
function none() {
  return
}
function early(a) {
  if (!a) return
  a.b = 1
  const b = 1;
  return b;
}
try { go(); } catch (error) { console.error(error); }
try { go(); } catch { /* old browsers don't have it */ }
box.innerHTML = '<b>Hi</b>' +
  '<i>there</i>';
box.innerHTML = '';
box.textContent = name;
class A { #secret = 1; get() { return this.#secret; } }`;

test('good code gets no tips', () => assert.deepEqual(coachJs(GOOD), []));

test('each lesson is found', () => {
  const cases = {
    'js-unfinished': 'const a = "hello\nconst b = 1',
    'js-bracket-open': 'function go() { if (a) { b(); }',
    'js-bracket-extra': 'go(); }',
    'js-one-equals': 'if (a = 1) go();',
    'js-not-a-number': 'if (a === NaN) go();',
    'js-called-too-soon': "button.addEventListener('click', go());",
    'js-lonely-return': 'function f() {\n  return\n  { a: 1 };\n}',
    'js-hidden-error': 'try { go(); } catch (e) {}',
    'js-html-from-text': 'box.innerHTML = "<b>" + name + "</b>";',
    'js-eval': 'eval(text);',
    'js-two-equals': 'if (a == 1) go();',
    'js-var': 'var a = 1;',
  };
  assert.deepEqual(Object.keys(cases), Object.keys(LESSONS));
  for (const [rule, text] of Object.entries(cases)) assert.deepEqual(rules(text), [rule], text);
});

test('one missing bracket gives one tip, at the right place', () => {
  const text = 'function go() {\n  if (a {\n    b();\n  }\n}', [t, ...more] = coachJs(text);
  assert.deepEqual([t.rule, t.line, text[t.start], more.length], ['js-bracket-open', 2, '(', 0]);
});

test('other ways to write the same slip', () => {
  assert.deepEqual(rules('b.onclick = shop.open();'), ['js-called-too-soon']);
  assert.deepEqual(rules('box.innerHTML = `<b>${name}</b>`'), ['js-html-from-text']);
  assert.deepEqual(rules('box.innerHTML += name'), ['js-html-from-text']);
  assert.deepEqual(rules('if (NaN == a) go()'), ['js-not-a-number']);
});

test('a division is not the start of a pattern', () => {
  assert.deepEqual(readJs('a / b / c').words.map(w => w.type), ['name', 'sign', 'name', 'sign', 'name']);
  assert.deepEqual(readJs('x = /a[/]b/g').words.map(w => w.type), ['name', 'sign', 'pattern']);
});

test('the coach has no tips for its own code', () => {
  for (const f of ['read-html', 'html-coach', 'read-css', 'css-coach', 'read-js', 'js-coach', 'tips']) {
    assert.deepEqual(coachJs(readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8')), [], f);
  }
});

test('it never hangs or crashes while somebody is typing', () => {
  for (let i = 0; i <= GOOD.length; i++) coachJs(GOOD.slice(0, i));
  for (const odd of ['`${', '`${`', '}', '`${{}}`}', '/', '/[', 'catch', 'catch (', 'if (', 'return', 'a.', '\\', '"\\', '#', '@', '…', 'on = ', 'x.onclick =', 'addEventListener(', 'addEventListener("a", b']) coachJs(odd);
});

test('a long script is read quickly', () => {
  const from = performance.now();
  coachJs('if (a == b) { box.innerHTML = name; }\n'.repeat(5000));
  assert.ok(performance.now() - from < 2000, `${Math.round(performance.now() - from)} ms`);
});
