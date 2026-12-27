import assert from 'node:assert/strict';
import { test } from 'node:test';
import { coach, LESSONS } from '../src/coach.js';
import { KNOWN, learn, skills } from '../src/learned.js';

const see = page => ({ page: { html: '', css: '', js: '', ...page }, tips: coach(page) });
const play = (...pages) => pages.map(see).reduce(([record, last], now) => [learn(record, last, now), now], [{}, see({})])[0];

test('the coach looks at all three and says the urgent things first', () => {
  const tips = coach({ html: '<img src="a.png">', css: 'p { margin: 0 !important }', js: 'eval(a); if (a = 1) go();' });
  assert.deepEqual(tips.map(t => [t.kind, t.where]), [['broken', 'js'], ['danger', 'js'], ['people', 'html'], ['better', 'css']]);
  assert.deepEqual(coach({}), []);
});

test('every lesson says its kind, its skill and why', () => {
  for (const [rule, l] of Object.entries(LESSONS)) {
    assert.ok(['broken', 'danger', 'people', 'better'].includes(l.kind), rule);
    assert.match(l.why, /^[A-Z].*\.$/, rule);
    assert.ok(l.skill, rule);
  }
});

test('fixing it counts', () => {
  assert.deepEqual(play({ html: '<img src="a">' }, { html: '<img src="a" alt="A bike">' }), { 'image-needs-alt': { met: 1, fixed: 1 } });
  assert.deepEqual(play({ js: 'var a = 1' }, { js: 'const a = 1' }), { 'js-var': { met: 1, fixed: 1 } });
});

test('deleting it does not', () => {
  assert.deepEqual(play({ html: '<img src="a">' }, { html: '' }), { 'image-needs-alt': { met: 1, fixed: 0 } });
  assert.deepEqual(play({ html: '<div>' }, {}), { 'tag-not-closed': { met: 1, fixed: 0 } });
});

test('nothing changes when nothing changed', () => {
  const page = { html: '<img src="a">' };
  assert.deepEqual(play(page, page, page), { 'image-needs-alt': { met: 1, fixed: 0 } });
});

test('a lesson is known after enough fixes', () => {
  const bad = { html: '<img src="a">' }, good = { html: '<img src="a" alt="A bike">' };
  const times = n => skills(play(...Array(n).fill([bad, good]).flat()));
  assert.deepEqual(times(KNOWN - 1), [{ skill: 'images', known: 0, met: 1 }]);
  assert.deepEqual(times(KNOWN), [{ skill: 'images', known: 1, met: 1 }]);
});

test('the old record is left as it was, and unknown lessons do no harm', () => {
  const old = { gone: { met: 2, fixed: 9 } }, now = learn(old, see({}), see({ js: 'var a' }));
  assert.deepEqual(old, { gone: { met: 2, fixed: 9 } });
  assert.deepEqual(skills(now), [{ skill: 'variables', known: 0, met: 1 }]);
});
