# Netflix assets manifest

Source: `.opencode/netflix-spec.md` section 6. Downloaded 2026-12-28 with `curl -L --fail --silent --show-error`.

## Assets

| Destination | Source URL | HTTP | Bytes | Validation |
| --- | --- | --- | --- | --- |
| `public/netflix/logo.svg` | https://upload.wikimedia.org/wikipedia/commons/0/08/Netflix_2015_logo.svg | 200 | 1118 | SVG, parses as XML, viewBox `0 0 1024 276.742`. Solid fill changed `#d81f26` → `#e50914` (spec section 6). Still parses as XML. Geometry and viewBox unchanged. Size unchanged at 1118 bytes. |
| `public/netflix/n-icon.svg` | https://upload.wikimedia.org/wikipedia/commons/1/18/Netflix_2016_N_logo.svg | 200 | 2984 | SVG, parses as XML, viewBox `0 0 551.11 1000`. Fills `#e50914` plus two gradients (ribbon folds kept). |
| `public/netflix/favicon.ico` | https://assets.nflxext.com/us/ffe/siteui/common/icons/nficon2023.ico | 200 | 9854 | ICO, 1 icon, 48x48, 32 bpp |
| `public/netflix/fonts/netflix-sans-light.woff2` | https://assets.nflxext.com/ffe/siteui/fonts/netflix-sans/v3/NetflixSans_W_Lt.woff2 | 200 | 53368 | WOFF2 v2.6554 |
| `public/netflix/fonts/netflix-sans-regular.woff2` | https://assets.nflxext.com/ffe/siteui/fonts/netflix-sans/v3/NetflixSans_W_Rg.woff2 | 200 | 53304 | WOFF2 v2.6554 |
| `public/netflix/fonts/netflix-sans-medium.woff2` | https://assets.nflxext.com/ffe/siteui/fonts/netflix-sans/v3/NetflixSans_W_Md.woff2 | 200 | 53940 | WOFF2 v2.6554 |
| `public/netflix/fonts/netflix-sans-bold.woff2` | https://assets.nflxext.com/ffe/siteui/fonts/netflix-sans/v3/NetflixSans_W_Bd.woff2 | 200 | 55228 | WOFF2 v2.6554 |
| `public/netflix/fonts/netflix-sans-black.woff2` | https://assets.nflxext.com/ffe/siteui/fonts/netflix-sans/v3/NetflixSans_W_Blk.woff2 | 200 | 55436 | WOFF2 v2.6554 |
| `public/netflix/avatars/avatar-1.png` | https://assets.nflxext.com/ffe/profiles/avatars_v2/320x320/PICON_025.png | 200 | 2758 | PNG 320x320, 8-bit RGB |
| `public/netflix/avatars/avatar-2.png` | https://assets.nflxext.com/ffe/profiles/avatars_v2/320x320/PICON_026.png | 200 | 2722 | PNG 320x320, 8-bit RGB |
| `public/netflix/avatars/avatar-3.png` | https://assets.nflxext.com/ffe/profiles/avatars_v2/320x320/PICON_027.png | 200 | 2659 | PNG 320x320, 8-bit RGB |
| `public/netflix/avatars/avatar-4.png` | https://assets.nflxext.com/ffe/profiles/avatars_v2/320x320/PICON_028.png | 200 | 2567 | PNG 320x320, 8-bit RGB |
| `public/netflix/intro-sound.mp3` | https://files.sounds.wtf/sounds/netflix-intro.mp3 | 200 | 38601 | MP3, 96 kbps, 44.1 kHz, 3.15 s; trimmed leading/trailing silence and re-encoded with ffmpeg (`afade` in/out) from the 4.06 s / 65965-byte source. |

All 13 files: non-empty, correct type, no HTML error pages.

## Notes

- `logo.svg`: fill changed from legacy `#d81f26` to `#e50914` per spec section 6. The file has one fill attribute, so nothing else changed. The downloaded bytes differ from the Wikimedia original.
- `public/netflix/icons/` left empty and unused, per spec.

## Missing

None.
