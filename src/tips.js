// What every coach hands back: the tips for a text, in the order they appear in it.
import { lineAt } from './read-html.js';

/**
 * A lesson's kind: "broken" = it won't do what you wrote. "danger" = somebody could misuse your page.
 * "people" = somebody is left out. "better" = it works, but there is a nicer way.
 */
export function teller(text, lessons) {
  const tips = [];
  return {
    tip(rule, { start, end = text.length }, say) { tips.push({ rule, ...lessons[rule], line: lineAt(text, start), start, end, say }); },
    done: () => tips.sort((a, b) => a.start - b.start),
  };
}
