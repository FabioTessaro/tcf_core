# Material Symbols Sharp · source

The portal's icon set (FE-ICON-001): Google Material Symbols, **Sharp** style
only, square corners to match the interface. Never edited or copied by hand
(FE-ASSET-003): apps list the names they use in `icons.json`, and
`plugins/emit-shared-assets.ts` subsets this font to them (FE-ICON-002, 003).

| File                                | Source                                                                                                                                     |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `material-symbols-sharp.woff2`      | Google Fonts, `fonts.googleapis.com/css2?family=Material+Symbols+Sharp:opsz,wght,FILL,GRAD@20..48,200..400,0..1,-25..0`, font version v386 |
| `material-symbols-sharp.codepoints` | `github.com/google/material-design-icons`, `variablefont/MaterialSymbolsSharp[FILL,GRAD,opsz,wght].codepoints`, commit `10ecc14`           |
| `LICENSE.txt`                       | Apache License 2.0, from the same repository                                                                                               |

|            |                                                                            |
| ---------- | -------------------------------------------------------------------------- |
| Downloaded | 2026-12-04                                                                 |
| Icons      | 4,304 names; every code point is in the font (checked when downloaded)     |
| Axes       | served with the full ranges; the subset keeps what the design uses (01.09) |

## Axes kept in the subset

| Axis   | Range   | Use                                               |
| ------ | ------- | ------------------------------------------------- |
| `FILL` | 0–1     | 0 at rest, 1 active, selected and status          |
| `wght` | 200–400 | 300 by default, 400 at 16 px, 200 at 32 px and up |
| `GRAD` | −25–0   | −25 on dark backgrounds                           |
| `opsz` | 20–48   | follows the rendered size                         |

The subset draws icons by code point, without ligatures: it keeps only the
listed glyphs.

To refresh: request the same URL with a current browser user agent, download
the font it links, take the code points file of the repository's latest
commit, check that every code point is in the font, and update this file.
