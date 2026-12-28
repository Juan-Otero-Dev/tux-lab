import assert from 'node:assert/strict';
import test from 'node:test';
import { coach } from '../src/coach.js';
import { LESSONS } from '../src/lessons.js';
import { PARTS, place } from '../src/parts.js';
import { compose } from '../src/preview.js';

const lessons = Object.assign({}, ...Object.values(LESSONS));
const put = (html, cursor, part) => { const { from, to, text } = place(html, cursor, part); return html.slice(0, from) + text + html.slice(to); };
const P = { html: '<p>\n  new\n</p>' };

test('no part brings a tip with it, alone or twice, in any page', () => {
  for (const page of Object.values(lessons)) for (const [name, part] of Object.entries(PARTS)) {
    const once = put(page.html, page.html.length, part), twice = put(once, once.length, part), css = page.css + part.css;
    const rules = p => coach(p).map(t => t.rule).filter(r => r !== 'heading-skipped').sort();
    assert.deepEqual(rules({ html: twice, css, js: page.js }), rules(page), `${name} in ${page.title}`);
    assert.ok(once.indexOf(part.html.split('\n')[0]) < once.indexOf('</body>'));
  }
});

test('a part goes at the end of main, or of the body, lined up with the rest', () => {
  assert.equal(put('<body>\n  <main>\n    <b>x</b>\n  </main>\n</body>\n', 0, P), '<body>\n  <main>\n    <b>x</b>\n    <p>\n      new\n    </p>\n  </main>\n</body>\n');
  assert.equal(put('<body>x</body>', 3, P), '<body>x\n<p>\n  new\n</p>\n</body>');
  assert.equal(put('', 0, P), '<p>\n  new\n</p>\n');
  assert.equal(put('<b>x</b>', 8, P), '<b>x</b>\n<p>\n  new\n</p>\n');
});

test('an empty line under the cursor wins, but only inside the body', () => {
  assert.equal(put('<body>\n  <i>a</i>\n\n  <i>b</i>\n</body>', 18, P), '<body>\n  <i>a</i>\n  <p>\n    new\n  </p>\n  <i>b</i>\n</body>');
  assert.equal(put('<body>\n  <i>a</i>\n\n</body>', 18, P), '<body>\n  <i>a</i>\n  <p>\n    new\n  </p>\n</body>');
  assert.match(put('<head>\n\n</head>\n<body>\n</body>\n', 7, P), /<body>\n {2}<p>/);
  assert.match(put('<body>\n</body>\n', 15, P), /<\/p>\n<\/body>\n$/);
});

test('`at` is where the part\'s first tag starts', () => {
  for (const [html, cursor] of [['<body>\n</body>', 0], ['<body>x</body>', 0], ['', 0], ['x', 1], ['<body>\n\n</body>', 7]]) assert.equal(put(html, cursor, P).indexOf('<p>'), place(html, cursor, P).at);
});

test('every tag in the live view knows its place in the HTML', () => {
  const html = '<!doctype html>\n<html><head><title>a <b> c</title></head>\n<body><!-- <i> -->\n<p class="x">1 < 2</p><br/></body></html>';
  const places = [...compose({ html }).matchAll(/<(\w+) data-tux="(\d+)"/g)];
  assert.deepEqual(places.map(m => m[1]), ['body', 'p', 'br']);
  for (const [, name, at] of places) assert.ok(html.slice(at).startsWith(`<${name}`));
});
