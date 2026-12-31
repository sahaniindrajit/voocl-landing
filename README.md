<div align="center">

<img src="public/icon.svg" width="72" alt="">

# Voocl landing page

**The website of [Voocl](https://github.com/sahaniindrajit/voocl), open-source voice dictation for Windows, macOS and Linux.**

[Open the page](https://sahaniindrajit.github.io/voocl-landing/) · [The app](https://github.com/sahaniindrajit/voocl) · [User guide](https://github.com/sahaniindrajit/voocl/blob/main/docs/GUIDE.md) · [Report a problem](https://github.com/sahaniindrajit/voocl/issues)

<img src=".github/page.webp" width="820" alt="The first screen of the page: “Just talk. It’s typed.” in a large serif, between a microphone and two keys printed in green dots">

</div>

## The idea

The page follows our [design system](https://github.com/sahaniindrajit/design-guide), in its **Press** direction: one ink, flat blocks of colour, large serif headlines and pictures printed in dots. The ink is the pine of the logo.

A microphone reaches for two keys. At the end of the page it gets there.

- **The first button** downloads the file for the visitor's own system, and that system comes first in the list below. On a phone it sends the page to a computer instead.
- **Light and Dark** above the window show it in either look.

The page is still, and it also works without JavaScript.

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
| `npm run print`        | Draws the dotted pictures again                |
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

| Part                                           | File                 |
| ---------------------------------------------- | -------------------- |
| Text, structure and download links             | `index.html`         |
| What's only true for Voocl: its ink and layout | `src/style.css`      |
| Copies of the design system's styles and fonts | `src/design-system/` |
| The visitor's system, the tabs and the menu    | `src/main.ts`        |
| The dotted pictures, as code                   | `scripts/print.mjs`  |
| Pictures, screenshots and logos of other apps  | `src/assets/`        |

## Downloads

The buttons link to the newest published release of the app (drafts and pre-releases don't count). Every release needs these files:

- `voocl-windows-amd64.exe`
- `voocl-macos.zip`
- `voocl-linux-amd64.deb`, `voocl-linux-amd64.rpm` and `voocl-linux-amd64.AppImage`
- `checksums.txt`

If a file name changes, update `index.html`.

## License

[GPL-3.0](LICENSE) © Indrajit Sahani

The typefaces are Newsreader, Geist and Geist Mono, under the SIL Open Font License. The icons are from [Lucide](https://lucide.dev), under the ISC License. Names and logos of other apps and systems belong to their owners.
