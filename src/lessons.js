// The pages to practise on. Each one looks nearly right, and has a few real mistakes of one kind.
const BIKES = {
  title: 'Bike shop', about: 'It looks fine. Somebody who can\'t see it, or can\'t use a mouse, gets stuck.', start: 'html',
  html: `<!doctype html>
<html>
<head>
  <title>Pedal &amp; Co.</title>
</head>
<body>
  <header>
    <b>Pedal &amp; Co.</b>
    <a href="#">Find a shop</a>
  </header>
  <main>
    <h1>Go the long way home.</h1>
    <p>City bikes, built by hand and tuned for life.</p>
    <img src="art/bike.svg">
    <h3>Hear about new bikes</h3>
    <form>
      <input id="mail" type="email" placeholder="you@example.com">
      <button>Tell me</button>
    </form>
  </main>
</body>
</html>
`,
  css: `body {
  margin: 0;
  background: #d6ebe4;
  color: #12242b;
  font: 18px/1.5 "Avenir Next", "Segoe UI", sans-serif;
}
header {
  display: flex;
  justify-content: space-between;
  padding: 20px 28px;
}
a { color: inherit; }
main { padding: 12px 28px 0; }
h1 { margin: 0; font-size: clamp(2.4rem, 9vw, 4.6rem); line-height: 1; letter-spacing: -0.03em; max-width: 9em; }
h2, h3 { margin: 24px 0 8px; font-size: 1.2rem; }
img { display: block; width: calc(100% + 56px); max-width: none; margin: 8px -28px 0; }
form { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding-bottom: 36px; }
input, button { padding: 12px 16px; border: 2px solid #12242b; border-radius: 0; font: inherit; }
input { flex: 1 1 12em; min-width: 0; background: #fff; }
button { background: #12242b; color: #fff; }
`,
  js: `const form = document.querySelector('form');

form.addEventListener('submit', (event) => {
  event.preventDefault();
  form.textContent = 'Thank you. See you on the road.';
});
`,
};

const CAFE = {
  title: 'Café menu', about: 'The prices are hard to read, and one color never shows up.', start: 'css',
  html: `<!doctype html>
<html lang="en">
<head>
  <title>Night Owl Café</title>
</head>
<body>
  <img src="art/cup.svg" alt="">
  <h1>Night Owl Café</h1>
  <p class="hours">Open from six until very late</p>
  <ul>
    <li>Flat white <span>3.80</span></li>
    <li>Hot chocolate <span>4.20</span></li>
    <li>Cinnamon bun <span>3.50</span></li>
    <li>Cheese toast <span>6.00</span></li>
  </ul>
  <p class="note">Ask us about nuts, milk and gluten.</p>
</body>
</html>
`,
  css: `body {
  margin: 0;
  padding: 40px 28px;
  background: #2b1510;
  color: #f3e3c8;
  font: 20px/1.4 Georgia, serif;
}
img { width: 150px; }
h1 {
  margin: 12px 0 0;
  font-size: clamp(2.4rem, 9vw, 4rem);
  line-height: 1.05;
}
.hours {
  margin: 8px 0 32px
  color: #e0a458;
}
ul { margin: 0; padding: 0; list-style: none; }
li {
  display: flex;
  justify-content: space-between;
  padding: 14px 0;
  border-top: 1px solid #6b3a2a;
}
span {
  padding: 0 12px;
  background: #4a2417;
  color: #8a5a44;
}
.note {
  font-size: 10px;
}
`,
  js: '',
};

const CLAPS = {
  title: 'Clap counter', about: 'It says ten before anybody claps, and the button does nothing.', start: 'js',
  html: `<!doctype html>
<html lang="en">
<head>
  <title>Clap counter</title>
</head>
<body>
  <p id="count">0</p>
  <button id="clap">Clap</button>
</body>
</html>
`,
  css: `body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 28px;
  background: #ffd23f;
  color: #1c1c3a;
  font-family: "Avenir Next", "Segoe UI", sans-serif;
  text-align: center;
}
#count {
  margin: 0;
  font-size: clamp(4rem, 22vw, 11rem);
  font-weight: 800;
  line-height: 0.9;
  letter-spacing: -0.05em;
}
button {
  justify-self: center;
  padding: 18px 44px;
  border: 0;
  border-radius: 999px;
  background: #1c1c3a;
  color: #fff;
  font: inherit;
  font-size: 1.4rem;
  font-weight: 700;
}
button:active { transform: scale(0.94); }
`,
  js: `const button = document.querySelector('#clap');
const count = document.querySelector('#count');
var claps = 0;

function clap() {
  claps = claps + 1;
  count.textContent = claps;
  if (claps = 10) {
    count.textContent = 'Ten!';
  }
}

button.addEventListener('click', clap());
`,
};

const BLANK = {
  title: 'Blank page', about: 'Start here and make anything.', start: 'html',
  html: `<!doctype html>
<html lang="en">
<head>
  <title>My page</title>
</head>
<body>
  <h1>Hello</h1>
</body>
</html>
`,
  css: `body {
  margin: 40px;
  font: 18px/1.5 system-ui, sans-serif;
}
`,
  js: '',
};

export const LESSONS = { 'Fix these': { bikes: BIKES, cafe: CAFE, claps: CLAPS }, 'Your own': { blank: BLANK } };
