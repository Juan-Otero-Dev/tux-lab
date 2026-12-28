import { coach, LESSONS as RULES } from './coach.js';
import { createEditor } from './editor.js';
import * as color from './highlight.js';
import { KNOWN, learn, skills } from './learned.js';
import { LESSONS } from './lessons.js';
import { PARTS as READY, place } from './parts.js';
import { compose, file } from './preview.js';
import { load, save } from './store.js';

const $ = id => document.getElementById(id);
const PARTS = { html: 'HTML', css: 'CSS', js: 'JavaScript' };
const KINDS = {
  broken: ['This stops the page from working', '<path d="M1 1h12v12H1z"/>'],
  danger: ['This isn\'t safe', '<path d="M7 1l7 12H0z"/>'],
  people: ['Somebody gets stuck here', '<circle cx="7" cy="7" r="6"/>'],
  better: ['This could be better', '<path d="M7 0l7 7-7 7-7-7z"/>'],
};
const ALL = Object.assign({}, ...Object.values(LESSONS));
const storage = (() => { try { return window.localStorage; } catch { return null; } })();
const state = load(storage);

let lesson, tips = [], at = 0, scroll = 0, picking = false, added, timer, stopped = null;       // stopped: the first error the page itself ran into
let before = null;                                              // the code and its tips, the last time the typing stopped
const editors = Object.fromEntries(Object.keys(PARTS).map(part =>
  [part, createEditor(document.querySelector(`#view-${part} .editor`), color[part], () => { clearTimeout(timer); timer = setTimeout(settle, 600); })]));

const page = () => Object.fromEntries(Object.keys(PARTS).map(part => [part, editors[part].value]));
const same = (a, b) => Object.keys(PARTS).every(part => a[part] === b[part]);
const keep = () => { $('kept').textContent = save(storage, state) ? 'Your work stays in this browser. Nothing is sent anywhere.' : 'This browser won\'t keep your work. Download it before you leave.'; };

/* Opening a page to practice on */
function open(name) {
  if (lesson) { clearTimeout(timer); settle(); }                // keep what was typed a moment ago
  lesson = name;
  const code = { ...ALL[name], ...state.code[name] };
  $('title').textContent = ALL[name].title;
  $('about').textContent = ALL[name].about;
  for (const part of Object.keys(PARTS)) editors[part].value = String(code[part]);
  tips = []; at = 0; scroll = 0; before = null;
  tab(ALL[name].start);
  settle();
  if (tips[0]) tab(tips[0].where);
  location.replace(`#${name}`);
}

/* The typing has stopped: look at the code, show the page, remember what was learned */
function settle() {
  const now = page();
  if (before && same(before.page, now)) return;
  const was = tips[at], found = coach(now), record = learn(state.record, before ?? { page: { html: '', css: '', js: '' }, tips: [] }, { page: now, tips: found });
  const fixed = before ? Object.keys(record).filter(rule => record[rule].fixed > (state.record[rule]?.fixed ?? 0)) : [];
  const worked = before && before.tips.length && !found.length && fixed.length;
  state.record = record;
  before = { page: now, tips: found };
  tips = found;
  // stay on the tip that was being read, unless it is gone
  at = Math.max(0, was ? tips.findIndex(t => t.rule === was.rule && t.where === was.where) : 0);
  if (same(now, ALL[lesson])) delete state.code[lesson]; else state.code[lesson] = now;
  if (worked) state.done[lesson] = true;
  keep();
  show(now);
  drawTip(fixed);
  drawSide();
}

