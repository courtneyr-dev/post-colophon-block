=== Trail Imprint – Post Colophon ===
Contributors: courane01
Tags: colophon, ai disclosure, credits, sources, block
Requires at least: 6.7
Tested up to: 7.2
Stable tag: 0.2.0
Requires PHP: 8.2
License: GPL-2.0-or-later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Add an AI disclosure to a WordPress post. Credit sources, name your tools and set separate AI levels for text and images.

== Description ==

You wrote the trail guide and used AI to illustrate it. The **Post Colophon** block lets you explain each choice at the end of the post. Readers can see what you wrote, where the data came from and which parts you checked.

[Add your first colophon](https://courtneyr-dev.github.io/post-colophon-block/first-colophon/) or [read the Trail Imprint handbook](https://courtneyr-dev.github.io/post-colophon-block/). [See a published disclosure](https://courtneyr.dev/2026/12/30/trail-imprint-wordpress-ai-disclosure/) that distinguishes a banner from screenshots.

= Disclose AI use for text and images =

Choose an AI Influence Level (AIL) for the writing and another for images and media. Both start at **Not shown**. The block never assigns a level for you. Add a note about the illustration or explain how you checked the draft.

= Credit one image =

Select Post Colophon and open **Image disclosures** in the block settings. Use **Choose a post image** to pick a photo or **Add remaining post images** to include every available attachment. If an external image is missing from the list, choose **Add image manually**.

In the block, enter a **Public image name** that readers can recognize, such as “Trail map above the elevation chart.” Add a note in the block or choose **Image AI level** in the sidebar. A name alone won’t display a credit. If you use the same attachment as the featured image and in a gallery, one credit covers both uses.

= Credit a passage or recording =

Choose **Add a contribution** in the block. Enter “Spanish narration” under **Credit label** and “I recorded the introduction again after the interview” under **Public statement**.

Open **Spanish narration** in the block settings. Under **Linked content**, choose the recording. Enter `02:14` for Start and `02:48` for End. Preview the post to check the interval. Leave both times blank for the whole recording. An incomplete or reversed interval hides the credit until you correct it.

For a passage, give the target block a unique HTML anchor under Advanced, then select it under **Linked content**. For a printed source, choose **Manual description** and enter the page or slide. Add the contributor, role, public source link and reuse terms that apply to that item.

= Credit sources and show a license =

Link to the original data, list your tools and choose a Creative Commons license, all rights reserved or custom wording. Empty fields stay out of the published post. Readers see the full colophon unless you enable a collapsible disclosure.

= Record a human review =

For a WordPress.org Docs article about the Image block, open Human review in the Post Colophon block settings. Enter the reviewer’s public name under Reviewed by, the Review date, the WordPress version tested and What the reviewer verified. For example, “I changed the alt text, saved the post and checked the published image.” Leave unknown fields blank. These public details describe a check you performed. The block does not verify it for you.

For a single contribution, link one local item, enter **Reviewed by** and **Review date**, then choose **Confirm human review** after checking the work. The editor can flag changes to the linked content or source. Removing the target leaves the public wording intact. Check duplicate anchors and copied attachment links manually. A file replaced at the same URL can escape detection.

= Download selected credits =

For an unlinked contribution, choose **Unlinked credit type** in the sidebar to classify it as an image, URL, or page or slide in downloads. The default is **Manual description**. Choosing a type does not link the credit or confirm a review.

Open **Download public credits** in the block settings. Select the image and contribution rows you want, then choose **Download JSON** or **Download CSV**. Changing the public credit list clears your selection. Check the file before sharing it. It can include names, sources, terms and public review details.

= Reuse disclosures across posts =

Save disclosures about employment, sponsorships, affiliate links or advisory roles in your WordPress account. In the Post Colophon block settings, open Disclosure library. Choose a disclosure type or enter your own. The library suggests custom types from your saved entries. Give each entry a public label under Relationship or topic and write the disclosure text. You can add an organization, role, current or former status and dates. To describe two board positions, save two entries under Board service and leadership. Only select the positions that apply to the article. Choose Add to library. Wait for “Saved to your account” before leaving the editor. If the save is unconfirmed, choose Retry account save. Check the entries that apply to this article. Only selected copies appear in the block.

For a Disclosures page, insert Post Colophon, change its heading to Disclosures and choose Use all and refresh copies. Check the result before publishing. Repeat that step and save the page after adding or editing entries. To refresh a single entry, choose Update this copy. Removing an entry from your library leaves published copies intact. Open each affected post or page and find Saved copy only in the Disclosure library. Choose the removal button for that entry (for example, “Remove Sponsorship from this post”) and save the post or page. Use all and refresh copies keeps these saved copies until you remove them.

== Privacy ==

Treat every field as public. WordPress can store unfinished credits in block comments, revisions and backups even when readers see no row. If you removed names from a screenshot, write “I removed customer names” and leave the original names out. Downloads use your browser and omit internal attachment IDs and comparison hashes.

Trail Imprint checks your account save through the built-in WordPress user API. WordPress stores the library in your editor preferences and can keep a recovery copy in the browser. Use public wording and keep confidential information out. Clearing editor preferences may remove your library. Remove unwanted entries before deleting the plugin. Selected text becomes part of the post and may remain in revisions and backups. The plugin adds no custom REST endpoint or external service. Readers can follow links you include, including license deeds and the optional AIL scale link.

== Installation ==

1. Open **Plugins** and choose **Add Plugin** or **Add New Plugin**, depending on your WordPress version. Search for **Trail Imprint**, choose **Install Now** and activate the plugin. If you already have the ZIP, use **Upload Plugin** on the same screen.
2. Edit a post in the block editor. Search for **colophon** and insert **Post Colophon**.
3. Open **AI involvement** in the block sidebar. Set **Text level** and **Images and media level** independently. Screenshot 2 shows both settings.
4. Enter sources and a review note in the block. Choose a license in **License**. Save and preview your post. Screenshot 1 shows a published example.
5. To show a summary first, enable **Let readers collapse this** in **Display**. Try **Show details** in the preview. Screenshot 3 shows the closed summary.

== Screenshots ==

1. A colophon credits survey data, links to CC BY 4.0 and says the author rewrote and checked two AI suggestions.
2. The editor shows Text level 2 and Images and media level 4 beside a note about a trail sketch.
3. A dark theme shows the closed disclosure with Show details and Text AIL 1.
4. A right-to-left layout pairs an Arabic heading and review note with saved English labels.
5. The reviewers changed the alt text, saved the post and checked the published image.
6. The disclosure library includes Employment in this article and leaves Sponsorship unchecked.

== Frequently Asked Questions ==

= Can I disclose AI use for a banner without assigning a level to my writing? =

Yes. Leave both overall levels at **Not shown**. In **Image disclosures**, choose the banner and set its **Image AI level**. Enter a public name in the block. Preview the post and check that the level appears beside the banner credit only.

= What is AIL? =

AIL is the [AI Influence Level scale](https://danielmiessler.com/blog/ai-influence-level-ail) by [Daniel Miessler](https://danielmiessler.com/), version 2.0 (updated October 24, 2026). It rates how much AI shaped a piece, from AIL 0 (human created, no AI involved) to AIL 6 (AI initiated, no human involvement). The scale rates text and art separately, which is why the block has two levels.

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

Your colophons stay. The block saves its text as HTML inside the post, so the heading, every row, the notes, and the license link keep showing. You lose the plugin styles, print helper and block controls. Deleting the plugin also keeps saved HTML.

= Can readers collapse it? =

Yes. Turn on **Let readers collapse this** in the **Display** panel. Readers see the heading and a "Show details" control, a native disclosure that works without JavaScript and opens with Enter or Space. Turn on **Start open** to show it open on page load. The editor always shows the colophon open so you can edit it.

= What language does the colophon use? =

The block uses the translations available when you insert it. Screenshot 4 shows saved English labels in a right-to-left layout. The block stores its labels, such as "Text" and "Show details", in the block itself, so changing the site language later doesn't change colophons you already published and doesn't break them in the editor. The first level row spells out "AI Influence Level (AIL)"; later mentions say "AIL".

= Does it load JavaScript on the front end? =

A print helper opens closed disclosures before printing and restores them afterward. Opening and closing the disclosure needs no JavaScript.

= Where can I get help? =

Use the source repository's issue tracker for general questions. Follow SECURITY.md to report vulnerabilities privately.

== Source Code ==

Unminified JavaScript, CSS, build configuration (`src/`, `package.json`), and the unit and Playwright tests are public at:

* https://github.com/courtneyr-dev/post-colophon-block

Build the compiled assets with `@wordpress/scripts`:

    git checkout 6858d426a1a3a872c56d55b11590e183eb26b0ac
    npm ci && npm run build

== Changelog ==

### Unreleased

* Credit individual images, passages and timed segments without changing the overall AI levels.
* Record a human review for linked content and download selected credits as JSON or CSV.
* Preserve angle brackets and ampersands when Authors save image and contribution text.

### 0.2.0

* **Three colophon styles.** Choose Editorial note, Role credits or Closing column in the block’s Styles panel. [Compare the three styles](https://courtneyr-dev.github.io/post-colophon-block/display/#change-the-style).
* **A link to your credits.** Give the closing column an HTML anchor such as `credits` under Advanced. A link to `#credits` takes readers straight to it.

### 0.1.0

* **Separate disclosures for text and images.** [Add a Post Colophon](https://courtneyr-dev.github.io/post-colophon-block/first-colophon/) and choose an AI Influence Level for each. You can include a link to the scale.
* **Sources and review notes.** Credit your sources, explain what you checked and add a license. The block saves the text and labels with your post, so changing the site language preserves the original wording.
* **A shorter display.** Readers can [expand a summary](https://courtneyr-dev.github.io/post-colophon-block/display/#show-a-summary-first) to see the details. Printing opens them automatically.
