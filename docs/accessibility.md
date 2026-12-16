# Accessibility (WCAG 2.2 AA)

Trail Imprint – Post Colophon targets WCAG 2.2 Level AA in the block editor and on published posts.

## Landmarks, headings, and lists

- **Named region when headed:** When the heading isn't empty, `save.js` outputs `<section aria-labelledby="pcb-{instanceId}-heading">` with an `<h2>`, `<h3>`, or `<h4>` (`headingLevel` defaults to `2`), in both the open and collapsible layouts. The editor deduplicates `instanceId` so two colophons in one post never share an ID.
- **No dangling labels:** When the author clears the heading, `save.js` outputs a `<div>` wrapper with no `aria-labelledby` and no empty heading element.
- **Description list:** Each row is a `<div>` holding one `<dt class="pcb-term">` and one `<dd class="pcb-desc">` inside a `<dl>`, which is valid HTML and reads as term and value pairs in screen readers.
- **Acronym spelled out once:** The first level row reads "AI Influence Level (AIL) 2: ...", and a second level row reads "AIL 4: ...".
- **No false AIL claims:** A level left at "Not shown" renders no row. An untouched block never outputs "AIL 0", because that would claim no AI involvement the author didn't state.

## Native disclosure, target size, and keyboard operation

- **Native `<details>`/`<summary>`:** When "Let readers collapse this" is on, the heading stays outside the disclosure and labels the section, and the rows sit in a native `<details>`, so `Enter` and `Space` toggle it with no custom script. The summary holds no heading element, because headings inside `<summary>` lose their heading role in several screen readers.
- **Summary text and hint:** The summary reads "Show details" followed by the levels, for example "Show details · Text AIL 1 · Media AIL 4". Each dot is `aria-hidden` and preceded by a real space, so the accessible name is "Show details Text AIL 1 Media AIL 4" with no "dot" announced and no words run together.
- **Target sizes and focus:** `summary.pcb-summary` sets `min-block-size: max(2.75rem, 44px)`. License and scale links are `inline-flex` with `min-block-size: 24px` and `min-inline-size: 24px` (WCAG 2.2 SC 2.5.8). Focus rings use `outline: 2px solid currentcolor` with a 2px offset.
- **Editor preview stays open:** The editor always shows the full colophon so authors can edit every field, with a notice naming the "Show details" control readers get.

## Color, typography, RTL, forced colors, motion, and print

- **Contrast from the theme:** Borders, rules, and surfaces derive from `currentcolor` through `color-mix()` (`32%`, `18%`, and `4%`), so they follow light and dark themes without hard-coded colors.
- **12px floor:** Terms, notes, the summary hint, and the scale line use `max(..., 12px)` font sizes.
- **RTL:** Layout uses logical properties (`padding-inline`, `margin-inline`, `min-inline-size`), so terms sit on the right in right-to-left languages.
- **Forced colors:** `@media (forced-colors: active)` sets `CanvasText` borders, `LinkText` links, and `Highlight` focus outlines.
- **Reduced motion:** `@media (prefers-reduced-motion: reduce)` turns off transitions and animations.
- **Print:** `@media print` sets `color: #000 !important` and `background: transparent !important` on the block and every descendant, with a doubled class selector that outranks `!important` preset classes such as `.has-white-color`, so author colors can't print white on white. Borders print `#000`. Closed colophons print open through two paths: a `::details-content` rule in CSS, and `src/view.js`, which opens closed `details.pcb-details` on `beforeprint` and closes the ones it opened on `afterprint`. The view script is the only front-end JavaScript.

## Automated verification

- [tests/e2e/a11y-themes-rtl-print.spec.js](../tests/e2e/a11y-themes-rtl-print.spec.js) runs `@axe-core/playwright` with the `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, and `wcag22aa` tags across light mode, dark mode (`?pcb_test_dark=1`), theme cascade overrides (`?pcb_test_cascade=1`), and RTL (`?pcb_test_rtl=1`) on Chromium, Firefox, and WebKit. It also checks the 12px and 24px floors, keyboard toggling, 390px overflow, forced colors, print colors over white-on-black author colors, and print expansion with and without the view script.
- [tests/e2e/editor-and-deactivation.spec.js](../tests/e2e/editor-and-deactivation.spec.js) runs axe inside the editor canvas, with collapsible on and off.
