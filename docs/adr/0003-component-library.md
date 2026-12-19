# 0003 · The portal component library

- Status: accepted
- Date: 2026-12-04
- Guide version: 1.8.0
- Rules concerned: FE-STR-003, FE-STR-004, FE-STR-005, FE-STY-001…006,
  FE-TYP-001…003, FE-FONT-001…004, FE-ICON-001…005, FE-ASSET-001, FE-CLI-003,
  FE-I18N-005, SEC-BASE-009, TST-STR-001, TST-STR-002, TST-STR-005,
  DEL-TOOL-001, DEL-TOOL-002

## Context

The portal needs a library of shared components (`frontend/src/shared/components/`)
before any feature is built on it. A design specification of the TCF portal
components exists: about 110 components on 222 pages, in 12 sections (common
rules, layout, elements, buttons, form fields, panel, navigation, overlays,
feedback, data, media, example screens). Each component page covers desktop,
mobile, motion and accessibility.

The guide fixes the structure (101), styling (105), typography (106), fonts and
icons (107), the toolchain (504) and the tests (40). It does not say how the
specification is kept, which runtime libraries the components may use, how the
work is split, or where the specification's media components and example
screens go.

## Decision

### The specification is a reference, not a source

- The specification is kept locally in `docs/portal-components/` and is never
  committed (`.gitignore`). CI and the build never read it.
- Nothing is copied from it: tokens, Tailwind preset, mixins and components are
  written to the guide. Design values (colours, spacing, durations) are taken
  from it by hand.
- Fonts and the icon font come from their official sources (FE-FONT-001,
  FE-ICON-001), not from the specification.
- Brand files in `frontend/src/assets/brand/` are provided by the owner: the
  lockup, wordmark and symbol, light and dark, and `symbol-square.svg`, from
  which the favicons in `frontend/public/` are made (FE-ICON-005).

### Tools and runtime libraries

- **Storybook** shows the components: one `<Name>.stories.ts` in each
  component folder (FE-STR-003), every state of the specification as a story.
  It runs locally (`just storybook`, port 6006) and is not published with the
  portal. This is the tool of guide 504 for component stories; the optional
  visual layer of TST-STR-001 runs Playwright against its static build.
- **`vitest-axe`** is added for the axe scan of component tests (guide 401,
  504).
- Two runtime libraries, without styling of their own:
  - `@floating-ui/dom`: positioning of popups (select, menu, tooltip, popover);
  - `@tanstack/vue-virtual`: the virtual scroller and large tables.

  Everything else (behaviour, focus, keyboard, styling) is written in the
  repository. The guide does not cover runtime libraries: **guide candidate**.

### Tokens, density and the Tailwind preset

- `themes/` gains one file beyond those of guide 105: `_scales.scss` emits the
  tokens that do not change with the theme (spacing, sizes, widths, lines,
  focus ring, motion, stacking, density). `_light.scss` and `_dark.scss` emit
  only colours and shadows. Raw values stay in `_tokens.scss` (FE-STY-002).
- Colour roles are named after the specification's groups: `ink-*` for text
  and icons, `line-*` for borders, so Tailwind reads `text-ink`, `border-line`.
  Three roles the specification shows only in its examples are tokens too:
  `surface-raised` (menus and dialogs, one tone lighter in dark),
  `on-danger` and `scrim`; so are the touch ripple's tints, `ripple` and
  `ripple-on-fill`.
- Before the portal starts, the dark theme follows the system
  (`prefers-color-scheme` while no `data-theme` is set); then the theme store
  (light, dark or system, default system) sets `data-theme`. The theme and
  density stores keep the choice in local storage (`shared/constants`).
- **Density** is a root attribute, `data-density="compact" | "comfortable"`
  (default when absent). It sets `--density-*` (control height and padding,
  row and item height, card padding, form gap) and, on desktop, the compact
  type sizes. Phones always use comfortable control heights. The guide does
  not cover density: **guide candidate**.
- On phones the durations of things that travel across the screen are one step
  longer; with `prefers-reduced-motion` every duration is 0 ms.
- The Tailwind preset **replaces** Tailwind's scales (colours, spacing, borders,
  shadows, stacking, durations, easings, breakpoints) with the tokens, so no
  utility carries a raw value (FE-STY-001). Tailwind's font utilities are
  removed: text is set only with the `type-<role>` utilities, which read the
  resolver's variables (FE-TYP-001). `p-5` is therefore `--space-5` (24 px),
  not Tailwind's 20 px.
- Breakpoints are in em (tablet 40.0625em, desktop 64.0625em, wide
  90.0625em); the preset repeats them because media queries cannot read custom
  properties, and the `tokens` contract test keeps the two equal.
- The phone minimum type size is 11 px, set by the specification's tag role.
  Where a component page asks for 10 px (badge counts, cut tags, small keys)
  the minimum wins: 11 px.
- Small elements have their own type roles (guide 106, "New role"): `chip`,
  `label-s` (tags and status tags), `badge` (mono counts) and `avatar-s` to
  `avatar-xl` (initials by tile size). Keys use `mono-s`, cut tags `tag`.
- The type utilities are always generated (Tailwind safelist), so a role
  chosen at runtime works. Tailwind's `.container` is turned off: page widths
  are the `Container` component's.
