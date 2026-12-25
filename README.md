<div align="center">

<img src="public/icon.svg" width="72" alt="">

# Voocl landing page

**The website of [Voocl](https://github.com/sahaniindrajit/voocl), open-source voice dictation for Windows, macOS and Linux.**

[Open the page](https://sahaniindrajit.github.io/voocl-landing/) · [The app](https://github.com/sahaniindrajit/voocl) · [User guide](https://github.com/sahaniindrajit/voocl/blob/main/docs/GUIDE.md) · [Report a problem](https://github.com/sahaniindrajit/voocl/issues)

<img src=".github/page.webp" width="820" alt="The first screen of the page: “Just talk. It’s typed.” in a large serif, with the last word marked in mint, above the Voocl window">

</div>

## The idea

The page is a proofread sentence. A red line strikes out what you said by mistake, and mint marks what's typed. Everything else stays quiet: a serif for the headlines, a sans for the rest, and the app's real window.

- **The first button** downloads the file for the visitor's own system, and that system comes first in the list below. On a phone it sends the page to a computer instead.
- **Scroll** to the sentence, and its slips are struck out.

Nothing moves for visitors who ask for less motion, and the page also works without JavaScript.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
npm install
npm run dev
```

The page is then at http://localhost:5173.

| Command                | What it does                                   |
| ---------------------- | ---------------------------------------------- |
| `npm run dev`          | Runs the page and reloads it when files change |
| `npm run build`        | Checks the types and builds into `dist/`       |
| `npm run preview`      | Serves the built page                          |
| `npm run format`       | Formats all files                              |
| `npm run format:check` | Checks the formatting                          |

It's built with Vite, TypeScript and CSS, without a framework or any runtime dependencies.

## Put it online

Every push to `main` publishes the page to GitHub Pages, at https://sahaniindrajit.github.io/voocl-landing/. The repository needs **GitHub Actions** as the source under **Settings → Pages**.

`dist/` is a static site with relative paths, so it also works on any other host and in any folder. Give the build the address of the page, so that shared links show the picture in `public/og.png`:

```bash
SITE=https://example.com npm run build
```

## Where things are

| Part                                           | File            |
| ---------------------------------------------- | --------------- |
| Text, structure and download links             | `index.html`    |
| Colors, type and layout                        | `src/style.css` |
| The visitor's system, and when the slips go    | `src/main.ts`   |
| Screenshots of the app and logos of other apps | `src/assets/`   |

## Downloads

The buttons link to the newest published release of the app (drafts and pre-releases don't count). Every release needs these files:

- `voocl-windows-amd64.exe`
- `voocl-macos.zip`
- `voocl-linux-amd64.deb`, `voocl-linux-amd64.rpm` and `voocl-linux-amd64.AppImage`
- `checksums.txt`

If a file name changes, update `index.html`.

## License

[GPL-3.0](LICENSE) © Indrajit Sahani

The typefaces are [Newsreader](https://github.com/productiontype/Newsreader) and [Instrument Sans](https://github.com/Instrument/instrument-sans), under the SIL Open Font License. Names and logos of other apps and systems belong to their owners.