/* The coach */
function drawTip(fixed = []) {
  const tip = tips[at];
  $('fixed').hidden = !fixed.length;
  const [{ skill } = {}, times] = [RULES[fixed[0]], state.record[fixed[0]]?.fixed];
  $('fixed').textContent = !fixed.length ? '' : fixed.length > 1 ? `You fixed ${fixed.length} things: ${fixed.map(rule => RULES[rule].skill).join(', ')}.`
    : times < KNOWN ? `You fixed it. That's ${times} of ${KNOWN} for ${skill}.` : `You fixed it. You know this one now: ${skill}.`;
  $('kind').className = tip?.kind ?? (stopped ? 'broken' : 'done');
  const [words, shape] = tip ? KINDS[tip.kind] : stopped ? KINDS.broken : ['Nothing to fix', '<path d="M1 7l4 5 8-10" fill="none" stroke="currentColor" stroke-width="2.5"/>'];
  $('kind').innerHTML = `<svg viewBox="0 0 14 14" aria-hidden="true">${shape}</svg>`;
  $('kind').append(words);
  $('say').textContent = tip ? tip.say : stopped ? 'The script ran into an error.' : 'The coach has no tips for this page.';
  $('why').textContent = tip ? tip.why : stopped ? `The browser says: ${stopped.text}` : 'Change anything you like. If something goes wrong, a tip shows up here.';
  const goal = target();
  $('go').hidden = !goal;
  if (goal) $('go').textContent = `Go to line ${goal.line} in ${PARTS[goal.where]}`;
  $('turn').hidden = tips.length < 2;
  $('count').textContent = `${at + 1} of ${tips.length}`;
  $('back').disabled = at === 0;
  $('next').disabled = at === tips.length - 1;
  for (const part of Object.keys(PARTS)) {
    const mine = tips.filter(t => t.where === part);
    editors[part].marks = [...mine.map(t => [t.line, 'tip']), ...(tip?.where === part ? [[tip.line, 'lit']] : [])];
    $(`tab-${part}`).lastElementChild.textContent = mine.length || '';
    $(`tab-${part}`).ariaLabel = mine.length ? `${PARTS[part]}, ${mine.length} ${mine.length === 1 ? 'tip' : 'tips'}` : PARTS[part];
  }
  dim();
  $('again').disabled = same(page(), ALL[lesson]);
}
function turn(by) {
  at = Math.min(tips.length - 1, Math.max(0, at + by));
  drawTip();
  tab(tips[at].where);
  editors[tips[at].where].show(tips[at].line);
}
$('back').onclick = () => turn(-1);
$('next').onclick = () => turn(1);
const target = () => tips[at] ?? (stopped?.line ? stopped : null);        // the place in the code the coach is talking about
// The button stands out only when that line is out of sight
function dim() {
  const goal = target();
  $('go').classList.toggle('quiet', !!goal && !$(`view-${goal.where}`).hidden && editors[goal.where].sees(goal.line));
}
for (const root of document.querySelectorAll('.view .editor')) { root.addEventListener('scroll', dim, { passive: true }); new ResizeObserver(dim).observe(root); }
$('go').onclick = () => {
  const { where, rule, start, line } = target();
  tab(where);
  // a missing ; goes at the end of its line, so the cursor waits there
  editors[where].goTo(rule === 'css-missing-semicolon' ? editors[where].value.split('\n').slice(0, line).join('\n').length : start, line);
};

/* The list of pages, and what somebody knows */
function drawSide() {
  $('lessons').replaceChildren(...Object.entries(LESSONS).flatMap(([group, lessons]) => {
    const list = document.createElement('ul');
    for (const [name, { title }] of Object.entries(lessons)) {
      const button = Object.assign(document.createElement('button'), { type: 'button', textContent: title, onclick: () => { open(name); document.querySelector('#lessons [aria-current]').focus(); } });
      if (name === lesson) button.setAttribute('aria-current', 'page');
      if (state.done[name]) button.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 14 14" role="img" aria-label="Fixed"><path d="M1 7l4 5 8-10"/></svg>');
      const item = document.createElement('li');
      item.append(button);
      list.append(item);
    }
    return [Object.assign(document.createElement('h2'), { textContent: group }), list];
  }));
  const known = skills(state.record).filter(s => Object.entries(state.record).some(([rule, r]) => RULES[rule]?.skill === s.skill && r.fixed));
  $('know').replaceChildren(...known.map(({ skill, known, met }) => {
    const item = Object.assign(document.createElement('li'), { textContent: skill[0].toUpperCase() + skill.slice(1) });
    const fixes = Object.entries(state.record).filter(([rule]) => RULES[rule]?.skill === skill).reduce((sum, [, r]) => sum + Math.min(r.fixed, KNOWN), 0);
    const steps = known === met ? 3 : Math.min(2, Math.max(1, Math.floor(fixes / met / KNOWN * 3)));
    const bar = Object.assign(document.createElement('span'), { className: 'steps', role: 'img', ariaLabel: known === met ? 'known' : `${steps} of 3 steps` });
    bar.append(...[1, 2, 3].map(n => Object.assign(document.createElement('i'), { className: n <= steps ? 'on' : '' })));
    item.append(bar);
    return item;
  }));
  $('know-how').textContent = known.length ? 'Three fixes of a kind, and you know it.' : 'Fix something, and it shows up here.';
  $('forget').hidden = !known.length && !Object.keys(state.done).length;
}

