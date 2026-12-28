# Tux Lab

Write a web page, and a coach tells you what to fix and why, in plain words.

Leave one semicolon out of a style sheet and the browser says nothing. Two lines quietly stop working, and a beginner
is left staring at a page that looks a bit wrong, with no idea where to start.

Tux Lab shows the page live beside the code, and gives one tip at a time: what to do, why it matters, and a button that
goes to the line.

![A missing semicolon is added and the opening hours turn gold, faint prices are made readable, a line is found by clicking the page, and a table is added](docs/demo.gif)

## Try it

You need a browser and any static file server. From the project folder:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000. There is nothing to install, and what you write stays in your browser.

Three pages are waiting to be fixed: a bike shop, a café menu and a clap counter. Each looks nearly right. There is a
blank page too, for making your own.

## What the coach looks for

| In | It finds |
|---|---|
| HTML | tags that are never closed, pictures with no description, form fields with no label, links that go nowhere, skipped headings |
| CSS | a missing brace or semicolon, words too close in color to what is behind them, tiny text, a hidden keyboard outline |
| JavaScript | `=` where `===` was meant, `go()` where a click needs `go`, a missing bracket, an error that is caught and hidden |

What stops the page comes first. Then what isn't safe, what leaves somebody out, and what could be nicer. Every tip says
which of these it is in words and with a shape, so the color is never the only clue.

## Find your way around

- **Pick on the page:** click anything in the live page and the editor goes to the line that made it.
- **Add a part:** a button, a menu, a form and five more. Each is shown in your own page's colors before you add it.
- **What you know:** fix the same kind of problem three times and it counts as known. Deleting the thing it was about doesn't count.

## Your code can't break the lab

The live page runs in a frame that can't reach the lab or anything it has saved. A `while` or `for` loop that never
ends is stopped after a second and a half, and the coach says so. An error in your script shows up with its line number.

## What it doesn't do

It reads code the way a careful friend would, not the way a browser does. It can miss things, and "nothing to fix" means
the coach found nothing, not that the page is perfect. It knows plain HTML, CSS and JavaScript, and no frameworks.

## How it's made

Plain JavaScript modules, with nothing to build and nothing to install. The tests need Node 22:

```sh
npm test
```

I first built Tux Lab in December 2025, inside my own website. This is the 2026 rebuild, made from scratch and in small
steps. [Interview notes](INTERVIEW-NOTES.md) explain the choices.

## License

Free to use, change and share for anything that is not commercial: [PolyForm Noncommercial 1.0.0](LICENSE).
Business use needs a license: https://www.madastack.com/licensing

Made by Juan Otero.