- Element tokens: sizes of avatars, badges, chips, keys, tags, status marks,
  spinners, skeleton lines and bars; container, measure, tile and pane widths;
  the safe-area insets (`--safe-*`); and the colour roles `contrast`,
  `on-contrast`, `on-custom` (text on an app-chosen fill), `skeleton`,
  `skeleton-shimmer` (and their on-dark pair), `wash`, `key-line`, `key-ink`.
  Off-grid offsets (the chip's 6 px gap, the badge's corner offsets) are
  tokens too. Container queries read `$container-breakpoint` (a split stacks
  below 720 px of its container).
- Stylelint allows lengths in component styles only through tokens: spacing,
  insets, borders and outlines take no units but percentages; sizes add
  viewport units. Raw values stay in the token and typography files.
- Shared mixins (`abstracts/`) carry the common rules: hover only where a
  pointer hovers, the pressed state (also `data-pressed` from `v-ripple`),
  the colour transition, reduced motion, the focus ring, the 10° cut with its
  outline and a focus ring following it, the touch hit area, visually hidden.
  The cut draws its fill with `::before` and the ring with `::after`, so the
  element itself is not clipped.

### Fonts, icons and brand files

- Noto Sans and Noto Sans Mono come from Google Fonts, Latin and Latin
  Extended slices as served, each folder with `LICENSE.txt` and `SOURCE.md`
  (FE-FONT-001, 004). Files are referenced through the `@/` alias, so Vite
  hashes them; the build preloads only the Latin body file (FE-FONT-003).
- Material Symbols Sharp is stored as Google Fonts serves it, with the code
  points file of Google's repository (FE-ICON-001). The icon subset is made by
  the npm package **`subset-font`** (a development dependency, run by
  `emit-shared-assets`), keeping the axes the design uses: FILL 0–1, wght
  200–400, GRAD −25–0, opsz 20–48. Guide 504 names no subsetting tool:
  **guide candidate**.
- Icons are drawn by **code point**, not by ligature: a ligature subset keeps
  every icon spelled with the same letters. The generated stylesheet has one
  `ms-<name>` class per icon; the website links it as it is, and the `Icon`
  primitive imports it, so the portal bundles the font with a hashed name.
  The specification's "ligature names" stay the names apps write.
- `Logo` shows the brand files by background (`-light` files sit on light
  backgrounds), following the theme unless told; its accessible name is the
  brand name from the shared locale.
- The favicons in `frontend/public/` (`favicon.svg` with a dark-scheme
  variant, `favicon.ico` 16 and 32 px, `apple-touch-icon.png` 180 px) were
  generated once from `symbol-square.svg` and are committed; the build does
  not regenerate them.

### Where components go

- The categories of guide 101 are used as they are, with their direction
  primitives → forms, overlays, data, feedback → layout, navigation. ESLint
  enforces it: primitives import no other category; forms, overlays, data and
  feedback import primitives and each other; layout and navigation import
  every category. Only primitives import from `assets/` (icons, brand). The
  rest of `shared/` imports no component.
- Behaviour shared by several components (positioning, dismissal, stacking,
  focus trap, roving focus, ids, media queries, reduced motion) is a
  composable in `shared/composables/`, so components of any category reuse it.
- The specification's media components (carousel, compare, gallery) go in
  `data/`: the guide's categories are not extended. **Guide candidate**.
- The specification's example screens (sign-in, part record, bill of materials,
  …) name business entities, which `shared/` must not know (FE-STR-004). They
  are stories outside `src/`, with fixture data, used as integration targets.

