// A code editor made of a plain textarea with colored text drawn behind it. The textarea stays real, so
// typing, undo, selection and screen readers all work the way the browser already does them.
import { byLine } from './highlight.js';

export function createEditor(root, color, changed) {
  const area = Object.assign(document.createElement('textarea'), { spellcheck: false, ariaLabel: root.dataset.label, wrap: 'off', autocapitalize: 'off', autocomplete: 'off' });
  const code = Object.assign(document.createElement('div'), { className: 'code', ariaHidden: 'true' });
  const sheet = Object.assign(document.createElement('div'), { className: 'sheet' });
  sheet.append(code, area);
  root.append(sheet);
  let marks = [];

  // Each line is its own row, which numbers itself and can be marked. A line's indent draws as faint guides.
  function draw() {
    code.innerHTML = byLine(color(area.value)).map((row) => {
      const indent = /^ */.exec(row)[0].length;
      return `<div class="line"><span class="indent">${' '.repeat(indent)}</span>${row.slice(indent)}</div>`;
    }).join('');
    mark();
  }
  const mark = () => { for (const [line, kind] of marks) code.children[line - 1]?.classList.add(kind); };
  // Fade the right edge while there is more code past it, so a long line never looks like it just stops.
  const edge = () => root.parentElement.classList.toggle('more', root.scrollLeft + root.clientWidth < root.scrollWidth - 2);
  root.addEventListener('scroll', edge, { passive: true });
  new ResizeObserver(edge).observe(root);
  new ResizeObserver(edge).observe(sheet);
  area.addEventListener('input', () => { draw(); changed(); });

  return {
    get value() { return area.value; },
    set value(text) { marks = []; area.value = text; draw(); root.scrollTo(0, 0); },
    /** Mark lines: [[line, class], ...]. Replaces the marks from before. */
    set marks(list) {
      for (const [line, kind] of marks) code.children[line - 1]?.classList.remove(kind);
      marks = list;
      mark();
    },
    show(line) {
      const row = code.children[line - 1];
      if (row) root.scrollTo({ top: row.offsetTop - root.clientHeight / 3, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    },
    /** Is this line in sight? */
    sees(line) {
      const top = 10 + (line - 1) * 20 - root.scrollTop;          // the same sizes as in style.css
      return top >= 0 && top + 20 <= root.clientHeight;
    },
    get cursor() { return area.selectionStart; },
    /** Type this in place of what is between `from` and `to`. The browser's own undo takes it back. */
    type(from, to, text) {
      area.focus({ preventScroll: true });
      area.setSelectionRange(from, to);
      document.execCommand('insertText', false, text);
    },
    /** Put the cursor at this place in the text, ready to type. */
    goTo(at, line) {
      area.focus({ preventScroll: true });
      area.setSelectionRange(at, at);
      this.show(line);
    },
  };
}
