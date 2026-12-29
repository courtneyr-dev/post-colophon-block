---
title: "Build and test Trail Imprint"
description: "Identify the registered block, build the editor assets and check a WordPress post after a plugin or theme change."
---

The [Trail Imprint repository](https://github.com/courtneyr-dev/post-colophon-block) contains one block, `post-colophon-block/colophon`. Its [WordPress.org slug](https://wordpress.org/plugins/trail-imprint-post-colophon/) is `trail-imprint-post-colophon`.

## Build from source

Use PHP 8.2 or later, Composer, Node.js 22 or later and npm. From the repository root, run these commands.

```sh
npm ci
composer install
npm run build
npm run test:unit
npm run check:block-dir
composer test
```

The repository tracks the compiled block in `build/`. Compare the generated files before committing. The [contribution guide](https://github.com/courtneyr-dev/post-colophon-block/blob/main/CONTRIBUTING.md) covers the project workflow.

## Check a theme change

Use a test site with a draft. Add a heading, a source link and a media note. Try each [block style](../display/), then switch to the collapsible layout. Compare the editor and post preview at narrow and wide widths. [Check keyboard focus and print](../accessibility/) with the rows closed.

## How the block saves content

The [save function](https://github.com/courtneyr-dev/post-colophon-block/blob/main/src/save.js) writes the colophon into the post. A heading gives the block a `section` wrapper. Without a heading, it uses a `div`. The disclosure rows form a description list. A process note on its own needs only a paragraph.

The collapsible layout uses `details` and `summary`. The saved labels travel with the block. The [print helper](https://github.com/courtneyr-dev/post-colophon-block/blob/main/src/view.js) handles the print preview. There’s no PHP render callback.

To test an update, reopen a saved draft and check for block validation errors before saving. Compare its text and links with the earlier preview.
