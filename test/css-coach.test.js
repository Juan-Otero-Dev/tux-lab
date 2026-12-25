import assert from 'node:assert/strict';
import { test } from 'node:test';
import { coachCss, contrast, LESSONS } from '../src/css-coach.js';

const rules = text => coachCss(text).map(t => t.rule);

const GOOD = `@import url("a.css");
/* a } in a comment closes nothing */
@font-face { font-family: Shop; src: url(data:font/woff2;base64,AAAA) }
:root { --ink: #0f2a4a; --odd: #hello }
* { box-sizing: border-box }
body { color: #222; background: #fff; font: 16px/1.5 Shop, sans-serif; font-family: "My; Font", system-ui }
a:hover, a[href^="#top"]::before { content: "}"; color: var(--ink) }
button:focus { outline: none; box-shadow: 0 0 0 3px #1d7fc4 }
button:focus:not(:focus-visible) { outline: 0 }
.photo { background: url(x.png#frag) no-repeat, linear-gradient(#fff, #eee); color: #fff }
@media (min-width: 40em) { body { font-size: 1.1rem } .a { &:hover { color: #000 } } }
@keyframes in { from { opacity: 0 } to { opacity: 1 } }
@keyframes out { from { opacity: 1 } to { opacity: 0 } }
@supports (display: grid) { .g { display: grid } }`;

test('a good style sheet gets no tips', () => assert.deepEqual(coachCss(GOOD), []));

test('each lesson is found', () => {
  const cases = {
    'css-unfinished': 'p { color: red } /* hi',
    'css-rule-not-closed': 'p { color: red',
    'css-extra-brace': 'p { color: red } }',
    'css-missing-semicolon': 'p { color: red\n  margin: 0 }',
    'css-odd-color': 'p { color: #12345 }',
    'css-hard-to-read': 'p { color: #999; background: #fff }',
    'css-tiny-text': 'p { font-size: 9px }',
    'css-hidden-focus': 'a:focus { outline: none }',
    'css-font-needs-backup': 'p { font-family: Lobster }',
    'css-important': 'p { margin: 0 !important }',
    'css-same-selector': 'p { margin: 0 } p { padding: 0 }',
  };
  assert.deepEqual(Object.keys(cases), Object.keys(LESSONS));
  for (const [rule, text] of Object.entries(cases)) assert.deepEqual(rules(text), [rule], text);
});

test('contrast matches the known values', () => {
  assert.equal(contrast([0, 0, 0], [255, 255, 255]), 21);
  assert.equal(contrast([118, 118, 118], [255, 255, 255]).toFixed(2), '4.54');     // #767676, the lightest gray that passes on white
  assert.deepEqual(rules('p { color: #767676; background: white }'), []);
  assert.deepEqual(rules('p { color: #777; background: white }'), ['css-hard-to-read']);
});

test('the same name inside a different @media is not a repeat', () => assert.deepEqual(rules('p { margin: 0 } @media print { p { margin: 1em } }'), []));

test('hiding the outline is fine only when focus shows another way', () => {
  assert.deepEqual(rules('button { outline: none } button:focus-visible { outline: 3px solid }'), []);
  assert.deepEqual(rules('button { outline: 0 }'), ['css-hidden-focus']);
  assert.deepEqual(rules('a:focus { outline: 0 } button:focus { border-color: red }'), ['css-hidden-focus']);
});

test('the last color wins, as in a browser', () => assert.deepEqual(rules('p { color: #999; color: #111; background: #fff }'), []));

test('a tip points at the right words', () => {
  const text = 'p {\n  margin: 0;\n  color: #12345;\n}', [t] = coachCss(text);
  assert.equal(t.line, 3);
  assert.equal(text.slice(t.start, t.end), 'color: #12345');
});

test('it never hangs or crashes while somebody is typing', () => {
  for (let i = 0; i <= GOOD.length; i++) coachCss(GOOD.slice(0, i));
  for (const odd of ['{', '}', '{}}', ':', ';;', 'p{:}', 'p{color:}', '"', "'\\", 'url(', 'p{color:#}', '@', '/*', '/* */ */']) coachCss(odd);
});

test('a long style sheet is read quickly', () => {
  const from = performance.now();
  coachCss('.a { color: #999; background: #fff; margin: 0 }\n'.repeat(5000));
  assert.ok(performance.now() - from < 2000, `${Math.round(performance.now() - from)} ms`);
});
