<div align="center">

<img src="public/icon.svg" width="72" alt="">

# Voocl landing page

**The website of [Voocl](https://github.com/sahaniindrajit/voocl), open-source voice dictation for Windows, macOS and Linux.**

[Open the page](https://sahaniindrajit.github.io/voocl-landing/) · [The app](https://github.com/sahaniindrajit/voocl) · [User guide](https://github.com/sahaniindrajit/voocl/blob/main/docs/GUIDE.md) · [Report a problem](https://github.com/sahaniindrajit/voocl/issues)

<img src=".github/page.webp" width="820" alt="The first screen of the page: “Just talk” in large letters made of upright bars, with a mint cursor behind them">

</div>

## The idea

Everything big on the page is made of upright bars. Centered, they're a voice. Cut into pieces, they're letters. Voice is mint, text is black, and the slash of the logo is the cursor that writes.

- **Hold the keys**, on the page or on the keyboard, and the headline becomes a sound wave. Let go and it writes the next line.
- **Switch on the microphone**, say something, and keep a picture of your own voice.
- **Scroll**, and the slips leave the sentence.
- **Type your own words** at the end and keep them as a picture.

The microphone is only used after a click. The page measures how loud it is, and records and sends nothing.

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

| Part                                                       | File                             |
| ---------------------------------------------------------- | -------------------------------- |
| Text, structure and download links                         | `index.html`                     |
| Colors, type and layout                                    | `src/style.css`                  |
| What starts when, and the visitor's system                 | `src/main.ts`                    |
| The bars: cutting shapes into them, their springs          | `src/bars.ts`                    |
| A canvas that listens, writes and gives way to the pointer | `src/board.ts`                   |
| The first screen, its lines and the microphone             | `src/hero.ts`                    |
| The sentence that cleans itself up                         | `src/sentence.ts`                |
| The same sentence in every app                             | `src/apps.ts`                    |
| Where a voice goes in each mode                            | `src/flow.ts`                    |
| The visitor's own words, and pictures to keep              | `src/yours.ts`, `src/picture.ts` |

## Downloads

The buttons link to the newest published release of the app (drafts and pre-releases don't count). Every release needs these files:

- `voocl-windows-amd64.exe`
- `voocl-macos.zip`
- `voocl-linux-amd64.deb`, `voocl-linux-amd64.rpm` and `voocl-linux-amd64.AppImage`
- `checksums.txt`

If a file name changes, update `index.html`.

## License

[GPL-3.0](LICENSE) © Indrajit Sahani

The typeface is [Archivo](https://github.com/Omnibus-Type/Archivo), under the SIL Open Font License. Names and logos of other apps and systems belong to their owners.
