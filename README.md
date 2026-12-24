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

| Part                                       | File            |
| ------------------------------------------ | --------------- |
| Text, drawings and download links          | `index.html`    |
| Colors, type and layout                    | `src/style.css` |
| The first button, for the visitor's system | `src/main.ts`   |

## Downloads

The buttons link to the newest published release of `sahaniindrajit/voocl`. They work once that repository is public and has a published (not draft) release with these files:

`voocl-windows-amd64.exe`, `voocl-macos.zip`, `voocl-linux-amd64.deb`, `voocl-linux-amd64.rpm`, `voocl-linux-amd64.AppImage`, `checksums.txt`

If a file name changes, update `index.html`.
