# Tux Lab

Write a web page, and a coach tells you what to fix and why, in plain words.

I first built Tux Lab in December 2025, inside my own website. This is the 2026 rebuild, made from scratch and in small steps.

**Working now:** the HTML coach. It reads a page the way a browser does and gives ten kinds of tips:

- **Broken:** a tag that is never finished, never closed or closed twice, or one id used for two things.
- **Leaves people out:** a picture with no description, a form field with no label, a link that goes nowhere, a page that doesn't say its language, a skipped heading.
- **Could be better:** a clickable `<div>` that should be a button.

**Next:** the CSS coach, the JavaScript coach, a page to write in with a live view, and a record of what you have learned.

## Try it

```sh
node -e "import('./src/html-coach.js').then(c => console.log(c.coachHtml('<img src=\"bike.png\">')))"
npm test
```

It needs Node 22 and nothing else.

## License

Free to use, change and share for anything that is not commercial: [PolyForm Noncommercial 1.0.0](LICENSE).
Business use needs a license: https://www.madastack.com/licensing
