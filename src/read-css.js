// Read CSS into its rules, keeping the place of everything. It forgives mistakes, because people are still typing.

/**
 * Returns { rules, extra, open, unfinished }.
 * rules: { selector, start, end, within, items: [{ name, value, start, end }] }. `within` is the @media (or other rule) around it.
 * extra: places of a "}" that closes nothing. open: rules that never end. unfinished: a comment or quote that never ends.
 */
export function readCss(text) {
  const rules = [], extra = [], open = [];
  let unfinished = null, from = 0, i = 0;
  const top = () => open.at(-1);
  const item = end => {                                   // the text since the last ; { or }
    const start = from + /^(?:\s|\/\*[^]*?\*\/)*/.exec(text.slice(from, end))[0].length;
    const raw = text.slice(start, end).trimEnd(), colon = raw.indexOf(':');
    if (top() && colon > 0) top().items.push({ name: raw.slice(0, colon).trim().toLowerCase(), value: bare(raw.slice(colon + 1)).trim(), start, end: start + raw.length });
  };
  while (i < text.length) {
    const c = text[i];
    if (c === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2);
      if (end === -1) { unfinished = { what: 'comment', start: i }; break; }
      i = end + 2;
    } else if (c === '"' || c === "'") {
      let end = i + 1;
      while (end < text.length && text[end] !== c && text[end] !== '\n') end += text[end] === '\\' ? 2 : 1;
      if (text[end] !== c) { unfinished = { what: 'quote', start: i }; break; }
      i = end + 1;
    } else if (c === '(') {                               // url(data:image/png;base64,...) holds a ; that ends nothing
      const url = /url\($/i.test(text.slice(Math.max(0, i - 3), i + 1)) && !/["']/.test(text[i + 1] ?? '');
      const end = url ? text.indexOf(')', i) : -1;
      i = end === -1 ? i + 1 : end + 1;
    } else if (c === '{') {
      const start = from + /^(?:\s|\/\*[^]*?\*\/)*/.exec(text.slice(from, i))[0].length;
      const rule = { selector: bare(text.slice(start, i)).replace(/\s+/g, ' ').trim(), start, end: i, within: top() ?? null, items: [] };
      rules.push(rule); open.push(rule);
      from = ++i;
    } else if (c === '}') {
      item(i);
      if (open.length) open.pop(); else extra.push({ start: i, end: i + 1 });
      from = ++i;
    } else if (c === ';') {
      item(i);
      from = ++i;
    } else i++;
  }
  if (!unfinished) item(text.length);
  return { rules, extra, open, unfinished };
}

const bare = text => text.replace(/\/\*[^]*?\*\//g, ' ');
