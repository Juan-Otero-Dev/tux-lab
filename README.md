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

And there is a page to do it all in: code on one side, your page live on the other, and the coach underneath with one tip at a
time. Click something on the page to find its code, or add a ready-made part.

**Next:** a proper introduction, with a demo.

## Try it

You need a browser and any static file server. From the project folder:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000. The tests need Node 22 and nothing else: `npm test`.

## License

Free to use, change and share for anything that is not commercial: [PolyForm Noncommercial 1.0.0](LICENSE).
Business use needs a license: https://www.madastack.com/licensing
