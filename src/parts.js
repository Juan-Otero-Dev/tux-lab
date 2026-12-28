// Ready-made pieces to add to a page. They take their colors and type from the page they land in, and the coach finds nothing wrong with them.
// `wide` is how wide the part is drawn in the list to choose from; without it, as wide as its words.
// `small` tightens a big part there, so its words can still be read.
export const PARTS = {
  button: { title: 'Button', about: 'One thing to do',
    html: `<a class="button" href="/start">Get started</a>`,
    css: `.button {
  display: inline-block;
  padding: 12px 24px;
  border: 2px solid currentColor;
  border-radius: 999px;
  color: inherit;
  font-weight: 700;
  text-decoration: none;
}
.button:hover { text-decoration: underline; }` },
  menu: { title: 'Menu', about: 'Links to your other pages',
    html: `<nav class="menu" aria-label="Main">
  <a href="/">Home</a>
  <a href="/about">About</a>
  <a href="/contact">Contact</a>
</nav>`,
    css: `.menu {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 24px;
  padding: 16px 0;
}
.menu a { color: inherit; }` },
  card: { title: 'Card', wide: 300, about: 'A picture with a few words',
    html: `<article class="card">
  <img src="art/coffee.svg" alt="A cup of coffee">
  <h2>Coffee of the week</h2>
  <p>Dark, a little sweet, and gone by Friday.</p>
</article>`,
    css: `.card {
  max-width: 320px;
  margin: 24px 0;
  padding: 24px;
  border: 2px solid currentColor;
  border-radius: 16px;
}
.card img { display: block; width: 96px; margin: 0; }
.card h2 { margin: 12px 0 4px; }
.card p { margin: 0; }` },
  columns: { title: 'Three columns', wide: 290, small: '.columns { grid-template-columns: repeat(3, 1fr); gap: 14px; }', about: 'They stack on a phone',
    html: `<section class="columns">
  <div>
    <h2>Fast</h2>
    <p>Ready while you wait.</p>
  </div>
  <div>
    <h2>Fair</h2>
    <p>One price for everyone.</p>
  </div>
  <div>
    <h2>Friendly</h2>
    <p>Ask us anything.</p>
  </div>
</section>`,
    css: `.columns {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 24px;
  margin: 24px 0;
}
.columns h2 { margin: 0 0 4px; }
.columns p { margin: 0; }` },
  form: { title: 'Message form', wide: 230, small: '.message { gap: 8px; } .message label { gap: 2px; } .message input, .message textarea, .message button { height: 34px; padding: 4px; }', about: 'Let people write to you',
    html: `<form class="message">
  <label>Your name <input name="name" autocomplete="name"></label>
  <label>Your message <textarea name="message" rows="2"></textarea></label>
  <button>Send</button>
</form>`,
    css: `.message {
  display: grid;
  gap: 16px;
  max-width: 420px;
  margin: 24px 0;
}
.message label { display: grid; gap: 6px; }
.message input, .message textarea, .message button {
  box-sizing: border-box;
  width: 100%;
  padding: 12px;
  border: 2px solid currentColor;
  border-radius: 8px;
  background: none;
  color: inherit;
  font: inherit;
}` },
  questions: { title: 'Questions', wide: 330, about: 'Answers that open and close',
    html: `<section class="questions">
  <h2>Good to know</h2>
  <details open>
    <summary>When are you open?</summary>
    <p>Every day from nine to five.</p>
  </details>
  <details>
    <summary>Can I bring my dog?</summary>
    <p>Yes. There is a bowl of water by the door.</p>
  </details>
</section>`,
    css: `.questions { margin: 24px 0; }
.questions details { padding: 14px 0; border-top: 1px solid currentColor; }
.questions summary { font-weight: 700; cursor: pointer; }
.questions p { margin: 8px 0 0; }` },
  quote: { title: 'Quote', wide: 330, about: 'What somebody said',
    html: `<blockquote class="quote">
  <p>I came in for one coffee and stayed until lunch.</p>
  <footer>A regular</footer>
</blockquote>`,
    css: `.quote { max-width: 24em; margin: 32px 0; }
.quote p { margin: 0 0 8px; font-size: 1.6em; line-height: 1.25; }` },
  table: { title: 'Table', wide: 320, about: 'Times, prices, sizes',
    html: `<table class="times">
  <caption>Opening times</caption>
  <tr><th scope="row">Monday to Friday</th><td>9 to 5</td></tr>
  <tr><th scope="row">Saturday</th><td>10 to 4</td></tr>
  <tr><th scope="row">Sunday</th><td>Closed</td></tr>
</table>`,
    css: `.times { width: 100%; max-width: 420px; margin: 24px 0; border-collapse: collapse; text-align: left; }
.times caption { padding-bottom: 8px; font-weight: 700; text-align: left; }
.times th, .times td { padding: 10px 0; border-top: 1px solid currentColor; font-weight: 400; }` },
};

/**
 * Where a part goes in the HTML: on the empty line the cursor is on, or else at the end of the page.
 * Returns what to replace, { from, to, text }, and `at`, where the part's first tag will start.
 */
export function place(html, cursor, part) {
  const from = html.lastIndexOf('\n', cursor - 1) + 1, end = html.indexOf('\n', cursor), to = end < 0 ? html.length : end;
  const body = /<body\b[^>]*>/i.exec(html), close = html.search(/<\/body\s*>/i);
  const inside = from > (body ? body.index : -1) && (close < 0 || to < close);
  if (html && inside && !html.slice(from, to).trim()) {
    const next = /^[^\S\n]*(?=\S)/m.exec(html.slice(to + 1))?.[0] ?? '', closes = /^\s*<\//.test(html.slice(to + 1));
    return put(from, to, html.slice(from, to) || next + (closes ? '  ' : ''), '');
  }
  const main = html.toLowerCase().lastIndexOf('</main'), stop = main >= 0 ? main : close >= 0 ? close : html.length;
  const line = html.lastIndexOf('\n', stop - 1) + 1, before = html.slice(line, stop);
  if (stop === html.length) return put(stop, stop, '', '\n', html && !html.endsWith('\n') ? '\n' : '');
  if (before.trim()) return put(stop, stop, '', '\n', '\n');                     // the closing tag shares its line with something
  return put(line, line, `${before}  `, '\n');

  function put(a, b, indent, after, first = '') {
    return { from: a, to: b, text: first + part.html.replace(/^/gm, indent) + after, at: a + first.length + indent.length };
  }
}
