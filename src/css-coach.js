// The CSS coach: what to fix in a style sheet, and why it matters.
import { readCss } from './read-css.js';
import { teller } from './tips.js';

export const LESSONS = {
  'css-unfinished': { kind: 'broken', skill: 'braces', why: 'The browser can\'t tell where it ends, so the styles after it may be lost.' },
  'css-rule-not-closed': { kind: 'broken', skill: 'braces', why: 'The browser thinks the next styles belong inside this one, so they may not work.' },
  'css-extra-brace': { kind: 'broken', skill: 'braces', why: 'It can make the browser skip the style that comes right after it.' },
  'css-missing-semicolon': { kind: 'broken', skill: 'braces', why: 'Without it the browser reads two lines as one, and throws both away.' },
  'css-odd-color': { kind: 'broken', skill: 'colors', why: 'The browser ignores a color it can\'t read, so you see the old one.' },
  'css-hard-to-read': { kind: 'people', skill: 'colors', why: 'People with weaker sight, or a phone in the sun, can\'t make the words out.' },
  'css-tiny-text': { kind: 'people', skill: 'text', why: 'Small text is hard work for many people, most of all on a phone.' },
  'css-hidden-focus': { kind: 'people', skill: 'keyboard', why: 'People who use the keyboard follow that outline. Without it they can\'t see where they are.' },
  'css-font-needs-backup': { kind: 'better', skill: 'text', why: 'If that font is missing, the browser picks one for you, and it may not suit your page.' },
  'css-important': { kind: 'better', skill: 'selectors', why: 'It beats every other style, so the next change needs one too, and then another.' },
  'css-same-selector': { kind: 'better', skill: 'selectors', why: 'With one thing styled in two places, it is easy to change one and wonder why nothing happens.' },
};

const GENERIC = /(^|[\s,])(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-serif|ui-sans-serif|ui-monospace|ui-rounded|math|emoji|inherit|initial|unset|revert|revert-layer)\s*$/i;
const NEXT_LINE = /\n\s*(-{0,2}[a-z][a-z-]*)\s*:/i;
const NOTHING = /^(none|0(px)?)\s*(!\s*important)?$/i;
const FOCUS_SEEN = new Set(['outline', 'outline-style', 'box-shadow', 'border', 'border-color', 'border-bottom', 'background', 'background-color', 'text-decoration']);

/** The tips for a style sheet, shaped like the HTML coach's. */
export function coachCss(text) {
  const { rules, extra, open, unfinished } = readCss(text);
  const { tip, done } = teller(text, LESSONS);
  const seen = new Set(), focusShown = rules.some(showsFocus);

  for (const place of extra) tip('css-extra-brace', place, 'This } closes nothing. Take it out.');
  if (unfinished) tip('css-unfinished', unfinished, unfinished.what === 'comment' ? 'This comment never ends. Close it with */.' : 'This quote never ends. Close it on the same line.');
  else for (const r of open) tip('css-rule-not-closed', r, `The styles for "${r.selector}" never end. Add a } after the last one.`);

  for (const r of rules) {
    if (r.selector && !r.selector.startsWith('@') && !stepsOf(r)) {
      const key = `${around(r)}|${r.selector}`;
      if (seen.has(key)) tip('css-same-selector', r, `"${r.selector}" is styled twice. Put both in one place.`);
      seen.add(key);
    }
    const last = {};
    for (const it of r.items) {
      const { name } = it, own = name.startsWith('--');
      if (!own && NEXT_LINE.test(it.value)) { tip('css-missing-semicolon', it, `Put a ; at the end, before "${NEXT_LINE.exec(it.value)[1]}".`); continue; }
      last[name] = it;
      const words = it.value.replace(/url\([^)]*\)|"[^"]*"|'[^']*'/gi, ' ');
      for (const [code] of words.matchAll(/#[\w-]+/g)) {
        if (!own && !/^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(code)) tip('css-odd-color', it, `"${code}" isn't a color. After the # use 3 or 6 of 0-9 and a-f, like #c00.`);
      }
      if (/!\s*important/i.test(words)) tip('css-important', it, 'Try it without !important. If it stops working, use a more exact selector.');
      const px = name === 'font-size' && /^([\d.]+)px/i.exec(it.value);
      if (px && px[1] > 0 && px[1] < 12) tip('css-tiny-text', it, `${px[1]}px is very small. Try 16px for reading, and never under 12px.`);
      if (name === 'font-family' && !r.selector.startsWith('@') && !/var\(/i.test(it.value) && !GENERIC.test(it.value.replace(/!\s*important/i, ''))) {
        tip('css-font-needs-backup', it, `End the list with a kind of font everyone has: ${it.value.replace(/\s*!.*/, '')}, sans-serif.`);
      }
    }
    const off = last.outline ?? last['outline-style'];
    const covered = /:focus/i.test(r.selector) ? /:not\(\s*:focus-visible/i.test(r.selector) || showsFocus(r) : focusShown;
    if (off && NOTHING.test(off.value) && !covered) {
      tip('css-hidden-focus', off, 'Keep the outline, or show focus another way, like :focus-visible { outline: 3px solid }.');
    }
    const ink = last.color && rgb(last.color.value), paper = rgb((last['background-color'] ?? last.background)?.value ?? '');
    if (ink && paper) {
      const c = contrast(ink, paper);
      if (c < 4.5) tip('css-hard-to-read', last.color, `These two colors are too close: ${(Math.floor(c * 10) / 10).toFixed(1)} to 1. Words need 4.5 to 1. Make one darker or lighter.`);
    }
  }
  return done();
}

const showsFocus = r => /:focus/i.test(r.selector) && r.items.some(it => FOCUS_SEEN.has(it.name) && !NOTHING.test(it.value));
const around = r => r.within ? `${around(r.within)}>${r.within.selector}` : '';
const stepsOf = r => /^@(-webkit-)?keyframes/i.test(r.within?.selector ?? '');

/** [r, g, b] for a plain #abc or #aabbcc, black or white. Anything else is null: no guessing. */
function rgb(value) {
  const v = value.replace(/!\s*important/i, '').trim().toLowerCase();
  const hex = { black: '000000', white: 'ffffff' }[v] ?? /^#([\da-f]{3}|[\da-f]{6})$/.exec(v)?.[1];
  if (!hex) return null;
  const six = hex.length === 3 ? [...hex].map(c => c + c).join('') : hex;
  return [0, 2, 4].map(i => parseInt(six.slice(i, i + 2), 16));
}

/** How far apart two colors are, 1 to 21, by the WCAG formula. */
export function contrast(a, b) {
  const light = c => {
    const [r, g, bl] = c.map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
