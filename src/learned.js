// What somebody has learned. A lesson counts when they fix the problem themselves, not when they delete the thing it was about.
import { LESSONS } from './coach.js';

/** This many fixes, and the lesson is known. */
export const KNOWN = 3;

// What a tip is about. If there are fewer of these than before, it was taken out, and that teaches nothing.
const ABOUT = {
  'image-needs-alt': ['html', /<img\b/gi],
  'field-needs-label': ['html', /<(input|select|textarea)\b/gi],
  'link-goes-nowhere': ['html', /<(a|button)\b/gi],
  'page-needs-language': ['html', /<html\b/gi],
  'heading-skipped': ['html', /<h[1-6]\b/gi],
  'click-needs-button': ['html', /<(div|span|button)\b/gi],
  'id-twice': ['html', /<[a-z]/gi],
  'css-odd-color': ['css', /:/g],
  'css-hard-to-read': ['css', /\bcolor\s*:/gi],
  'css-tiny-text': ['css', /font-size\s*:/gi],
  'css-font-needs-backup': ['css', /font-family\s*:/gi],
  'js-one-equals': ['js', /\b(if|while)\b/g],
  'js-not-a-number': ['js', /\bNaN\b/g],
  'js-called-too-soon': ['js', /addEventListener|\.on[a-z]+\s*=/g],
  'js-lonely-return': ['js', /\breturn\b/g],
  'js-hidden-error': ['js', /\bcatch\b/g],
  'js-html-from-text': ['js', /\.(innerHTML|outerHTML|textContent|append|replaceChildren)\b/g],
  'js-two-equals': ['js', /[=!]==?/g],
  'js-var': ['js', /\b(var|let|const)\b/g],
};

/**
 * The new record after a change. `before` and `after` are { page, tips }, from coach(page).
 * The record is plain data, { rule: { met, fixed } }, so it can be kept anywhere.
 */
export function learn(record, before, after) {
  const next = structuredClone(record), was = tally(before.tips), now = tally(after.tips);
  for (const rule of Object.keys(LESSONS)) {
    const more = (now[rule] ?? 0) - (was[rule] ?? 0);
    if (more === 0) continue;
    const r = next[rule] ??= { met: 0, fixed: 0 };
    if (more > 0) r.met += more;
    else if (!takenOut(rule, before.page, after.page)) r.fixed -= more;
  }
  return next;
}

function takenOut(rule, before, after) {
  if (!ABOUT[rule]) return Object.values(after).every(text => !text.trim());      // clearing the page is not a fix either
  const [where, thing] = ABOUT[rule];
  return count(after[where], thing) < count(before[where], thing);
}
const count = (text = '', thing) => text.match(thing)?.length ?? 0;
const tally = tips => tips.reduce((all, t) => ({ ...all, [t.rule]: (all[t.rule] ?? 0) + 1 }), {});

/** One line for each skill somebody has met: { skill, known, met }, counted in lessons. The least known comes first. */
export function skills(record) {
  const out = {};
  for (const [rule, { met, fixed }] of Object.entries(record)) {
    if (!LESSONS[rule] || !(met || fixed)) continue;                             // an old record may name a lesson that is gone
    const s = out[LESSONS[rule].skill] ??= { skill: LESSONS[rule].skill, known: 0, met: 0 };
    s.met++;
    if (fixed >= KNOWN) s.known++;
  }
  return Object.values(out).sort((a, b) => a.known / a.met - b.known / b.met || a.skill.localeCompare(b.skill));
}
