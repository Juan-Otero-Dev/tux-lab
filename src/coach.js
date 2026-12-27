// All three coaches at once, for a page made of HTML, CSS and JavaScript.
import { coachCss, LESSONS as css } from './css-coach.js';
import { coachHtml, LESSONS as html } from './html-coach.js';
import { coachJs, LESSONS as js } from './js-coach.js';

export const LESSONS = { ...html, ...css, ...js };
const COACHES = { html: coachHtml, css: coachCss, js: coachJs };

/** What stops the page comes first, then what could hurt or leave out a visitor, then what could be nicer. */
const FIRST = ['broken', 'danger', 'people', 'better'];

/** page: { html, css, js }. Returns every tip with `where` it is, the most urgent first. */
export function coach(page) {
  return Object.entries(COACHES)
    .flatMap(([where, look]) => look(page[where] ?? '').map(tip => ({ ...tip, where })))
    .sort((a, b) => FIRST.indexOf(a.kind) - FIRST.indexOf(b.kind));     // sort keeps the page order inside each kind
}