- Component classes are kebab-case (Stylelint's shared pattern), not BEM:
  `.avatar-tile`, not `.avatar__tile`.
- Shared behaviour without a look is a composable or a directive:
  `useFocusTrap` (03.07), `useAnnouncer` (one polite and one assertive live
  region, with per-source throttling), `usePlatform`, and `v-reveal`
  (animate on scroll, 03.01).

### Buttons, feedback and overlays (phase 3)

- `@floating-ui/dom` positions popovers, tooltips and speed-dial menus through
  one composable, `useFloating` (fixed strategy, flip, shift, size).
- Overlays share their plumbing as composables: `useLayer` (a modal layer
  provides itself as the teleport target, so popups opened inside a dialog
  are not made inert by its focus trap), `useDismiss` (Escape closes the
  innermost layer holding focus; a press outside closes it), `useScrollLock`
  (counted), `useDialog` (`openDialog()` returns a promise; one FIFO queue),
  `useToast`, `useScrollable` and `useHideOnScroll`.
- Three hosts are mounted once, in `App.vue` and in Storybook's preview:
  `DialogHost`, `TooltipHost` and `ToastRegion`. The toast region is teleported
  to `body` with `data-inert-exempt`, so the focus trap of a dialog leaves it
  usable.
- The tooltip is split for the category rules: `v-tooltip`
  (`shared/directives`) owns timing and the accessible description (a hidden
  `role="tooltip"` element referenced by `aria-describedby`); the bubble is
  drawn by `TooltipHost` (overlays), which reads the directive's state.
- A scrolling region that overflows is focusable (`tabindex="0"`) and marked
  `data-scroller`, which the focus trap skips as its first target.
- A labelled button with a badge is named by its content (the visible label,
  then the badge's hidden text), so the accessible name starts with what is
  seen (WCAG 2.5.3); only icon-only buttons take an `aria-label`.
- New tokens: `warning-fill`, `on-warning` and `on-success` (text on solid
  warning and success buttons at 4.5 : 1); the drop shadows as `filter`
  values (`--drop-shadow-1/2`) for raised and cut buttons; dialog, drawer,
  toast, tooltip and confirm widths; the speed-dial and tooltip delays. The
  drawers are 320 · 400 · 560 px as on their component page (08.05), not the
  320 · 480 of the widths table (01.04). New type roles
  `button-l` and `body-s-strong`.
- `vue/no-reserved-component-names` flags `Dialog` registered in an options
  component; tests and stories register it as `PortalDialog`.

### Form fields (phase 4)

- **The forms layer** of FE-CLI-003 is `FormField` and `Form`. `FormField`
  owns the label, helper, error, counter and required mark and provides them
  to its control (`provideField`); every control reads them through one
  composable, `useFieldControl` (id, invalid, disabled, read-only, size,
  variant, `aria-describedby`, fluid). `Form` takes the server's field errors
  (already mapped to translated messages by the feature), shows each under
  the `FormField` with that `name`, and lists them in a focused summary whose
  links move focus to the field; an error for no field shows on top.
  Native validation is off (`novalidate`). A `FormField` with `group` is a
  fieldset for checkbox and radio lists. `Fluid` (03.06) and `Form`'s `fluid`
  make the fields fill their column; phones always do.
- **Dates and times use Luxon** (`luxon`, a runtime library), wrapped in
  `shared/utils/datetime.ts`: components and features use the wrapper, never
  Luxon directly. Values are ISO strings: `IsoDate` (`2026-12-05`), `IsoTime`
  (`14:30`) and, for a date with a time, `IsoInstant` in UTC
  (`2026-12-05T13:30:00Z`, SEC-BASE-009). The date picker's `zone` prop names
  the zone the user picks in (default the browser's) and can show its offset;
  ranges are `{ start, end }` of dates. Typed dates follow the locale's order.
  Numbers are formatted and read with `Intl` (`shared/utils/number.ts`),
  accepting both decimal marks when typed. The guide names no date library:
  **guide candidate**.
- Field plumbing shared by several controls is in `forms/`: `FieldBox` (the
  box, its label positions, adornments, clear button and status), `FieldPanel`
  (a popover under the field, a bottom sheet on phones) and `OptionList` (the
  option rows of select, list box and suggestions); `useListbox`,
  `usePointerDrag` and `useHotkeys` are composables. An input group provides
  its add-ons' ids, which describe the control, and a checkbox add-on turns
  the control off.
- "Don't ask again today" in the confirm dialog (08.02) is kept in local
  on the device, per user (a device preference `tcf_core.confirm.<key>`, the
  date it was ticked), not on the server: it only spares a question, never a
  permission (FE-SDK-005, guide 2.0.0). Feature code calls
  `askConfirm({ …, rememberKey })`; `forgetConfirms()` clears them at
  sign-out.
- `HotkeysHelp` (03.08) is mounted once, next to the dialog host, and opens
  with `?`; it lists every hotkey registered with `useHotkeys`.
- Deviations from the specification: on phones the cascade select's
  drill-down is a tall bottom sheet, not a full-screen page (the sheet
  already gives the back step and the scroll); the specification's 10 px
  field captions use the 11 px minimum.
- New tokens: field heights for the float-inside and ifta labels, the side
  label and input minimums, the check box, switch, OTP box, slider thumb,
  halo and tick, day cell, swatch, colour area and hue bar, drop zone, file
  row, preview and thumbnail, option rows, inplace row, select and cascade
  widths, radio card minimum, confirm dialog widths; `$radius-round` (the
  colour picker's handles) and `$colour-model` (black, white and the hue
  stops the colour picker draws, which are not theme colours). New type
  roles: `input-s`, `input-l`, `input-mono-s|-|l` (codes, masks, dates),
  `field-label-s` and `otp`.
- Moves: tree select to phase 6 (with the tree); the groups and toolbars
  composites (05.29.4) and the steps flow of 05.29.6 to phase 5 (button
  group, split button, steps). The other composite fields (05.29.1, .2, .3,
  .5, .6) are recipes, not components: stories in
  `frontend/stories/forms/` built from the library's controls.
- Styles kept in a separate file (`<style scoped src>`) cannot use
  `:slotted()`: Vue enables slotted scope ids only when it finds `:slotted` in
  an inline style block, so the rules never match. A component styles its
  slotted content with `:deep()` from its own root instead (`FieldBox`).
- Test helpers: `renderInField` (a control inside a `FormField`, for its
  errors and counter) and `renderTemplate` (a harness without declaring a
  component in the test file) in `frontend/tests/utils/`.

### Panel and navigation (phase 5)

- Components only: the shell's `AppShellLayout` is not yet fed from the
  manifest navigation (phase 7). Navigation components take resolved links
  (`NavLink`: label, icon, `to` or `href`, badge) and a `current` key, and
  mark it with `aria-current="page"`; phase 7 maps the sdk's `NavItem` and
  the current route onto them. Storybook's preview installs an in-memory
  router so `to` links render.
- Split button and button group live in `navigation/`, not `primitives/`,
  because they open a `Menu`. `Button` gained `cut` to override its automatic
  cut (the split button's halves).
- Scroll areas use the platform's thin native scrollbars with edge fades on
  desktop too, not the drawn overlay scrollbar of 06.06 (4, 8 on hover, a
  track on hover, hiding 800 ms after scrolling): native scrolling keeps
  momentum, keyboard and assistive-technology behaviour for free. Phones
  were native already.
- Remembered layout state (panel collapsed, splitter sizes, side bar
  collapsed, width and open groups, table and view layouts and sorts) goes
  through `usePreference` (FE-SDK-004, guide 2.0.0): on the account, read
  from the boot data and saved in batches; without an account (a guest,
  Storybook) on the device. The `persist` keys are `<app>.<feature>.<name>`.
- The context menu is built both ways: menus on targets (`ContextMenu`) and a
  page-wide host (`PageMenuHost`, mounted in `App.vue` and the preview) that
  stays off until an app calls `enablePageMenu`. Shift+right-click, text
  fields and selected text keep the browser's menu.
- Phone overlays close on the back gesture: `useBackClose` pushes a history
  entry per open layer (dialogs, bottom sheets, the navigation drawer, the
  command menu) and closes on `popstate`. How it combines with the router's
  own navigation is verified in phase 7.
- F6 moves between regions (`useF6Region`: side bars, main, the detail
  panel), as 07.07.4 asks for multiple bars.
- Specification conflicts, resolved by the more specific component page:
  the side bar rail is 48 (07.07.2), not 56 (01.04, 02.06), so `--width-rail`
  is now 3 rem; side bars resize 200–400 in steps of 8 (07.07.3; 07.07.1
  says 200–320). The bottom bar shows four items (07.07.6); with more, the
  fourth becomes More rather than refusing them.
- The side bar's root is a plain element around its `nav`: an `aside` cannot
  take the dialog role it needs as a modal overlay, and a navigation inside
  a complementary landmark is announced twice.
- The page shell's detail panel docks from 1280 px, which is not a layout
  breakpoint, so `dockQuery` sits beside `phoneQuery` and `tabletQuery` in
  `constants/breakpoints.ts` instead of `$breakpoint`.
- New tokens: delays `menu-open`, `menu-close`, `mega-open`, `long-press`,
  `deep-search`; widths `tier-min|max`, `tabs-vertical-min|max`,
  `sidebar-min|max`, `command`, `command-inline`, `mega-category`; element
  size `stat-card`. New icons: menu, more_horiz, unfold_more, unfold_less,
  priority_high, arrow_downward, left_panel_close|open,
  right_panel_close|open, apps, label, flag, view_list, public, draft,
  table_view, location_on, redo, zoom_in, zoom_out, local_shipping, factory,
  list_alt, dashboard, inventory_2, group, restart_alt, drive_file_move.
- The groups and toolbars composites (05.29.4) and the step header of
  05.29.6 are recipes in `frontend/stories/forms/CompositeFields.stories.ts`.
- Guide candidates: the order of remembered-state sources (user preference,
  local storage, default); the back gesture closing overlays; F6 regions;
  the page-wide context menu being opt-in per app.

### Lists, trees and views (phase 6a)

Phase 6 is four pull requests: 6a lists and trees (this section), 6b the
data table, 6c the tree table, 6d media (carousel, compare, gallery).
6a builds the paginator and Load more, the virtual scroller, the tree and
tree select, the meter group, the timeline and activity feed, the order
list, the pick list, the data view and the organisation chart.

- **Client and lazy modes.** Components that page or sort records (the data
  view now, the data and tree tables in 6b and 6c) work both ways. In client
  mode (the default) they are given every record and sort and page it
  themselves. In `lazy` mode they emit a `query` (page, rows, first row, sort,
  and whether to append) on mount and on every change, and show the items,
  `total` and `loading` the owner gives back. Loading keeps the layout:
  skeletons when there is nothing to show yet, otherwise the rows dim under
  a spinner (a page or sort change) or the Load more button spins.
- **`@tanstack/vue-virtual`** (listed above) is now in use, through
  `VirtualScroller` only. The scroller's fast-scroll position label stands in
  for 10.10's thumb tooltip: native scrollbars do not report a thumb drag.
  The data view draws every loaded item and does not virtualise them.
- **Two composables.** `useDragSort` drags with pointer events, so mouse,
  pen and touch behave alike (HTML drag and drop has no touch). The tree,
  order list and pick list use it now, and the table columns and rows will
  use it in 6b and 6c. `usePullToRefresh` serves the activity feed. Pull to
  refresh works on touch only, and a Refresh button is always shown as well,
  so the feed can be refreshed with a mouse or keyboard.
- **The tree is flat.** It draws its visible rows as one list of treeitems,
  with `aria-level`, `aria-setsize` and `aria-posinset`, and keyboard focus
  is held with `aria-activedescendant`. This is what lets it switch to the
  virtual scroller above 200 rows, and lets the tree select keep focus in
  its search field. Tree select drives the tree with `controlled` (it owns
  the keys) and `openOnTap` off (a tap selects rather than opens). On phones
  the tree select is a tall sheet, not full screen, as the cascade select is
  (phase 4).
- **The pick list draws its own tabs on phones**: two tabs over one list.
  `data/` cannot import `layout/Tabs` (the category direction above), so the
  pick list has its own small roving tab list.
- **The organisation chart's `stack` option.** 10.04.1 allows a very wide
  level to "wrap into a column under the parent" but does not draw it. A
  node with `stack: true` lists its children one under the other below it,
  indented 24. The parent's line drops from its centre and runs left to a
  spine in the middle of the indent, and the spine meets each child at the
  middle of its node. The lines are elbows only, as 10.04.1 requires. The
  option is set per node, so a chart stacks only its widest levels. The
  keyboard does not change: ← → still move between the stacked children,
  and ↑ goes to the parent. Phones ignore `stack` (the chart is an indented
  list there). `OrgNode.stack` documents this, and the `Stacked` story
  shows it.
- **Organisation chart counts.** A collapsed node shows how many people are
  under it: its own `count`, or else the people among its loaded
  descendants. A child with a `count` (a team of 6) counts as that many; a
  person child counts as one plus the people under it; teams and labels add
  none of their own.
- **Avatar sizes.** The specification asks for avatars of 26 and 28 (the
  organisation chart on desktop and phones, the activity feed). These use
  the nearest avatar tile, 24 (`s`), rather than a new tile size.
- **The meter group (03.11) lives in `data/`.** It shows values, as the
  other data components do, although its specification page is among the
  elements.
- **Accessibility deviations:**
  - The activity feed's day headings are `aria-hidden`, and each article
    reads its day as visually hidden text. Headings between the articles of
    a `feed` break axe's `aria-required-children` rule.
  - The meter group's bar is `aria-hidden`; its legend list carries the
    numbers.
- **Timeline detail animation.** The timeline's detail opens to its natural
  height with `interpolate-size: allow-keywords`. Browsers without it show
  the detail at once.
- **New tokens:**
  - element sizes `tree-row`, `tree-indent`, `tree-select-indent`, `meter`,
    `timeline-marker-width|height`, `list-item`, `list-thumb`, `card-media`,
    `card-media-phone`, `data-grid-gap`, `feed-comment-pad`, `org-toggle`,
    `org-level-gap`, `org-level-gap-toggle`, `org-canvas` and
    `org-stack-indent`;
  - widths `tree-select-max`, `data-card-min` and `org-node-min|max`.
- **New icons:** first_page, last_page, drag_indicator, filter_alt,
  keyboard_arrow_up|down, keyboard_double_arrow_up|down|left|right,
  fit_screen, sort, swap_vert, comment, vertical_align_top|bottom, and
  add_circle and remove_circle.
- **Guide candidates:**
  - client and lazy modes, and the shape of the query;
  - pointer-based drag and drop, instead of HTML drag and drop;
  - pull to refresh always paired with a button.

### The data table (phase 6b)

6b builds the data table (10.01): `DataTable` in `data/`, with internal
parts for its rows, cells, header cells, editor, filter, column chooser,
filter chips, cards and the phones' sort and filter sheet, and pure modules
for the model (filter, sort, group, page), the column layout and the grid
keys.

- **The menus moved to `overlays/`.** `Menu`, `TieredMenu`, `ContextMenu`
  and `PageMenuHost` were in `navigation/`, which `data/` may not import
  (the category direction above). A menu is a floating layer, as the
  popover is, so they now live in `overlays/`, which every middle category
  may import. Their story titles moved to "Overlays/…". Navigation
  components (menu bar, split button, side bar, …) import them from there.
- **Table or grid, chosen by the table.** A table for reading is a plain
  `table` (no role): its buttons, checkboxes and links are in the Tab
  order, and the link column's cells are row headers (`th scope=row`). Once
  cells are interactive (cell or row editing, or cell selection) it becomes
  `role=grid`: one Tab stop, the arrow keys between cells (Home, End,
  Ctrl+Home/End, PageUp/PageDown by 10), Enter or F2 edits, Space selects
  the row, Shift + arrows extend a cell range and Ctrl+C copies it as
  tab-separated text, Esc cancels. The owner does not choose the role.
- **`aria-selected` only in a grid.** Rows carry `aria-selected` only when
  the table is a grid; a plain table states the selection through each
  row's checkbox or radio ("Select INL-0420"), as `aria-selected` is not
  allowed on a plain table's rows.
- **Cards, by phone or by width.** 10.01.9 switches to cards "below 600 px
  wide". `cards` decides when: `auto` (the default) on a phone or when the
  table itself is narrower than `cardsBelow` (600, measured with a
  ResizeObserver, so a table in a narrow panel turns into cards too);
  `phone` only on phones; `always`; `never`. Each column may give its card
  role (`title`, `id`, `status`, `value`); without roles the first text
  column titles the card. A card has one link, its title. Selection on
  cards starts with a long-press or "Select" in the card's menu (the
  keyboard way in); then an ink bar shows the count, and the selection
  actions move to a bottom bar.
- **Client and lazy**, as the data view (6a). In lazy mode the table emits
  `query` with the filters as well; "All 240" emits `select-all` for the
  owner to select across pages.
- **Sort, filters and page follow their props but are the table's own**,
  so a one-way `:filters` still clears with "Clear filters". The column
  layout (order, widths, hidden) and the sort are remembered under
  `persistKey`.
- **The sticky header sticks inside the table's own scroll area.** A table
  that scrolls sideways is its own scroll container, so its header cannot
  stick to the page. Give `scrollHeight` for a header that stays while the
  rows scroll; without it the header scrolls away with the page.
- **The editor is 28 high**, the fields' S size, not the 26 of 10.01.7, so
  the table reuses the form fields instead of a size of their own.
- **The empty state's icon is 24** (`xl`), not 26: the nearest icon size.
- **Frozen columns** are sticky cells: up to two at the start (after the
  utility columns) and one at the end (before the actions). A frozen
  column without a width is 160. The soft edge shows once the rest has
  scrolled 4 px.
- **Virtual rows** need `virtual`, a `scrollHeight` and `paging="none"`,
  and do not group; the rows are drawn between two spacer rows, so the
  table keeps its native semantics.
- **Refresh.** `refreshable` adds a Refresh button to the toolbar and, on
  cards, pull to refresh (touch only) from the top of the nearest scrolling
  ancestor; both emit `refresh` with a `done` callback, and the button spins
  until it is called. As for the activity feed, the pull is always paired
  with the button.
- **Row ripple.** Rows and cards take `v-ripple`. A table row cannot hold
  an element of its own (the browser makes it a cell), so each cell draws
  its part of the band (see the graphical passes below).
- **The filter row's values columns take several values** (a multiple
  select, "Any" when empty), the same filter as the header's checklist.
- **New tokens:**
  - element sizes `data-table-header`, `data-table-row-compact`,
    `data-table-row`, `data-table-row-comfortable`, `data-table-cell-pad`,
    `data-table-select`, `data-table-toggle`, `data-table-action`,
    `data-table-bar`, `data-table-filter-row` and `data-table-edge`;
  - widths `data-table-columns`, `data-table-auto-column` and
    `data-table-cards`.
- **New icons:** lock_open, view_column, segment, filter_alt_off,
  table_rows, grid_on, select_all and check_box.
- **Guide candidates:**
  - the automatic table or grid role;
  - card roles for tables on phones;
  - the query of a lazy table (page, sort, filters, append).

### The tree table (phase 6c)

6c builds the tree table (10.09): `TreeTable` in `data/`, with
`TreeTableDrill` for phones and a pure model (`tree-table-model.ts`).

- **One engine for both tables.** What the data table and the tree table
  share moved out of `DataTable.vue` into `use-table.ts` (layout, sort,
  filters, page, selection, locks, editing, grid keys, context menu, header
  tools, frozen columns, loading, virtual rows, refresh) and five template
  parts (`TableBars`, `TableHead`, `TableStatus`, `TableFooter`,
  `TableLayers`), each with its own styles. A table brings its pipeline
  (filtered and sorted rows into body entries), its role and its own keys;
  the data table keeps grouping and cards. Rows and cells are shared
  (`DataTableRow` draws the tree column when the context has a tree).
  `TableBaseProps` holds the shared props.
- **Always a treegrid** (10.09.1), on desktop: one Tab stop, cells by the
  arrow keys; on the tree column → opens, ← closes or moves to the parent;
  `*` opens the siblings. Unlike the data table's grid, a click on a row
  still selects it, as 10.09.1 asks.
- **Nesting:** children in `children` (or `childrenField`); `hasChildren:
  true` without children is a lazy parent: opening it emits
  `load-children(row, done)`, and `done` takes the children or nothing
  (the owner added them to the rows).
- **Parents sum their leaves** in every column with an `aggregate`; the
  sum is the parent's value, so it also sorts and filters by it.
  `totalRow` adds the totals under the body.
- **Filtering keeps the hierarchy:** with path (default; the parents kept
  for a match are muted at 45 % and open) or matches only (a flat list,
  each match with its path below); the toolbar switches while a filter is
  on (`v-model:filterMode`). Matches are counted out of every loaded row.
- **Cascading selection** is off by default (`cascade`); it reuses the
  tree's rules (10.08): a parent is checked when all its rows are, mixed
  when some are.
- **Structure changes are the owner's.** Add child, Indent, Outdent and
  Delete join the row's actions (`structure`); Alt + ↑ ↓ moves among
  siblings; Tab and Shift+Tab indent and outdent while editing the tree
  column; drag to move (`draggable`, mouse). Moves are emitted as one `move`
  (row, target, before · after · inside), with `add-child` and `delete`;
  `applyTreeMove` applies a move to plain arrays. It is not named
  `applyMove`, which the tree exports.
- **The selection checkbox stays in its utility column**, not after the
  toggle (10.09.2), so the header checkbox and the rows line up as in the
  data table.
- **Phones:** `mobile` is `drill` (default) or `inline`; `mobileWhen` and
  `mobileBelow` decide when, as the data table's `cards`. The drill-down
  shows the path as its own breadcrumb (the navigation breadcrumb is in a
  category `data/` may not import).
- **New tokens:** element sizes `tree-table-indent`,
  `tree-table-indent-phone`, `tree-table-row-phone` and
  `tree-table-crumbs`; the width `tree-table-column`.
- **New icons:** format_indent_increase and format_indent_decrease.
- **Guide candidate:** structure changes emitted for the owner to apply.

### Media (phase 6d)

6d builds the media components (11) in `data/`: `Carousel`, `Compare`,
`Gallery` and `GalleryViewer`. They share `MediaItem` (source, alt text,
title, caption, thumbnail, size, download URL).

- **The viewer stands alone.** `GalleryViewer` is exported on its own, so
  a carousel's slide (`openable`, `open`) or any image in a record opens
  the same viewer the gallery uses. It opens growing from `origin` (the
  tile) and returns focus to it.
- **Two new composables.** `useSwipe` (touch only: follows the finger,
  commits past a share of the size or on a flick, axis "lock" for the
  viewer's sideways and down swipes) and `useZoomPan` (100–400 % in 50,
  drag to pan within the edges, pinch). The side-by-side compare binds one
  `useZoomPan` to both panes, which keeps their zoom and pan in sync. The
  bottom sheet keeps its own drag code, which also snaps between heights.
- **Mixed-ratio galleries** lay justified rows out from each item's
  `width` and `height`; without them the image is measured once it loads
  (the row reflows), and a development warning names the missing sizes.
  Phones always show 1:1 tiles.
- **Carousel slides** are images, or anything the `#slide` slot draws
  (cards keep their own actions). Slides out of view are inert. Autoplay
  reads its interval from `--delay-carousel-autoplay`, and is off on
  phones and with reduced motion.
- **Compare values:** in the slider the value is the share of the first
  image shown (a label click goes to 0 or 100 %); in fade it is the
  second image's weight.
- **Deviations:** the gallery caption's muted line uses the 12 caption
  role (no 10 role exists); the hover zoom icon is 24 (icon sizes have no
  22). Story images are generated SVG placeholders
  (`tests/mocks/fixtures/media.ts`).
- **New tokens:** colours `viewer-backdrop`, `viewer-backdrop-phone`,
  `viewer-ink`, `viewer-ink-muted`, `viewer-tint`, `compare-handle`,
  `compare-handle-ink`; the width `gallery-tile-min`; element sizes
  `carousel-indicator`, `carousel-thumb`, `carousel-peek`,
  `compare-handle`, `compare-handle-phone`, `gallery-row`, `viewer-bar`,
  `viewer-thumb-width`, `viewer-thumb-height`; delays `carousel-autoplay`
  and `reduced-crossfade`. The life bar gains the accent tone.
- **New icons:** pause, play_arrow, arrow_range, broken_image.
- **Guide candidates:** the swipe and zoom composables; the viewer as the
  one way to show an image large.

### Library rules (conformance pass)

After phase 6d the library was checked against the guide's rules; these
decisions came out of it.

- **Private parts live in their component's folder.** A part that only one
  component uses (`DataTableRow`, `TableBars`, `DataViewItem`, …) is a
  `.vue` file in that component's folder, not a folder of its own. A part
  that is exported, or used by more than one component, is a component with
  its own folder: so `GalleryViewer` moved from `Gallery/` to
  `GalleryViewer/`. Guide 101 does not say where private parts go.
  **Guide candidate.**
- **The folder pattern (FE-STR-003)** is checked by the `component-folders`
  contract test: every `.vue` file is in its own folder or in its
  component's, and every component folder has its test and `index.ts`.
  `<Name>.scss` is left out when a component has no styles of its own
  (`TieredMenu`, `PageMenuHost`, `DialogHost`), as `<Name>.types.ts` is when
  trivial; styles are never inline in the `.vue` file. `TreeTable` also
  reads `DataTable.scss`, since it draws the data table's rows and bars.
  Components that were tested inside another component's test file
  (`CardGrid`, `PageMenuHost`, `RadioButton`, `InputGroupAddon`) now have
  their own; `FieldBox`, `FieldPanel`, `OptionList`, `AccordionItem` and
  `TieredMenu` gained tests.
- **Styling stays in the component's SCSS (FE-STY-003).** The rule puts
  layout, spacing, sizing and simple colours in Tailwind utilities in the
  template. The library keeps them in the component's SCSS file instead:
  the specification gives every component its own measures (heights
  28 · 36 · 44, paddings, edges, phone sizes) and its states change them,
  so one file per component, read beside its specification page, is what a
  review compares. Values still come only from tokens (FE-STY-002); views
  that arrange components may still use Tailwind utilities.
- **Built-in texts are overridable (FE-I18N-005).** Every shared component
  with built-in texts has a typed `texts` prop: keys under `common`, limited
  to the namespaces of the component and of the shared components inside it
  (`TextOverrides<"paginator" | …>`), each value keeping the default's
  placeholders and plural forms. `useTexts` (`shared/composables`) reads
  them: a component merges its own `texts` over those of the shared
  component around it and passes them on, so a data table's overrides reach
  its paginator; private parts only inherit. Components without texts of
  their own still take `texts` and pass them to the components inside. The
  `texts` contract test checks that every folder using `common.*` strings
  has the prop and calls `useTexts`, and that no locale file sits in
  `shared/components`. `Paginator` no longer uses `<i18n-t>`, which reads
  the locale directly: it splits the translated message around its
  placeholders.
- **Tests assert texts through keys (TST-STR-005).** `tk(key, named,
  count)` (`tests/utils/texts.ts`) gives a `common.*` text in the default
  language as the components resolve it, so a wording change in
  `en.json` breaks no test. Test data (an item labelled "Delete") stays
  literal. The `texts` contract test fails on a component test that
  asserts one of the component's own texts as a literal: in a matcher's
  arguments, an `aria-label` selector or a `=== "…"` comparison.
- **Rule IDs in test names (TST-STR-002).** Tests name the specification
  section they follow (`"Paginator (10.05)"`) and, when they verify a guide
  rule, its ID as well (`"takes its texts as overrides (FE-I18N-005)"`).

### Graphical passes

After phase 6 every component was reviewed in Storybook, on desktop and on
phones, in both themes. Besides fixes to the specification's measures,
these decisions came out of it.

- **The ripple also answers the mouse.** 01.13.3 keeps the band for touch;
  it now also runs on a left mouse press, shorter: touch spreads in 450,
  stays at least 300 from the press and fades in 300 (`--delay-ripple-spread`,
  `-hold`, `-fade`); the mouse in 300, 150 and 200 (`-mouse` tokens). The
  keyboard keeps the instant pressed fill. On a table row the band is drawn
  in each cell; a container is positioned for the band only while a band is
  in it, counted, so a double click's second band keeps it.
- **Overflowing bars come back.** `useOverflow` measures fractional widths,
  watches the items as well as the bar, and takes a `max` (the button
  group's cap, three on phones), so items folded into More return when the
  room or the cap grows.
- **Cascade select:** `overflow` `slide` (default) or `extend`. Slide opens
  levels on a click or →, hover only marks a row: a level sliding under a
  moving pointer would open the next. Extend also opens on hover while the
  columns stay put.
- **New options**, each defaulting to the earlier behaviour unless said:
  - `Button` `fill="subtle"`: no fill, the label turns accent and
    underlines on hover (the lowest emphasis); `ToggleButton`
    `variant="subtle"`.
  - `Rating` `allowHalf`; `InputOtp` `groups` (`[4, 4]`, `[3, 2, 3]`);
    `TreeSelect` `selectable` (`all` or `leaves`); `Select`
    `multipleDisplay` (`chips` or `text`).
  - `DatePicker`: time columns with `minuteStep`, the date format of the
    locale (Luxon), `showToday` (default true) to hide Today / Now; its
    panel fits its content (`FieldPanel` `wide`).
  - `DataTable`: the active filters show as chips above the table only;
    `filterRowChips` shows them in the filter row too (off by default).
  - `ScrollArea`: horizontal arrows off by default, the thin scrollbar
    shows instead.
- **Subtle fields with float labels** sit as ifta fields (52, label above
  the value, the same space above and below); under a top label the subtle
  field loses the box's space above the value.
- **Outlined cut and slanted buttons** draw their hover and pressed tint in
  a layer clipped to the shape, under the outline.
- **The splitter's grip** is a gap in the line (a mask), not a painted
  patch.

### How the work is split

- `feat/component-library` collects the work; each phase is a branch
  `feat/component-library-phase-<n>-<name>` with a pull request into it:
  1. foundations: tokens and themes, typography, fonts, icons, `Icon` and
     `Logo`, favicons, mixins, shared composables, the `tokens`, `typography`
     and `icons` contract tests, Storybook;
  2. layout and elements;
  3. buttons, feedback and overlays;
  4. form fields;
  5. panel and navigation;
  6. data and media, as four pull requests: 6a lists and trees, 6b the data
     table, 6c the tree table, 6d media;
  7. example screens, then `docs/conformance.md`.
- A component is built only when it can be built whole: a component needing
  one of a later phase moves to that phase. So: page shell to phase 5
  (navigation, drawer); hotkeys help and scroll top to phase 3 (dialog,
  button); inplace and fluid to phase 4 (form fields); meter group to phase 6
  (its hover tooltip). In phase 3: hotkeys help to the end of phase 4, and the
  confirm dialog to phase 4 (type-to-confirm needs a text field, "don't ask
  again" a checkbox); split button and button group to phase 5 (with the
  menu); the mobile back gesture that closes overlays to phase 5 (router and
  page shell).
- A component is done when its folder is complete (FE-STR-003), it implements
  the desktop, mobile, motion and accessibility parts of its specification, its
  tests cover keyboard, focus and an axe scan, its stories show every state in
  both themes, and its built-in strings are in the shared locale.

## Consequences

- Phase 1 closed FE-TYP-001…003, FE-FONT-001…004, FE-ICON-001, 003, 004,
  005, FE-ASSET-001 and FE-STY-006 in `docs/conformance.md`.
- Storybook runs from the portal's Vite configuration without the portal page
  plugin; foundations pages (colours, type roles, spacing and density, lines,
  elevation and the cut, the icon union) are stories in `frontend/stories/`.
- eslint-plugin-vue's template layout rules are turned off in the core app's
  ESLint configuration, since Prettier formats templates, and so is
  `no-undef` in single-file components (vue-tsc checks names, as tsc does in
  `.ts` files); both belong in the platform's shared configuration. Stylelint
  accepts Vue's `:deep`, `:slotted` and `:global`.
- Storybook and the two runtime libraries are new dependencies of the core
  frontend; Renovate keeps them current.
- Storybook's port 6006 is published by the development container (the
  workspace's `docker-compose.yml.template`).
- Contract tests compile the style entry points with Sass and read the emitted
  CSS (`frontend/tests/utils/styles.ts`), so a token or role missing from a
  theme, script or device fails CI, not a page.
- Two guide candidates come from the foundations (density, the subsetting
  tool), besides the runtime libraries and the media category above; phase 4
  adds two (the date library, the confirm memory in local storage).
- Luxon is a third runtime library of the core frontend (phase 4).
- Vitest's file-system module cache keys a component by its own source, so
  a change to a props interface in a `.types.ts` file can leave a stale
  component in the cache (its prop missing at run time). After changing
  types that components declare as props, run `npx vitest --clearCache`.
- Without the specification in the repository, a reviewer compares a component
  with its page in the local copy.

## Outcome of the guide candidates

All became rules, except the table's automatic table or grid role and its card roles on phones:
those stay in the component's own specification and tests (platform ADR 0008, formerly dev-environment ADR 0010). The rest:
runtime libraries and subset-font (504, guide 1.11.0), density (FE-STY-007), media in `data/` and
private parts (101), back, F6 and the context menu (FE-SHELL-007…009), shared behaviour
(FE-STR-009), remembered state and "don't ask again" (FE-SDK-004, 005, guide 2.0.0), the list
query (BE-API-034, 035), lazy lists and components that emit changes (FE-STR-009, FE-STR-010,
guide 2.2.0).
