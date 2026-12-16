# AGENTS.md - Trail Imprint – Post Colophon

## Project

- Name: Trail Imprint – Post Colophon
- Slug: `trail-imprint-post-colophon`
- Block name: `post-colophon-block/colophon`
- Text domain: `trail-imprint-post-colophon`
- Prefixes: `trail_imprint_` (functions, hooks, handles), `TRAIL_IMPRINT_` (constants), `--pcb-` (CSS custom properties), `pcb-` (CSS classes and DOM IDs)
- Namespace: `PostColophonBlock`
- Min WP: `6.7` | Tested up to: `7.2` | Min PHP: `8.2`
- License: `GPL-2.0-or-later`
- Planning notes: `~/no-icloud/2nd Brain/1. Projects/Post Colophon Block/Project Overview.md`

## Core Architecture

- Standalone WordPress Block Directory plugin providing one top-level block (`post-colophon-block/colophon`) with zero `wp-admin` menus, settings screens, external API calls, or companion plugin dependencies.
- `save.js` serializes a semantic `<section>` with a heading (`h2`–`h4`) and a `<dl>` of disclosure rows, or a native `<details>`/`<summary>` when the author turns on collapsing, directly into `post_content`, so deactivating the plugin preserves every disclosure sentence. No PHP render callback. The only front-end script is the print-expansion helper (`src/view.js`), which opens collapsed colophons before printing.
- AI involvement labels follow the AI Influence Level (AIL) v2.0 scale, levels 0 to 6 (https://danielmiessler.com/blog/ai-influence-level-ail, updated 2026-10-24). Text and media carry separate levels; art never moves the text level.
- Total shipped PHP outside `vendor/` must stay strictly under 10 KB to pass WordPress.org `Block_Plugin_Checker::check_php_size()` without warnings, and avoid forbidden Block Directory functions (`wp_localize_script`, `wp_add_inline_script`, `header`, `wp_redirect`, `wp_safe_redirect`, `add_shortcode`).
- `build/` artifacts are tracked in git so direct Git installs and WordPress Playground blueprints work without a local build step.

## Standards

- WordPress Coding Standards (`composer phpcs`), PHPStan level 6 (`composer phpstan`), PHPUnit (`composer test`).
- `@wordpress/scripts` JS and CSS lint (`npm run lint:js`, `npm run lint:css`), Node unit tests (`npm run test:unit`), Block Directory package check (`npm run check:block-dir`), and Playwright E2E + Axe (`npm run test:e2e`).
- WCAG 2.2 AA compliance for all editor and frontend UI, including dark mode, RTL, `forced-colors`, print expansion, and `>= 12px` metadata sizing.
- Security Trinity: sanitize input, validate against strict allowlists, escape output contextually.
- Commit convention: Emoji-Log (`📦 NEW:`, `👌 IMPROVE:`, `🐛 FIX:`, `📖 DOC:`, `🚀 RELEASE:`, `🤖 TEST:`, `‼️ BREAKING:`).
- Release gate: never tag, cut a GitHub Release, or upload/submit to WordPress.org without explicit user authorization.
