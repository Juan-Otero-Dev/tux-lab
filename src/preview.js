// Put the three parts together into one page: once for the live view, and once as a plain file to keep.
import { readJs } from './read-js.js';

// Runs first inside the live view. It passes on errors and console messages, stops loops that never end, and keeps
// links and forms from leaving. The live view has no access to the lab's own page.
const helper = ({ scroll, pick, at }) => `(()=>{let left=200,since=0;const tell=m=>{if(left-->0)parent.postMessage({lab:1,...m},'*')};`
  + `const show=v=>{try{return typeof v==='string'?v:v instanceof Error?String(v):v instanceof Element?'<'+v.localName+'>':JSON.stringify(v)??String(v)}catch{return String(v)}};`
  + `for(const kind of['log','info','warn','error']){const was=console[kind];console[kind]=(...all)=>{tell({kind,text:all.map(show).join(' ')});was.apply(console,all)}}`
  + `addEventListener('error',e=>{if(e.message)tell({kind:'error',text:e.message==='Script error.'?'A script inside the HTML went wrong.':e.message.replace(/^Uncaught /,''),line:e.filename.startsWith('blob:')?e.lineno:0})});`
  + `addEventListener('unhandledrejection',e=>tell({kind:'error',text:show(e.reason)}));`
  + `window.tuxStop=()=>{const now=performance.now();if(!since){since=now;setTimeout(()=>since=0)}if(now-since>1500)throw new Error('This loop never ends, so Tux Lab stopped it.');return true};`
  + `addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a||e.defaultPrevented)return;e.preventDefault();const to=a.getAttribute('href');`
  + `if(to[0]==='#')(to==='#'?document.documentElement:document.getElementById(to.slice(1)))?.scrollIntoView();else tell({kind:'info',text:'This link goes to '+to})});`
  + `addEventListener('submit',e=>{if(!e.defaultPrevented){e.preventDefault();tell({kind:'info',text:'This form would be sent now.'})}});`
  + `addEventListener('scroll',()=>parent.postMessage({lab:1,scroll:scrollY},'*'));addEventListener('load',()=>{scrollTo(0,${Number(scroll) || 0});document.querySelector('[data-tux="${Number(at ?? -1)}"]')?.scrollIntoView({block:'center'})});`
  + picker(pick) + '})();';

// Picking: a frame follows the pointer, and a click sends back where in the HTML that element was written.
const picker = on => `let picking=${!!on},box;const found=e=>picking&&e.target instanceof Element?e.target.closest('[data-tux]'):null;`
  + `const draw=el=>{if(!box){box=document.createElement('div');box.style.cssText='all:initial;position:fixed;z-index:2147483647;pointer-events:none;outline:3px solid #1473e6;box-shadow:0 0 0 5px #fff';`
  + `const name=document.createElement('b');name.style.cssText='all:initial;position:absolute;left:-3px;padding:2px 8px;background:#1473e6;color:#fff;font:600 13px/20px system-ui;white-space:nowrap';box.append(name)}`
  + `if(!el)return box.remove();const r=el.getBoundingClientRect();Object.assign(box.style,{left:r.x+'px',top:r.y+'px',width:r.width+'px',height:r.height+'px'});`
  + `box.firstChild.textContent=el.localName;box.firstChild.style.top=r.y>30?'-27px':'3px';document.documentElement.append(box)};`
  + `addEventListener('pointermove',e=>{if(picking)draw(found(e))});addEventListener('focusin',e=>{if(picking)draw(found(e))});document.addEventListener('pointerleave',()=>draw());addEventListener('scroll',()=>box?.remove());`
  + `for(const type of['pointerdown','mousedown','click'])addEventListener(type,e=>{if(!picking)return;e.stopImmediatePropagation();if(type!=='click')return;e.preventDefault();const el=found(e);if(el){draw(el);parent.postMessage({lab:1,picked:+el.dataset.tux},'*')}},true);`
  + `addEventListener('keydown',e=>{if(picking&&e.key==='Escape')parent.postMessage({lab:1,picked:-1},'*')});`
  + `addEventListener('message',e=>{if(e.source===parent&&'pick' in e.data){picking=e.data.pick;draw()}});`;

// Every tag in the body remembers where in the HTML it was written.
const WHERE = /<!--[^]*?-->|<(script|style|title)\b[^]*?<\/\1\s*>|<(?!(?:html|head|meta|link|base)\b)([a-z][\w-]*)(?=[\s/>])/gi;
const remember = html => html.replace(WHERE, (tag, _, name, at) => name ? `${tag} data-tux="${at}"` : tag);

function join(html, first, last) {
  // right after <head>, or after the doctype, so the browser still sees the doctype first
  const at = /<head(\s[^>]*)?>/i.exec(html) ?? /^\s*<!doctype[^>]*>(\s*<html(\s[^>]*)?>)?/i.exec(html);
  const place = at ? at.index + at[0].length : 0;
  return html.slice(0, place) + first + html.slice(place) + last;
}
// a closing tag inside a string would end the style or script early
const style = (css = '') => css.trim() && `<style>${css.replace(/<\/(style)/gi, '<\\/$1')}</style>`;
const script = (js = '') => js.trim() && `<script>${js.replace(/<\/(script)/gi, '<\\/$1')}</script>`;

/** The page for the live view. `scroll` is where it was before, `pick` turns picking on, and `at` is a place in the HTML to scroll to. */
export function compose({ html = '', css = '', js = '' }, view = {}) {
  const guarded = remember(html).replace(/(<script\b[^>]*>)([^]*?)(?=<\/script)/gi, (_, tag, code) => tag + guard(code));
  // The script gets an address of its own. Its errors then carry the learner's own line numbers, and Safari shows them at all.
  const code = JSON.stringify(guard(js)).replace(/</g, '\\x3c');
  const own = js.trim() && `<script>document.write('<script src="'+URL.createObjectURL(new Blob([${code}],{type:'text/javascript'}))+'"><\\/script>')</script>`;
  return join(guarded, `<script>${helper(view)}</script>${style(css)}`, own);
}

/** The page as one file to keep, with nothing of the lab in it. */
export const file = ({ html = '', css, js }) => join(html, style(css), script(js));

/** The same script, with a check in every while and for loop, so one that never ends can't freeze the browser. Lines stay where they are. */
export function guard(js) {
  const { words } = readJs(js), checks = [];
  words.forEach(({ text }, i) => {
    if ((text !== 'while' && text !== 'for') || words[i - 1]?.text === '.' || words[i + 1]?.text !== '(') return;
    if (text === 'while') return checks.push([words[i + 1].end, 'tuxStop(),']);
    for (let k = i + 1, depth = 0; k < words.length; k++) {
      if ('([{'.includes(words[k].text)) depth++;
      else if (')]}'.includes(words[k].text) && --depth === 0) return;            // for (x of list) ends by itself
      else if (words[k].text === ';' && depth === 1) return checks.push([words[k].end, words[k + 1]?.text === ';' ? 'tuxStop()' : 'tuxStop(),']);
    }
  });
  let out = '', last = 0;
  for (const [at, check] of checks.sort((a, b) => a[0] - b[0])) { out += js.slice(last, at) + check; last = at; }
  return out + js.slice(last);
}
