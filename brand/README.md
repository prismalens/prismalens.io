# PrismaLens Signal

`logo.svg` is the master for all surfaces. Keep the ink P, circular lens and
open diagonal ray together on the vermilion tile. The same mark works on both
backgrounds. `signal.css` supplies the web palette over the app defaults;
use the deeper accent for text, not the tile orange. Set PrismaLens in IBM
Plex Sans Bold without splitting the name by colour.

## Export

After `pnpm install --frozen-lockfile`, set `CHROME_PATH` to Chrome or Edge and
run `node scripts/og-image.mjs` with Python and Pillow installed (`PYTHON`
overrides `python`). Edit `sheet.html` for layout or approved hero copy.
The generator refreshes SVG aliases, browser and touch icons, the two public
folders, the legacy social URL, and these handoff assets:

- `icon.png`: 1024 square desktop and avatar source, transparent corners.
- `tray.png` and `trayTemplate.png`, plus `@2x` variants: 16 and 32 px colour and alpha-only marks.
- `banner-light.png`, `banner-dark.png`: 1600 × 400 README lockups.
- `og-default.png`: 1200 × 630 link preview. Doc routes use their own titles.
- `favicon.ico`: 16, 32 and 48 px; `apple-touch-icon.png`: 180 px full bleed.

## Rollout

Copy the master and both banners to the app repository’s `.github/assets/`
together. Use `favicon.svg` for the frontend and preserve the mark component’s
size API. Coordinate desktop window, build and tray exports with the release
owner; use the ink silhouette with transparent cutouts for template trays,
not a grayscale tile. Check at native scale in both system themes. Refresh
screenshots after the app changes. Org avatar and repository previews are
separate GitHub settings. Do not change published installers in place.
