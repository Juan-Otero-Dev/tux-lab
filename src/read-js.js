// Cut JavaScript into its words and signs. It knows what is a string, a comment or a pattern, so "==" inside a string is only text.

const WORD = /[\p{ID_Start}$_#][\p{ID_Continue}$\u200c\u200d]*/uy;
const NUMBER = /(?:0[xob][\da-f_]+|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:e[+-]?\d+)?)n?/iy;
const SIGN = />>>=|\.\.\.|===|!==|\*\*=|<<=|>>=|>>>|&&=|\|\|=|\?\?=|=>|==|!=|<=|>=|&&|\|\||\?\?|\?\.(?!\d)|\+\+|--|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|<<|>>|\*\*|[^]/y;
// After these words a "/" starts a pattern, not a division.
const BEFORE_PATTERN = new Set(['return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'else', 'do', 'await', 'yield', 'instanceof']);

/** Returns { words, unfinished }. A word is { type, text, start, end, line }, and type is name, number, string, template, pattern or sign. */
export function readJs(text) {
  const words = [], inserts = [];       // inserts: how deep we are in { } inside each `${ }`
  let i = 0, line = 1, unfinished = null;
  const add = (type, end) => {
    const part = text.slice(i, end);
    words.push({ type, text: part, start: i, end, line });
    skip(end);
  };
  const skip = end => { for (let n = text.indexOf('\n', i); n !== -1 && n < end; n = text.indexOf('\n', n + 1)) line++; i = end; };
  const at = re => { re.lastIndex = i; return re.exec(text)?.[0]; };
  /** The end of the plain part of a template: just after the closing ` or after "${". */
  const template = from => {
    for (let n = from; n < text.length; n++) {
      if (text[n] === '\\') n++;
      else if (text[n] === '`') return n + 1;
      else if (text[n] === '$' && text[n + 1] === '{') { inserts.push(0); return n + 2; }
    }
    return -1;
  };

  while (i < text.length) {
    const c = text[i], two = text.slice(i, i + 2);
    if (/\s/.test(c)) skip(i + 1);
    else if (two === '//') { const end = text.indexOf('\n', i); skip(end === -1 ? text.length : end); }
    else if (two === '/*') {
      const end = text.indexOf('*/', i + 2);
      if (end === -1) { unfinished = { what: 'comment', start: i }; break; }
      skip(end + 2);
    } else if (c === '"' || c === "'") {
      let end = i + 1;
      while (end < text.length && text[end] !== c && text[end] !== '\n') end += text[end] === '\\' ? 2 : 1;
      if (text[end] !== c) { unfinished = { what: 'quote', start: i }; break; }
      add('string', end + 1);
    } else if (c === '`' || c === '}' && inserts.at(-1) === 0) {
      if (c === '}') inserts.pop();
      const end = template(i + 1);
      if (end === -1) { unfinished = { what: 'template', start: i }; break; }
      add('template', end);
    } else if (c === '/' && startsPattern(words.at(-1))) {
      let end = i + 1, group = false;
      while (end < text.length && text[end] !== '\n' && (text[end] !== '/' || group)) {
        if (text[end] === '[') group = true; else if (text[end] === ']') group = false;
        end += text[end] === '\\' ? 2 : 1;
      }
      if (text[end] !== '/') add('sign', i + 1);       // not a pattern after all
      else { end++; while (/[a-z]/.test(text[end] ?? '')) end++; add('pattern', end); }
    } else {
      const word = at(WORD), number = !word && at(NUMBER);
      if (word) add('name', i + word.length);
      else if (number) add('number', i + number.length);
      else {
        const sign = at(SIGN);
        if (inserts.length) inserts[inserts.length - 1] += sign === '{' ? 1 : sign === '}' ? -1 : 0;
        add('sign', i + sign.length);
      }
    }
  }
  return { words, unfinished };
}

function startsPattern(before) {
  if (!before) return true;
  if (before.type === 'name') return BEFORE_PATTERN.has(before.text);
  if (before.type === 'template') return before.text.endsWith('${');
  return before.type === 'sign' && !/^(\)|\]|\}|\+\+|--)$/.test(before.text);
}
