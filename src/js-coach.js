// The JavaScript coach: the slips that puzzle people most, and why they happen.
import { readJs } from './read-js.js';
import { teller } from './tips.js';

export const LESSONS = {
  'js-unfinished': { kind: 'broken', skill: 'brackets', why: 'The browser can\'t tell where it ends, so none of this script runs.' },
  'js-bracket-open': { kind: 'broken', skill: 'brackets', why: 'Every bracket needs its partner. With one missing, none of this script runs.' },
  'js-bracket-extra': { kind: 'broken', skill: 'brackets', why: 'Every bracket needs its partner. With one too many, none of this script runs.' },
  'js-one-equals': { kind: 'broken', skill: 'comparing', why: 'One = puts a value in. It doesn\'t ask a question, so the answer isn\'t what you expect.' },
  'js-not-a-number': { kind: 'broken', skill: 'comparing', why: 'NaN is never equal to anything, not even to itself, so this check always gives the same answer.' },
  'js-called-too-soon': { kind: 'broken', skill: 'events', why: 'The ( ) run it right now, once. The click gets only what it gave back.' },
  'js-lonely-return': { kind: 'broken', skill: 'functions', why: 'JavaScript ends the line after return, so the next line never runs and you get nothing back.' },
  'js-hidden-error': { kind: 'broken', skill: 'errors', why: 'Something can go wrong here and nobody will ever know, not even you.' },
  'js-html-from-text': { kind: 'danger', skill: 'safety', why: 'If a visitor typed that text, they can put their own code in your page.' },
  'js-eval': { kind: 'danger', skill: 'safety', why: 'It runs any text as code. If a visitor can change that text, they control your page.' },
  'js-two-equals': { kind: 'better', skill: 'comparing', why: 'Two = signs change the values before comparing, so 0 == "" is true.' },
  'js-var': { kind: 'better', skill: 'variables', why: 'A var leaks out of its block, so two parts of your code can change the same thing by accident.' },
};

const PARTNER = { ')': '(', ']': '[', '}': '{' };
const CLOSES = { '(': ')', '[': ']', '{': '}' };

