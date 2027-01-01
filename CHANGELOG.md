# Changelog

All notable changes to Trail Imprint – Post Colophon are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- [Individual image credits](https://github.com/courtneyr-dev/post-colophon-block/pull/33) with optional AI levels and notes, shared across repeated uses of an attachment.
- [Contribution credits](https://github.com/courtneyr-dev/post-colophon-block/pull/34) for linked passages and timed media, with source links, reuse terms, human review reminders and selected JSON or CSV downloads.

### Fixed

- [Author credit text](https://github.com/courtneyr-dev/post-colophon-block/pull/35) retains angle brackets and ampersands when WordPress filters block attributes on save.

## [0.1.0] - 2026-12-11

### Added

- `post-colophon-block/colophon` block (`apiVersion` 3) that saves static HTML into post content, with no PHP render callback, REST route, settings screen, or external request.
- Separate AI Influence Level (AIL) v2.0 levels for text and for images and media, using Daniel Miessler's seven labels. Both default to unset, and an unset level renders nothing.
- Images and media note, tools and sources row (links allowed), process note, and license row. Creative Commons licenses link to their deed with `rel="license"`.
- Optional collapsible layout: the heading stays visible and names the region, and a native `<details>`/`<summary>` ("Show details" plus a level hint) holds the rows. A "Start open" option shows it open on load.
- Print expansion through a CSS `::details-content` rule and a `beforeprint`/`afterprint` view script. Print styles force black text on a transparent background, overriding author colors.
- The first level row spells out the acronym, as in "AI Influence Level (AIL) 2: ...". Level rows and the summary hint use translatable templates, so translators can reorder them.
- Saved markup never depends on locale data loaded later. The editor copies the current locale's strings into a `labels` attribute at insert, and `save()` reads only attributes, falling back to English.
- Custom license text is a plain-text rich text field, so text with angle brackets survives kses for Authors without `unfiltered_html`.
- Opt-in "About the AI Influence Level scale" link, off by default.
- WCAG 2.2 AA styles: theme-inherited colors, logical properties for RTL, `forced-colors` borders, reduced motion, 12px minimum metadata text, and a 44px summary target.
- Node model tests, PHPUnit WordPress.org review guards, and Playwright end-to-end tests with axe on Chromium, Firefox, and WebKit.