/* Both of these throw something away, so they ask once more on the button itself */
function twice(button, ask, act) {
  const words = button.textContent;
  let sure = 0;
  const calm = () => { clearTimeout(sure); sure = 0; button.textContent = words; };
  button.onclick = () => { if (sure) { calm(); act(); } else { button.textContent = ask; sure = setTimeout(calm, 5000); } };
}
twice($('again'), 'Lose my changes?', () => {
  const name = lesson;
  clearTimeout(timer);
  delete state.code[name];
  lesson = undefined;                                           // so opening it again doesn't keep the old code first
  open(name);
});
twice($('forget'), 'Yes, forget it all', () => { state.record = {}; state.done = {}; keep(); drawSide(); });

/* The live page. The code runs in a frame of its own that can't reach this page. */
const frame = $('preview');
function show(now) {
  stopped = null;
  $('messages').replaceChildren();
  document.querySelector('.messages').hidden = true;
  frame.srcdoc = compose(now, { scroll, pick: picking, at: added });
  added = undefined;
}
addEventListener('message', ({ source, data }) => {
  if (source !== frame.contentWindow || data?.lab !== 1) return;
  if ('picked' in data) {
    const start = Number(data.picked), html = page().html;
    if (start < 0) return pick(false);
    if (document.body.classList.contains('expanded')) $('expand').click();        // the code has to be in sight to go to it
    tab('html');
    return editors.html.goTo(start, html.slice(0, start).split('\n').length);
  }
  if ('scroll' in data) { scroll = Number(data.scroll) || 0; return; }
  const kind = ['error', 'warn', 'info'].includes(data.kind) ? data.kind : 'log', item = Object.assign(document.createElement('li'), { className: kind, textContent: `${kind === 'error' ? 'Error: ' : kind === 'warn' ? 'Warning: ' : ''}${String(data.text).replace(/^Error: /, '').slice(0, 2000)}` });
  const line = Number(data.line) || 0, start = before.page.js.split('\n').slice(0, line - 1).join('\n').length + (line > 1 ? 1 : 0);
  if (kind === 'error' && 'line' in data && !stopped) {
    stopped = { text: String(data.text).slice(0, 300), where: 'js', line, start };
    if (!tips.length) drawTip();
  }
  if (line) {
    item.append(' ', Object.assign(document.createElement('button'), { type: 'button', textContent: `line ${line}`, onclick: () => { tab('js'); editors.js.goTo(start, line); } }));
  }
  $('messages').append(item);
  const box = document.querySelector('.messages');
  box.hidden = false;
  box.scrollTop = box.scrollHeight;
});

/* Pick something on the page, and go to the code that made it */
function pick(on) {
  picking = on;
  $('pick').ariaPressed = String(on);
  frame.contentWindow.postMessage({ pick: on }, '*');
}
$('pick').onclick = () => pick(!picking);
addEventListener('keydown', e => { if (e.key === 'Escape' && picking) pick(false); });

