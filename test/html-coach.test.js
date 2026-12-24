import assert from 'node:assert/strict';
import { test } from 'node:test';
import { coachHtml, LESSONS } from '../src/html-coach.js';
import { readHtml } from '../src/read-html.js';

const rules = text => coachHtml(text).map(t => t.rule);

const GOOD = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>Fish & <b>chips</title><style>a > b { color: red }</style></head>
<body>
  <!-- <img> in a comment is not a picture -->
  <h1>Hello</h1><h2>There</h2><h3>Friend</h3><h2>Again</h2>
  <p>3 < 4, and 5 > 2
  <p>A second paragraph
  <ul><li>One<li>Two</ul>
  <img src="a.png" alt="A red bicycle"><img src="line.png" alt="">
  <label for="mail">Email</label><input id="mail" type="email">
  <label>Name <input></label>
  <input type="submit"><input type="hidden" name="x"><select aria-label="Size"><option>S<option>M</select>
  <a href="/shop">Shop</a><a id="old-place"></a>
  <svg viewBox="0 0 9 9"><path d="M0 0"/><circle r="2"/></svg>
  <button onclick="go()">Go</button>
  <script>if (1 < 2) document.write("<div>")</script>
</body>
</html>`;

test('a good page gets no tips', () => assert.deepEqual(coachHtml(GOOD), []));

test('nothing written, nothing to say', () => assert.deepEqual([coachHtml(''), coachHtml('Just words')], [[], []]));

test('each lesson is found', () => {
  const cases = {
    'tag-unfinished': '<p>Hi</p><img src="a.png',
    'tag-not-closed': '<div><strong>Hi</div>',
    'tag-extra-close': '<p>Hi</p></div>',
    'id-twice': '<p id="a"></p><p id="a"></p>',
    'image-needs-alt': '<img src="a.png">',
    'field-needs-label': '<input id="mail">',
    'link-goes-nowhere': '<a href="#">Shop</a>',
    'page-needs-language': '<html></html>',
    'heading-skipped': '<h1>A</h1><h3>B</h3>',
    'click-needs-button': '<div onclick="go()">Go</div>',
  };
  assert.deepEqual(Object.keys(cases), Object.keys(LESSONS));
  for (const [rule, text] of Object.entries(cases)) assert.deepEqual(rules(text), [rule], text);
});

test('a tip points at the tag and its line', () => {
  const text = '<p>\n</p>\n  <img src="a.png">';
  const [t] = coachHtml(text);
  assert.equal(t.line, 3);
  assert.equal(text.slice(t.start, t.end), '<img src="a.png">');
  assert.ok(t.say && t.why && t.kind && t.skill);
});

test('tips come in the order of the page', () => {
  assert.deepEqual(rules('<section><img src="a.png"><a>x</a>'), ['tag-not-closed', 'image-needs-alt', 'link-goes-nowhere']);
});

test('a ">" or a tag inside quotes does not end the tag', () => {
  const { tags } = readHtml('<img alt="a > b <i>" src=x.png data-n = \'1\' hidden>');
  assert.equal(tags.length, 1);
  assert.deepEqual([...tags[0].attrs], [['alt', 'a > b <i>'], ['src', 'x.png'], ['data-n', '1'], ['hidden', '']]);
});

test('capitals and a label further down still count', () => assert.deepEqual(rules('<INPUT ID="a"><LABEL FOR="a">A</LABEL>'), []));

test('a slash does not close a div', () => assert.deepEqual(rules('<div/><p>Hi</p>'), ['tag-not-closed']));

test('it never hangs or crashes while somebody is typing', () => {
  for (let i = 0; i <= GOOD.length; i++) coachHtml(GOOD.slice(0, i));
  for (const odd of ['<', '</', '<a', '<a =', '<a ="">', '<a / b>', '<a b=', "<a b='", '<!', '<!--', '<script>', '</>', '<a//>', '<a b=c/>', '<=>']) coachHtml(odd);
});

test('a long page is read quickly', () => {
  const text = '<div><p id="x">Hello</p><img src="a.png">\n'.repeat(5000);
  const from = performance.now();
  coachHtml(text);
  assert.ok(performance.now() - from < 2000, `${Math.round(performance.now() - from)} ms`);
});
