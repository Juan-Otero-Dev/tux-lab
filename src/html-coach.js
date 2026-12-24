// The HTML coach. It reads a page and says what to fix, and why it matters, in words a beginner knows.
import { EMPTY, lineAt, readHtml } from './read-html.js';

// HTML lets you leave these closing tags out.
const OPTIONAL = new Set(['html', 'head', 'body', 'p', 'li', 'dt', 'dd', 'tr', 'td', 'th', 'thead', 'tbody', 'tfoot', 'option', 'optgroup', 'colgroup', 'caption', 'rt', 'rp']);
const NO_LABEL_NEEDED = new Set(['hidden', 'submit', 'reset', 'button', 'image']);

/** kind: "broken" = the page won't do what you wrote. "people" = somebody is left out. "better" = works, but there is a nicer way. */
export const LESSONS = {
  'tag-unfinished': { kind: 'broken', skill: 'tags', why: 'The browser reads on until it finds the end, so it swallows what comes after.' },
  'tag-not-closed': { kind: 'broken', skill: 'tags', why: 'Everything after it ends up inside it, so styles and layout spread further than you meant.' },
  'tag-extra-close': { kind: 'broken', skill: 'tags', why: 'The browser ignores it. It often means a tag above was deleted or closed twice.' },
  'id-twice': { kind: 'broken', skill: 'tags', why: 'An id is a name for one thing. Links, labels and scripts only find the first.' },
  'image-needs-alt': { kind: 'people', skill: 'images', why: 'People who can\'t see the picture hear these words instead. They also show if the picture doesn\'t load.' },
  'field-needs-label': { kind: 'people', skill: 'forms', why: 'A screen reader can\'t say what to type here. A label also gives everyone a bigger spot to tap.' },
  'link-goes-nowhere': { kind: 'people', skill: 'links', why: 'It looks like a link but doesn\'t go anywhere, and the keyboard may skip it.' },
  'page-needs-language': { kind: 'people', skill: 'page', why: 'Screen readers use it to pick the right voice, and browsers use it to offer a translation.' },
  'heading-skipped': { kind: 'people', skill: 'headings', why: 'Many people jump from heading to heading. A missing level sounds like a missing part.' },
  'click-needs-button': { kind: 'better', skill: 'buttons', why: 'A real button already works with the keyboard and tells people it can be pressed.' },
};

/** The tips for a page, in the order they appear: { rule, kind, skill, line, start, end, say, why }. */
export function coachHtml(text) {
  const { tags, unfinished } = readHtml(text);
  const tips = [];
  const tip = (rule, { start, end = text.length }, say) => tips.push({ rule, ...LESSONS[rule], line: lineAt(text, start), start, end, say });

  const labelled = new Set(tags.filter(t => t.name === 'label' && !t.close && t.attrs.get('for')).map(t => t.attrs.get('for')));
  const ids = new Set();
  const open = [];
  let heading = 0;

  for (const t of tags) {
    if (t.close) {
      if (EMPTY.has(t.name)) { tip('tag-extra-close', t, `<${t.name}> never needs a closing tag. Take </${t.name}> out.`); continue; }
      const at = open.findLastIndex(o => o.name === t.name);
      if (at === -1) { tip('tag-extra-close', t, `</${t.name}> closes a tag that isn't open. Take it out.`); continue; }
      for (const left of open.splice(at).slice(1)) notClosed(left);
      continue;
    }
    const has = name => (t.attrs.get(name) ?? '').trim() !== '';
    const inside = name => open.some(o => o.name === name);

    const id = t.attrs.get('id');
    if (id && ids.has(id)) tip('id-twice', t, `Two things are called "${id}". Give this one its own id.`);
    if (id) ids.add(id);

    if (t.name === 'html' && !has('lang')) tip('page-needs-language', t, 'Say which language the page is in, like <html lang="en">.');

    // alt="" is right for a picture that is only decoration, so only a missing alt is a problem.
    if (t.name === 'img' && !t.attrs.has('alt')) tip('image-needs-alt', t, 'Say what the picture shows, like alt="A red bicycle". If it is only decoration, write alt="".');

    const type = (t.attrs.get('type') ?? 'text').toLowerCase();
    if ((t.name === 'input' && !NO_LABEL_NEEDED.has(type) || t.name === 'select' || t.name === 'textarea') &&
        !has('aria-label') && !has('aria-labelledby') && !has('title') && !labelled.has(id) && !inside('label')) {
      tip('field-needs-label', t, id ? `Give it a label: <label for="${id}">What goes here</label>.` : 'Give it an id, and a label with the same name in "for".');
    }

    // A link with a name or id and no href is an old way to mark a place, so it is left alone.
    const href = t.attrs.get('href')?.trim();
    if (t.name === 'a' && (href === '' || href === '#' || href === undefined && !has('id') && !has('name'))) {
      tip('link-goes-nowhere', t, 'Put the address in href. If it does something on this page, use a <button>.');
    }

    const level = /^h([1-6])$/.exec(t.name)?.[1];
    if (level) {
      if (heading && level > heading + 1) tip('heading-skipped', t, `This jumps from <h${heading}> to <h${level}>. Use <h${heading + 1}>.`);
      heading = +level;
    }

    if ((t.name === 'div' || t.name === 'span') && t.attrs.has('onclick') && !has('role')) tip('click-needs-button', t, `People click this <${t.name}>. Make it a <button>.`);

    // "/>" only closes a tag inside a drawing. On a <div/> the browser ignores the slash.
    if (!EMPTY.has(t.name) && !(t.self && (inside('svg') || inside('math')))) open.push(t);
  }
  if (unfinished) tip('tag-unfinished', unfinished, unfinished.what === 'comment' ? 'This comment never ends. Close it with -->.' : 'This tag isn\'t finished. Close it with >, and check that its quotes come in pairs.');
  else for (const left of open) notClosed(left);

  function notClosed(t) {
    if (!OPTIONAL.has(t.name)) tip('tag-not-closed', t, `<${t.name}> is never closed. Add </${t.name}> where it should end.`);
  }
  return tips.sort((a, b) => a.start - b.start);
}
