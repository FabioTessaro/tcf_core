# 0004 · Localisation in the component library

- Status: accepted
- Date: 2026-12-14
- Guide version: 1.8.0
- Rules concerned: FE-I18N-004, FE-I18N-005, FE-I18N-007

## Context

Guide 108 says where portal strings live, how they merge and that shared
components take their texts from the core common strings (FE-I18N-005). It
does not say how a message's plural forms are written, how numbers in a
text are formatted, how a sentence that a component draws in parts is
built, or how layouts follow a right-to-left language. The component library
was checked for all four before the first translated language: the strings
were all in `common.*`, but plurals followed English, most counts were
shown as raw digits, some sentences were joined from English pieces, and
the styles assume left to right.

## Decision

### Plural forms follow the language (CLDR)

- A message lists its forms with `|` in CLDR order, exactly the categories
  the language has: zero, one, two, few, many, other. English and German
  write two (`{count} file | {count} files`), French, Italian and Spanish
  three (one, many, other), Polish four (one, few, many, other), Japanese
  and Chinese one.
- A text for nothing (`No files`) is a key of its own (`…None`), chosen by
  the component, never an extra form in front: a count of forms can't tell
  `none | one | other` from the one, many, other of French, so such a
  message would be read wrongly in the Romance languages.
- A message with fewer forms than its language has (not yet translated)
  uses its last form for the categories it lacks.
- The form comes from `Intl.PluralRules` (`shared/i18n/plural.ts`), set as
  vue-i18n's `pluralRules` for every registered language in the app, in
  Storybook and in the tests; `useTexts` chooses the forms of a `texts`
  override the same way.
- Components pass the count itself: `t(key, count)` or `t(key, named,
count)`, never a form index.
- **Guide candidate:** guide 108 does not say how plural forms are written;
  translators in Weblate (FE-I18N-007) need the order above.

### Numbers are written for the language

- Components pass plain numbers to `t`. `useTexts` writes every number among
  the named values, and the count as `{count}` and `{n}`, with
  `Intl.NumberFormat` in the portal's language (`1,240` in English, `1.240`
  in Italian), so a placeholder never shows raw digits.
- Numbers shown outside a text (tab and panel counts, badges, step numbers,
  list sizes, the data table's group counts and sort order) go through
  `formatNumber` (`shared/utils/number.ts`); percentages through
  `formatPercent`, which places the sign as the language does (`50%`,
  `50 %`, `%50`).
- Text is sorted (`compareValues`, `sortRows`) and lowercased for filters
  (`testCondition`, `filterRows`) with the portal's language, not the
  browser's: lowercasing "INLET" gives "ınlet" in Turkish.
- **Guide candidate:** no rule asks for numbers in texts to be formatted
  for the language, so a feature can still show raw digits.

### Sentences are whole messages

- A sentence is one message with placeholders, never joined from pieces in
  code: so `{count} of {total}` (`dataTable.matchCount`), `{column}
ascending` (`dataTable.sortAscending`), `of {count}`
  (`paginator.ofCount`), and `{list}.` (`message.fields`) replaced the
  pieces `of`, `ascending` and `descending`. Translators can then change the
  word order.
- When a component draws a placeholder in its own style (a number in mono,
  a link), `textSegments(t, key, names)` (`shared/composables/useTexts.ts`)
  splits the translated message around its placeholders.
- Lists are joined with `Intl.ListFormat` (`formatList`): the error
  summary's field links, the announced sort columns.
- **Guide candidate:** "sentences are whole messages; numbers go in plain"
  as a rule of 108, checkable in review.

### Right to left is deferred

No right-to-left language is a target, so the library stays left to right.
The language registry (`shared/i18n/languages.ts`) and `applyLanguage`
already record and set each language's direction (`dir`), and roving focus
swaps the arrow keys in a right-to-left container. What a right-to-left
language would still need:

- Component styles use physical properties in about 200 places
  (`margin-left`, `left: 0`, `border-right`, `text-align: left`) against
  about 90 logical ones (`margin-inline-start`, `inset-inline-end`). Every
  physical one becomes logical, and a lint check keeps it so (a toolchain
  decision, guide 504).
- Direction icons (`chevron_right`, `chevron_left`, `arrow_forward`,
  `first_page`, `last_page`) and the menu path separator `›` flip with
  the direction.
- Positions computed in script (floating panels' `placement`, swipe
  directions in the carousel and gallery, the splitter, sliders, the ripple's
  origin, the drawer's side) read the direction.
- A design decision: whether the 10° cut and slant mirror.
- The `dir="rtl"` stories in Storybook and an axe and visual pass in both
  directions.
- **Guide candidate:** guide 108 (or 105) has no rule on writing direction:
  logical properties, mirrored icons.

### Other known limits

- `formatInstant` (`shared/utils/datetime.ts`, unused by the components)
  joins date and time with a space; languages that join them otherwise
  need `Intl.DateTimeFormat` with both parts when it is first used.
- Lowercasing and sorting follow the language, but matching is not
  accent-insensitive: a filter for "e" does not find "é".
- Japanese and Chinese: Noto Sans JP, SC and TC are bundled
  (`assets/fonts/noto-sans/`, `_noto-sans-cjk.scss`) but no script uses
  them. Enabling one needs its script rules (`styles/typography/scripts/`:
  line height, `line-break`, `word-break`, no italics or capitals, guide
  106), the CJK face after Noto Sans Mono in the mono typeface's families
  (as the Typography "Scripts" story previews it), its entry in the scripts
  registry and `languages.ts`, and a visual
  pass of components with fixed widths, truncation and the uppercase roles.

## Consequences

- `pluralRules`, `pluralChoice` (`shared/i18n`), `localizeArgs`,
  `textSegments` (`shared/composables`), `formatList` and `formatPercent`
  (`shared/utils`) are new; `tk` in `tests/utils/texts.ts` resolves texts as
  the components do, numbers included.
- A new language needs only its locale files and its entry in
  `languages.ts`; its plural forms come from CLDR.
- Adding a right-to-left language is a pass over the whole library, listed
  above, before the language is enabled.
- Four guide candidates for 108: the plural-form order, numbers in texts,
  whole-sentence messages, writing direction.

## Outcome of the guide candidates

All four became rules: plural order (FE-I18N-008) and whole sentences with numbers by language
(FE-I18N-009) in guide 1.11.0, writing direction (FE-I18N-012, left to right until an ADR) in
guide 2.0.0.
