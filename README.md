# Tux Lab

Write a web page, and a coach tells you what to fix and why, in plain words.

I first built Tux Lab in December 2025, inside my own website. This is the 2026 rebuild, made from scratch and in small steps.

**Working now:** the HTML coach reads a page the way a browser does. It finds tags that are never finished, never closed or closed twice,
ids used for two things, pictures with no description, form fields with no label, links that go nowhere, pages that don't say
their language, skipped headings, and a clickable `<div>` that should be a button.

The CSS coach finds missing braces and semicolons, colors the browser can't read, words too close in color to the page behind them,
tiny text, a hidden keyboard outline, fonts with no backup, `!important`, and one thing styled in two places.

The JavaScript coach finds the slips that puzzle people most: a missing bracket, `=` where `===` was meant, `go()` where a click needs
`go`, a `return` with its value on the next line, an error that is caught and hidden, and text from visitors put into the page as code.
It also points out `==` and `var`.

It keeps score of what you have learned. A lesson counts when you fix the problem, not when you delete the thing it was about.

**Next:** a page to write in, with a live view.

## Try it

```sh
node -e "import('./src/coach.js').then(c => console.log(c.coach({ html: '<img src=\"bike.png\">', js: 'if (a = 1) go()' })))"
npm test
```

It needs Node 22 and nothing else.

## License

Free to use, change and share for anything that is not commercial: [PolyForm Noncommercial 1.0.0](LICENSE).
Business use needs a license: https://www.madastack.com/licensing