/** The tips for a script, shaped like the other coaches'. */
export function coachJs(text) {
  const { words, unfinished } = readJs(text);
  const { tip, done } = teller(text, LESSONS);
  const is = (n, ...texts) => words[n]?.type !== 'string' && texts.includes(words[n]?.text);
  const over = (a, b) => ({ start: words[a].start, end: words[b].end });

  // Brackets. A template's ${ and } count as a pair too.
  const open = [];
  let broken = false;
  words.forEach((w, n) => {
    if (w.type === 'template') {
      if (w.text.startsWith('}')) open.pop();
      if (w.text.endsWith('${')) open.push({ n, text: '${' });
    } else if (w.type === 'sign' && CLOSES[w.text]) open.push({ n, text: w.text });
    else if (w.type === 'sign' && PARTNER[w.text] && !broken) {
      if (open.at(-1)?.text === PARTNER[w.text]) { w.partner = open.pop().n; words[w.partner].partner = n; return; }
      broken = true;                                      // one slip makes the rest look wrong, so say only the first
      const left = open.at(-1);
      if (left && open.some(o => o.text === PARTNER[w.text])) tip('js-bracket-open', words[left.n], `This ${left.text} is never closed. Add a ${CLOSES[left.text] ?? '}'} before line ${w.line}.`);
      else tip('js-bracket-extra', w, `This ${w.text} closes nothing. Take it out, or add the ${PARTNER[w.text]} it belongs to.`);
    }
  });
  if (unfinished) tip('js-unfinished', unfinished, { comment: 'This comment never ends. Close it with */.', quote: 'This quote never ends. Close it on the same line.', template: 'This text never ends. Close it with a `.' }[unfinished.what]);
  else if (!broken && open.length) { const { n, text: t } = open.at(-1); tip('js-bracket-open', words[n], `This ${t} is never closed. Add a ${CLOSES[t] ?? '}'} where it should end.`); }

  words.forEach((w, n) => {
    if (w.type === 'string' || w.type === 'template' || w.type === 'pattern') return;
    const member = is(n - 1, '.', '?.');                  // thing.var is only a name

    if (w.text === 'var' && !member && !is(n + 1, ':', '(', ',', '}')) tip('js-var', w, 'Use const, or let if the value will change.');

    if ((w.text === '==' || w.text === '!=') && !is(n - 1, 'null') && !is(n + 1, 'null')) {
      if (!is(n - 1, 'NaN') && !is(n + 1, 'NaN')) tip('js-two-equals', w, `Use ${w.text}= to compare.`);
    }
    if (['==', '!=', '===', '!=='].includes(w.text) && (is(n - 1, 'NaN') || is(n + 1, 'NaN'))) tip('js-not-a-number', w, 'Ask with Number.isNaN(value).');

    // if (a = b). Extra brackets, if ((a = b)), are the usual way to say "I mean it".
    if ((w.text === 'if' || w.text === 'while') && !member && is(n + 1, '(') && words[n + 1].partner) {
      let depth = 0;
      for (let k = n + 2; k < words[n + 1].partner; k++) {
        if (words[k].type !== 'sign') continue;
        if (CLOSES[words[k].text]) depth++; else if (PARTNER[words[k].text]) depth--;
        else if (words[k].text === '=' && depth === 0) { tip('js-one-equals', words[k], 'Use === to compare.'); break; }
      }
    }

    // addEventListener('click', go()) and onclick = go()
    if (w.text === 'addEventListener' && is(n + 1, '(') && is(n + 3, ',') && words[n + 4]?.type === 'name') calledAt(n + 4);
    if (/^on[a-z]+$/.test(w.text) && member && is(n + 1, '=') && words[n + 2]?.type === 'name') calledAt(n + 2);

    // if (a) return, with the next line of work below it, is a normal way to leave early.
    if (w.text === 'return' && !member && !is(n - 1, ')', 'else') && !is(n + 1, ':') && words[n + 1] && words[n + 1].line > w.line && !is(n + 1, '}', ';', 'case', 'default') && startsValue(words[n + 1])) {
      tip('js-lonely-return', w, 'Put what you give back on the same line as return.');
    }

    if (w.text === 'catch' && !member) {
      const body = is(n + 1, '(') ? words[n + 1].partner + 1 : n + 1;
      const end = words[body]?.partner;
      // A comment inside says why it is empty, and that is enough.
      if (is(body, '{') && end === body + 1 && !text.slice(words[body].end, words[end].start).trim()) tip('js-hidden-error', over(n, end), 'Say what went wrong, at least with console.error(error).');
    }

    if ((w.text === 'innerHTML' || w.text === 'outerHTML') && member && is(n + 1, '=', '+=') && !plainText(n + 2)) {
      tip('js-html-from-text', w, 'For words, use textContent. It shows the text and never runs it.');
    }
    if (w.text === 'eval' && !member && is(n + 1, '(') && !is(n - 1, 'function')) tip('js-eval', w, 'There is nearly always another way. For data, use JSON.parse.');
  });
  return done();

  /** go() with nothing in the brackets, and nothing after it. go(1) may well hand back a function, so it is left alone. */
  function calledAt(n) {
    let end = n;
    while (is(end + 1, '.') && words[end + 2]?.type === 'name') end += 2;
    if (is(end + 1, '(') && is(end + 2, ')') && (is(end + 3, ')', ',', ';', '}') || !words[end + 3] || words[end + 3].line > words[end + 2].line && !is(end + 3, '.', '?.', '('))) {
      const name = text.slice(words[n].start, words[end].end);
      tip('js-called-too-soon', over(n, end + 2), `Leave the ( ) off: write ${name}, not ${name}().`);
    }
  }
  /** Is everything up to the end of this line of code fixed text, with nothing put into it? */
  function plainText(n) {
    for (let k = n; words[k] && !is(k, ';', '}', ')'); k++) {
      if (k > n && words[k].line > words[k - 1].line && !is(k, '+') && !is(k - 1, '+')) break;
      if (words[k].type === 'template' && words[k].text.endsWith('${')) return false;
      if (words[k].type === 'name' || words[k].type === 'number') return false;
    }
    return true;
  }
}

/** Could this begin a value? A new statement, like const or if, means the lonely return was on purpose. */
function startsValue(w) {
  if (w.type === 'name') return !['const', 'let', 'var', 'if', 'for', 'while', 'return', 'function', 'class', 'switch', 'try', 'throw', 'do', 'break', 'continue', 'import', 'export'].includes(w.text);
  return w.type !== 'sign' || ['(', '[', '{', '!', '-', '+'].includes(w.text);
}
