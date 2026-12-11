# DM brand assets

The original 677 x 369 RGBA PNG is preserved at `image/DCdeeptech_logo-removebg-preview.png`. The requested WebP file was not present. Its pixel-equivalent version and all derivatives come from that PNG. Run `python scripts/dm/brand-assets.py` to reproduce the files.

| Asset | Use |
| --- | --- |
| `DCdeeptech_logo.webp` | Uncropped, lossless full-canvas artwork |
| `logo-trimmed.webp` | Full transparent logo in footer |
| `cube.webp` | Header, hero and workbench |
| `logo-horizontal.webp` | Original cube and wordmark recomposed for sharing |
| `icon-16.png`, `icon-32.png` | Browser favicons |
| `icon-192.png`, `icon-512.png` | Higher-density icons |
| `geist-latin.woff2` | Self-hosted Geist under the adjacent documentation license |

Generate social covers with `scripts/dm/covers.mjs`. This artwork is scoped to DM.