/* Add a part: choose it by how it looks in this page */
$('add').onclick = () => {
  const { css } = page();
  $('parts').showModal();                                         // open first, so the tiles have a size to fill
  $('parts-list').replaceChildren(...Object.values(READY).map(part => {
    const item = document.createElement('li'), look = Object.assign(document.createElement('div'), { className: 'look', inert: true });
    const shown = Object.assign(document.createElement('iframe'), { title: '', tabIndex: -1, srcdoc: file({ html: `<!doctype html><body>${part.html}</body>`, css: `${css}\n${part.css}\n${part.small ?? ''}\nhtml { overflow: hidden; } body { display: block !important; width: ${part.wide ? `${part.wide}px` : 'max-content'} !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; }` }) });
    shown.setAttribute('sandbox', 'allow-same-origin');           // only to look at and measure: without allow-scripts nothing in it runs
    shown.onload = () => fill(look, shown);
    look.append(shown);
    item.append(look, Object.assign(document.createElement('button'), { type: 'button', textContent: part.title, onclick: () => add(part) }), Object.assign(document.createElement('p'), { textContent: part.about }));
    return item;
  }));
};
// Draw a part as big as its tile allows, in the middle
function fill(look, shown) {
  const part = shown.contentDocument.body.firstElementChild, box = part?.getBoundingClientRect();
  if (!box?.width) return;                                        // the list was closed before this one was drawn
  const scale = Math.min((look.clientWidth - 36) / box.width, (look.clientHeight - 36) / box.height, 1.5);
  const left = look.clientWidth / 2 / scale - box.width / 2 - box.x, top = look.clientHeight / 2 / scale - box.height / 2 - box.y;
  Object.assign(shown.style, { width: `${look.clientWidth / scale + 2}px`, height: `${look.clientHeight / scale + 2}px`, transform: `scale(${scale})` });
  shown.contentDocument.body.style.transform = `translate(${left}px, ${top}px)`;
}
function add(part) {
  $('parts').close();
  const { html, css } = page(), spot = place(html, editors.html.cursor, part);
  if (!css.includes(part.css)) { tab('css'); editors.css.type(css.length, css.length, `${css && !css.endsWith('\n') ? '\n' : ''}${part.css}\n`); }
  tab('html');
  editors.html.type(spot.from, spot.to, spot.text);
  editors.html.goTo(spot.at, html.slice(0, spot.from).split('\n').length + (spot.text.startsWith('\n') ? 1 : 0));
  added = spot.at;
  clearTimeout(timer);
  settle();
  $('fixed').hidden = false;
  $('fixed').textContent = `Added: ${part.title}. `;
  $('fixed').append(Object.assign(document.createElement('button'), { type: 'button', textContent: 'Take it out', onclick: () => {
    for (const [name, was] of [['css', css], ['html', html]]) if (editors[name].value !== was) { tab(name); editors[name].type(0, editors[name].value.length, was); }
    clearTimeout(timer);
    settle();
  } }));
}
$('parts-close').onclick = () => $('parts').close();
$('parts').onclick = e => { if (e.target === $('parts')) $('parts').close(); };

/* Tabs, width, divider, download */
const tabs = [...document.querySelectorAll('[role="tab"]')];
function tab(part) {
  for (const t of tabs) {
    const on = t.id === `tab-${part}`;
    t.ariaSelected = String(on);
    t.tabIndex = on ? 0 : -1;
    $(t.getAttribute('aria-controls')).hidden = !on;
  }
  dim();
}
for (const t of tabs) {
  t.onclick = () => tab(t.id.slice(4));
  t.onkeydown = ({ key }) => {
    const to = { ArrowRight: 1, ArrowLeft: -1 }[key];
    if (!to) return;
    const next = tabs[(tabs.indexOf(t) + to + tabs.length) % tabs.length];
    next.click();
    next.focus();
  };
}
for (const button of document.querySelectorAll('[data-width]')) button.onclick = () => {
  for (const b of document.querySelectorAll('[data-width]')) b.ariaPressed = String(b === button);
  $('stage').style.setProperty('--width', button.dataset.width ? `${button.dataset.width}px` : '100%');
  $('stage').classList.toggle('narrow', !!button.dataset.width);
};
$('expand').onclick = () => { $('expand').ariaPressed = String(document.body.classList.toggle('expanded')); };
const split = $('split');
let share;
function resize(percent) {
  share = Math.min(70, Math.max(25, percent));
  $('work').style.setProperty('--editor', `${share}%`);
  split.ariaValueNow = String(Math.round(share));
}
resize(46);
split.onpointerdown = e => { split.setPointerCapture(e.pointerId); document.body.classList.add('resizing'); };
split.onpointermove = e => { if (split.hasPointerCapture(e.pointerId)) { const box = $('work').getBoundingClientRect(); resize((e.clientX - box.left) / box.width * 100); } };
split.onlostpointercapture = () => document.body.classList.remove('resizing');
split.onkeydown = e => { const by = { ArrowLeft: -3, ArrowRight: 3 }[e.key]; if (by) { e.preventDefault(); resize(share + by); } };
$('download').onclick = async () => {
  const now = page();
  // put the lab's own pictures inside the file, so they still show when it is opened somewhere else
  for (const [name] of new Set(now.html.matchAll(/\bart\/[\w-]+\.svg\b/g))) {
    const answer = await fetch(name).catch(() => null);
    if (answer?.ok) now.html = now.html.replaceAll(name, `data:image/svg+xml,${encodeURIComponent(await answer.text()).replace(/'/g, '%27')}`);
  }
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([file(now)], { type: 'text/html' })), download: `${lesson}.html` });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
addEventListener('pagehide', () => { clearTimeout(timer); settle(); });     // a last change made just before leaving

const asked = location.hash.slice(1);
open(Object.hasOwn(ALL, asked) ? asked : 'bikes');
