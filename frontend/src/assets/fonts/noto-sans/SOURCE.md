# Noto Sans · source

Self-hosted copy of Noto Sans (FE-FONT-001), declared only in
`src/styles/typography/typefaces/_noto-sans.scss` (FE-FONT-002).

|                   |                                                                             |
| ----------------- | --------------------------------------------------------------------------- |
| Family per script | Latin: Noto Sans                                                            |
| Source            | Google Fonts, `fonts.googleapis.com/css2`, font version v42                 |
| Request           | `family=Noto+Sans:ital,wdth,wght@0,62.5..100,250..700;1,62.5..100,250..700` |
| Downloaded        | 2026-12-04                                                                  |
| Axes kept         | `wdth` 62.5–100, `wght` 250–700 (the range the type roles use)              |
| Licence           | SIL Open Font License 1.1 (`LICENSE.txt`)                                   |

## Slices

Google's unicode-range slices, kept as served.

| File                                     | Style  | unicode-range                                                                                                                                                                                      |
| ---------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `latin/noto-sans-latin.woff2`            | normal | U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD                         |
| `latin/noto-sans-latin-ext.woff2`        | normal | U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF |
| `latin/noto-sans-latin-italic.woff2`     | italic | as `latin`                                                                                                                                                                                         |
| `latin/noto-sans-latin-ext-italic.woff2` | italic | as `latin-ext`                                                                                                                                                                                     |

To refresh: request the same URL with a current browser user agent, download
the `latin` and `latin-ext` slices, and update this file.

## Chinese and Japanese

Bundled ahead of use: no language registered in `shared/i18n/languages.ts`
has these scripts yet, so no type role names the families and the browser
loads none of the files. Declared in
`src/styles/typography/typefaces/_noto-sans-cjk.scss`, merged into the Noto
Sans typeface.

|         | Japanese                            | Chinese simplified                  | Chinese traditional                 |
| ------- | ----------------------------------- | ----------------------------------- | ----------------------------------- |
| Family  | Noto Sans JP                        | Noto Sans SC                        | Noto Sans TC                        |
| Folder  | `japanese/`                         | `chinese-simplified/`               | `chinese-traditional/`              |
| Request | `family=Noto+Sans+JP:wght@250..700` | `family=Noto+Sans+SC:wght@250..700` | `family=Noto+Sans+TC:wght@250..700` |
| Version | v57                                 | v41                                 | v40                                 |
| Slices  | 120                                 | 97                                  | 104                                 |

- Source: Google Fonts, `fonts.googleapis.com/css2`, downloaded 2026-12-14.
- Licence: SIL Open Font License 1.1 (Adobe, Reserved Font Name "Source"),
  in each folder's `LICENSE.txt`.
- Axes kept: `wght` 250–700 (the families have no width axis or italics).
- Slices: Google's numbered unicode-range slices, kept as served and named
  after their number (`noto-sans-jp-0.woff2` is Google's `.0` slice); the
  ranges are in the typeface file. The `latin`, `latin-ext`, `cyrillic` and
  `vietnamese` slices are left out (Noto Sans and Noto Sans Mono cover
  them). One numbered slice per family still holds basic Latin, figures and
  punctuation with the CJK punctuation, so with the script face first in a
  sans stack, Latin letters in Chinese or Japanese text come from the CJK
  face (designed to sit with its ideographs); mono stacks list the CJK face
  after Noto Sans Mono.

To refresh: request the same URLs with a current browser user agent, download
the numbered slices, and regenerate `_noto-sans-cjk.scss` from the
stylesheet.
