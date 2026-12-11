=== Post Colophon Block ===
Contributors: courtneyr-dev
Tags: block, colophon, ai disclosure, provenance, license
Requires at least: 6.7
Tested up to: 7.2
Stable tag: 0.1.0
Requires PHP: 8.2
License: GPL-2.0-or-later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Add a colophon to any post: how it was made, how much AI touched the text and the images, which tools and sources you used, and the license.

== Description ==

Readers want to know how a post was made, and a single "AI was used" note doesn't tell them much. AI that fixed typos and AI that wrote every paragraph are different things, and an AI header image says nothing about who wrote the words.

**Post Colophon Block** adds one block, **Post Colophon** (`post-colophon-block/colophon`). You fill in only the rows that apply to the post:

* **Text:** how much AI touched the words, on the 0 to 6 AI Influence Level (AIL) scale.
* **Images and media:** a separate AIL level for art, plus a note such as "Header image made in Midjourney from my sketch."
* **Tools and sources:** the tools, data, and sources you used. Links are allowed.
* **License:** a Creative Commons license (linked to its deed), all rights reserved, or your own wording.
* **Process note:** a sentence on how a person reviewed the post.

A row only appears once you fill it in. An unset level shows nothing: the block never claims "AIL 0" for you.

The block saves plain HTML (a heading and a description list) into the post. There's no settings screen, no database table, and no request to any outside service. If you deactivate the plugin, every sentence of the colophon stays in your posts.

Readers can also get a collapsible version. Turn on **Let readers collapse this** and the heading stays visible while the rows sit behind a native `<details>` disclosure whose label repeats the levels, for example "Show details · Text AIL 2 · Media AIL 4". It opens and closes with Enter or Space and prints expanded, in black text whatever colors you chose.

== Privacy ==

Post Colophon Block makes no external requests, sets no cookies or `localStorage` entries, and adds no REST API endpoints. The optional link to the AIL scale is off by default and only appears when you turn it on.

== Installation ==

1. In WordPress admin, go to **Plugins > Add New Plugin**, or search the block inserter for "colophon".
2. Install and activate **Post Colophon Block**.
3. Edit a post and insert the **Post Colophon** block, usually at the end.
4. Choose the text and media levels in the **AI involvement** panel, a license in the **License** panel, and fill in the notes on the canvas.

== Frequently Asked Questions ==

= What is AIL? =

AIL is the AI Influence Level scale by Daniel Miessler, version 2.0 (updated October 24, 2026). It rates how much AI shaped a piece, from AIL 0 (human created, no AI involved) to AIL 6 (AI initiated, no human involvement). The scale rates text and art separately, which is why the block has two levels. Read the scale at https://danielmiessler.com/blog/ai-influence-level-ail.

The seven levels the block uses:

* AIL 0: Human created, no AI involved
* AIL 1: Human created, minor AI assistance
* AIL 2: Human created, major AI augmentation
* AIL 3: AI created, human full structure
* AIL 4: AI created, human basic idea
* AIL 5: AI created, human request
* AIL 6: AI initiated, no human involvement

= Does the block link to the AIL scale? =

Only if you turn on **Link to the AIL scale** in the **AI involvement** panel. It's off by default.

= What happens if I deactivate the plugin? =

Your colophons stay. The block saves its text as HTML inside the post, so the heading, every row, the notes, and the license link keep showing. Only the block's styling goes away.

= Can readers collapse it? =

Yes. Turn on **Let readers collapse this** in the **Display** panel. Readers see the heading and a "Show details" control, a native disclosure that works without JavaScript and opens with Enter or Space. Turn on **Start open** to show it open on page load. The editor always shows the colophon open so you can edit it.

= What language does the colophon use? =

The language your editor was in when you inserted the block. The block stores its labels, such as "Text" and "Show details", in the block itself, so changing the site language later doesn't change colophons you already published and doesn't break them in the editor. The first level row spells out "AI Influence Level (AIL)"; later mentions say "AIL".

= Does it load JavaScript on the front end? =

One small script, about 600 bytes, and only on pages that contain the block. It opens collapsed colophons before printing for browsers that don't support the CSS `::details-content` selector. Opening and closing the disclosure needs no JavaScript.

== Source Code ==

Unminified JavaScript, CSS, build configuration (`src/`, `package.json`), and the unit and Playwright tests are public at:

* https://github.com/courtneyr-dev/post-colophon-block

Build the compiled assets with `@wordpress/scripts`:

    npm install && npm run build

== Changelog ==

= 0.1.0 =
* New: `post-colophon-block/colophon` block with static HTML saved in post content.
* New: Separate AIL v2.0 levels for text and for images and media, each unset by default.
* New: Tools and sources, process note, and license rows that appear only when filled in.
* New: Optional collapsible layout using native `<details>` and `<summary>` under a visible heading, with a level hint in the label and print expansion.
* New: Labels are stored with each block, so a later language change never invalidates saved colophons.
* New: Opt-in link to the AIL scale page.
