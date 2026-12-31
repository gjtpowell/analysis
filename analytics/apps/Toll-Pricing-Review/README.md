# Toll pricing review

Open `site/index.html` in a browser. Keep the site folder together. It runs offline and can be copied into any static website. No database, login or installation is needed.

Click a category or use the left and right arrow keys. Present enters full screen on desktop. Escape exits. Save PNG exports the selected view.

The chart uses a historical snapshot of U.S. toll procurement pricing. Flags can overlap, and the four categories only show selected reasons. A flag calls for review and does not establish an error.

## Make a single HTML file

Run `node src/pack.mjs` with Node.js 18 or later to bundle the current site, including the fonts, bridge, license and four exports, into `Toll-Pricing-Review.html`. This standalone copy can be opened directly from disk. Anyone with the file can retain or forward its contents.

## Update the snapshot

1. Edit the counts and four categories in `src/snapshot.json`. Each row contains the label, record count, action title and three short lines of guidance. Keep text within the chart layout. Use trusted plain text.
2. To refresh the dashboard and all four PNGs, install Inkscape and the DM Sans typeface, then run `node src/build.mjs --render`. Inkscape must be on PATH. No npm dependencies are needed.
3. Inspect all four views and the downloaded images before sharing. Running without `--render` keeps the existing PNGs and is appropriate only when the chart is unchanged.

The template and drawing code are in `src/template.html` and `src/build.mjs`. DM Sans is bundled under the SIL Open Font License in `site/OFL.txt`.
