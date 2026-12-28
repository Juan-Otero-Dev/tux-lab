import assert from 'node:assert/strict';
import test from 'node:test';
import { css, html, js } from '../src/highlight.js';
import { coach } from '../src/coach.js';
import { LESSONS } from '../src/lessons.js';
import { compose, file, guard } from '../src/preview.js';
import { load, save } from '../src/store.js';

const plain = marked => marked.replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const lessons = Object.assign({}, ...Object.values(LESSONS));

test('coloring never changes the code', () => {
  for (const page of Object.values(lessons)) for (const [part, color] of Object.entries({ html, css, js })) assert.equal(plain(color(page[part])), page[part]);
  for (const odd of ['<p class="a>b', 'a & b < c', '/* open', '`${a', '"x']) for (const color of [html, css, js]) assert.equal(plain(color(odd)), odd);
});

test('every page to fix has something to fix, and the blank one has nothing', () => {
  for (const [name, page] of Object.entries(lessons)) assert.equal(coach(page).length > 0, name !== 'blank', name);
});

test('the doctype stays first, and the kept file has nothing of the lab in it', () => {
  const page = { html: '<!doctype html>\n<html><head><title>x</title></head><body></body></html>', css: 'p{}', js: 'while (a) b();' };
  assert.match(compose(page), /^<!doctype html>\n<html><head><script>/);
  assert.equal(file(page), '<!doctype html>\n<html><head><style>p{}</style><title>x</title></head><body></body></html><script>while (a) b();</script>');
  assert.match(compose({ html: '<p>hi', css: '', js: '' }), /^<script>.*<\/script><p data-tux="0">hi$/s);
});

test('a closing tag inside a string can\'t end the script early', () => {
  assert.match(file({ html: '', css: '', js: 'x = "</script>"' }), /^<script>x = "<\\\/script>"<\/script>$/);
});

test('the live view carries the script safely, and guards scripts written in the HTML', () => {
  const page = compose({ html: '<p>x</p><script>while (a) b()</script>', js: 'x = "</script>"' });
  assert.equal(page.match(/<\/script>/g).length, 3);                                    // the helper, the one in the HTML, the learner's own
  assert.match(page, /x<\/p><script>while \(tuxStop\(\),a\) b\(\)<\/script>/);
});

test('loops get a check, on the same lines, and nothing else does', () => {
  assert.equal(guard('while (true) {}'), 'while (tuxStop(),true) {}');
  assert.equal(guard('do x(); while (a)'), 'do x(); while (tuxStop(),a)');
  assert.equal(guard('for (;;) x()'), 'for (;tuxStop();) x()');
  assert.equal(guard('for (let i = f(1; i < 3; i++) x()'.replace('(1', '(1)')), 'for (let i = f(1);tuxStop(), i < 3; i++) x()');
  for (const same of ['for (const a of b) c()', 'Symbol.for("x")', '"while (true)"', '// while (true)', 'while', 'for (', '']) assert.equal(guard(same), same);
});

test('a guarded loop still gives the same answer', () => {
  const code = 'let n = 0; for (let i = 0, k = 9; i < k; i++) n += i; while (n > 30) n--; do n++; while (n < 35); return n;';
  assert.equal(new Function('tuxStop', guard(code))(() => true), new Function(code)());
});

test('damaged or missing storage starts fresh, and a full one says so', () => {
  const fresh = { record: {}, code: {}, done: {} };
  for (const text of [null, '{', '5', 'null', '{"record":[1],"code":"x"}']) assert.deepEqual(load({ getItem: () => text }), fresh);
  assert.deepEqual(load(null), fresh);
  assert.equal(save({ setItem() { throw new Error('full'); } }, fresh), false);
  assert.equal(save(null, fresh), false);
});
