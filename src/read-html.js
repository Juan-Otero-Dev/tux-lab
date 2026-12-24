// Read HTML the way a browser meets it: tag by tag, forgiving, and keeping the place of everything it finds.

// These never have a closing tag.
export const EMPTY = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
// Everything up to their closing tag is text, even if it looks like a tag.
const PLAIN = new Set(['script', 'style', 'textarea', 'title']);
const SPACE = /\s/;

/** Every tag in the text: { name, close, self, attrs, start, end }. `unfinished` is where a tag was left open at the end. */
export function readHtml(text) {
  const tags = [];
  let i = 0;
  while ((i = text.indexOf('<', i)) !== -1) {
    if (text.startsWith('<!--', i)) {
      const end = text.indexOf('-->', i + 4);
      if (end === -1) return { tags, unfinished: { what: 'comment', start: i } };
      i = end + 3;
      continue;
    }
    if (text[i + 1] === '!' || text[i + 1] === '?') {           // <!DOCTYPE html>
      const end = text.indexOf('>', i);
      if (end === -1) return { tags, unfinished: { what: 'tag', start: i } };
      i = end + 1;
      continue;
    }
    const name = /^<(\/?)([a-z][^\s/>]*)/i.exec(text.slice(i, i + 80));
    if (!name) { i++; continue; }                               // "3 < 4" is only text
    const tag = { name: name[2].toLowerCase(), close: name[1] === '/', self: false, attrs: new Map(), start: i };
    const end = readAttrs(text, i + name[0].length, tag);
    if (end === -1) return { tags, unfinished: { what: 'tag', start: i } };
    tag.end = i = end;
    tags.push(tag);
    if (PLAIN.has(tag.name) && !tag.close) {
      const close = new RegExp(`</${tag.name}(?=[\\s/>])`, 'gi');
      close.lastIndex = i;
      const found = close.exec(text);
      i = found ? found.index : text.length;
    }
  }
  return { tags, unfinished: null };
}

/** Fills tag.attrs and returns the place just after ">", or -1 if there is none. A name without a value gets "". */
function readAttrs(text, i, tag) {
  while (i < text.length) {
    while (SPACE.test(text[i] ?? '')) i++;
    if (text[i] === '>') return i + 1;
    if (text[i] === '/') { tag.self = text[i + 1] === '>'; i++; continue; }
    const from = i;
    while (i < text.length && !/[\s=>/]/.test(text[i]) || i === from && text[i] === '=') i++;
    const name = text.slice(from, i).toLowerCase();
    let at = i;
    while (SPACE.test(text[at] ?? '')) at++;
    let value = '';
    if (text[at] === '=') {
      at++;
      while (SPACE.test(text[at] ?? '')) at++;
      const quote = text[at];
      if (quote === '"' || quote === "'") {
        const end = text.indexOf(quote, at + 1);
        if (end === -1) return -1;
        value = text.slice(at + 1, end);
        i = end + 1;
      } else {
        i = at;
        while (i < text.length && !/[\s>]/.test(text[i])) i++;
        value = text.slice(at, i);
      }
    }
    if (name && !tag.attrs.has(name)) tag.attrs.set(name, value);   // browsers keep the first one
  }
  return -1;
}

/** Turns a place in the text into a line number, counting from 1. */
export function lineAt(text, place) {
  let line = 1;
  for (let i = text.indexOf('\n'); i !== -1 && i < place; i = text.indexOf('\n', i + 1)) line++;
  return line;
}
