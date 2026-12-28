// Color the code. Each language returns HTML with a span around every piece that has a color.
import { readJs } from './read-js.js';

const escape = text => text.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const paint = (kind, text) => `<span class="${kind}">${escape(text)}</span>`;

/** Tries every rule at every position. What no rule matches is left plain. */
function scan(text, rules) {
  const all = new RegExp(rules.map(([, pattern]) => `(${pattern.source})`).join('|'), 'g');
  let out = '', last = 0;
  for (const match of text.matchAll(all)) {
    const [kind] = rules[match.slice(1).findIndex(part => part !== undefined)];
    out += escape(text.slice(last, match.index)) + (typeof kind === 'function' ? kind(match[0]) : paint(kind, match[0]));
    last = match.index + match[0].length;
  }
  return out + escape(text.slice(last));
}

const inTag = text => scan(text, [['tag', /^<\/?[\w-]+|\/?>$/], ['string', /"[^"]*"|'[^']*'/], ['name', /[\w:@-]+/]]);
export const html = text => scan(text, [['comment', /<!--[^]*?-->|<![^>]*>/], [inTag, /<\/?[a-zA-Z](?:"[^"]*"|'[^']*'|[^<>"'])*>/], ['number', /&#?\w+;/]]);
export const css = text => scan(text, [['comment', /\/\*[^]*?\*\//], ['string', /"[^"\n]*"|'[^'\n]*'|#[0-9a-fA-F]{3,8}\b(?=[^{}]*[;}])/], ['name', /[\w-]+(?=\s*:[^{}]*[;}])/], ['number', /-?\b\d*\.?\d+(?:px|em|rem|vw|vh|fr|s|ms|deg|%)?/], ['tag', /[.#@][\w-]+/]]);

const WORDS = new Set('async await break case catch class const continue default delete do else export extends false finally for from function if import in instanceof let new null of return static super switch this throw true try typeof undefined var void while yield'.split(' '));
export function js(text) {
  let out = '', last = 0;
  for (const { type, text: word, start, end } of readJs(text).words) {
    const kind = { string: 'string', template: 'string', pattern: 'string', number: 'number' }[type] ?? (WORDS.has(word) ? 'word' : type === 'name' && text[end] === '(' ? 'name' : null);
    out += gap(text.slice(last, start)) + (kind ? paint(kind, word) : escape(word));
    last = end;
  }
  return out + gap(text.slice(last));
}
const gap = text => scan(text, [['comment', /\/\/[^\n]*|\/\*[^]*?\*\//]]);

/** One string per line. A span that crosses a line break is closed and opened again. */
export function byLine(marked) {
  const open = [];
  return marked.split('\n').map(line => {
    const start = open.join('');
    for (const [piece] of line.matchAll(/<span[^>]*>|<\/span>/g)) piece === '</span>' ? open.pop() : open.push(piece);
    return start + line + '</span>'.repeat(open.length);
  });
}
