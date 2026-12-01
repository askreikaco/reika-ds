# @reika-ds/assets

Curated IBM Carbon icons (100) and pictograms (28), recoloured from REIKA brand tokens. SVG is the source of truth. PNG is for Google Slides, which cannot place SVG.

- `icons/svg/<variant>/<name>.svg`, `icons/png/<variant>/<name>.png`: 32-unit icons, PNG 256 px square.
- `pictograms/svg/<variant>/<name>.svg`, `pictograms/png/<variant>/<name>.png`: pictograms, PNG 512 px wide.
- `manifest.json`: every name with `category`, `tags` and the `svg_url` and `png_url` of each variant. Sources are pinned under `source`.

## Variants

| variant | token | hex | use |
| --- | --- | --- | --- |
| `teal` | `brand.teal` | #0097A7 | light page |
| `dark` | `brand.dark` | #000000 | light page (Slides DARK1) |
| `white` | `brand.white` | #FFFFFF | dark page (Slides LIGHT1) |
| `mint` | `brand.mint` | #00F7B8 | dark page |

Hex values come from `packages/tokens/src/tokens.json` (`brand` group) through `variants.json`. Nothing else in this package holds a colour.

## Use in Google Slides

Read `manifest.json`, pick the name and variant, and pass its `png_url` to Slides `createImage`:

```js
const { icons } = await (await fetch(manifestUrl)).json();
const url = icons.find((i) => i.name === 'idea').variants.teal.png_url;
// batchUpdate request: { createImage: { url, elementProperties: { pageObjectId, size, transform } } }
```

Use `svg_url` only where SVG is accepted (web pages, Figma, the React and web packages).

## Build and check

```sh
npm run assets:build   # regenerates icons/, pictograms/ and manifest.json
npm run assets:check   # rebuilds into a temp dir; exits 1 unless committed files match byte for byte
```

`npm test` runs the check. Edit `src/curated.json` (kept names, category, tags), `variants.json` or the `brand` tokens, then run `assets:build` and commit the output. Source versions are exact devDependencies: `@carbon/icons`, `@carbon/pictograms`, `@resvg/resvg-js` (PNG rendering).

## Licence

Apache-2.0 (IBM Carbon). Recoloured files are listed in `NOTICE`.
