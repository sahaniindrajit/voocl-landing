# Voocl landing page

The website of [Voocl](https://github.com/sahaniindrajit/voocl), voice dictation for Windows, macOS and Linux.

It's a static page: Vite, TypeScript and CSS, with no runtime dependencies.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # into dist/, ready for any static host
npm run preview    # serves dist/
```

Shared links show a picture (`public/og.png`) if the build knows the address of the page:

```bash
SITE=https://example.com npm run build
```

## Where things are

Everything big on the page is made of upright bars: centered they're a voice, cut in pieces they're letters. Voice is mint, text is black.

| Part                                                       | File                             |
| ---------------------------------------------------------- | -------------------------------- |
| Text, structure and download links                         | `index.html`                     |
| Colors, type and layout                                    | `src/style.css`                  |
| The bars: cutting shapes into them, their springs          | `src/bars.ts`                    |
| A canvas that listens, writes and gives way to the pointer | `src/board.ts`                   |
| The first screen, its lines and the microphone             | `src/hero.ts`                    |
| The sentence that cleans itself up                         | `src/sentence.ts`                |
| The same sentence in every app                             | `src/apps.ts`                    |
| Where a voice goes in each mode                            | `src/flow.ts`                    |
| The visitor's own words, and pictures to keep              | `src/yours.ts`, `src/picture.ts` |

The microphone is only used after a click, only measured for its loudness, and nothing is recorded or sent.

## Downloads

The buttons link to the newest published release of `sahaniindrajit/voocl`. They work once that repository is public and has a published (not draft) release with these files:

`voocl-windows-amd64.exe`, `voocl-macos.zip`, `voocl-linux-amd64.deb`, `voocl-linux-amd64.rpm`, `voocl-linux-amd64.AppImage`, `checksums.txt`

If a file name changes, update `index.html`.
