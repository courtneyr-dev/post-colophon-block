# Trail Imprint – Post Colophon

[Add a colophon to a draft](https://courtneyr-dev.github.io/post-colophon-block/first-colophon/)

Compare the saved HTML for a media-only disclosure with a post that has both levels. The first example should omit the text level.

A WordPress Block Directory plugin that adds one block, `post-colophon-block/colophon`, for a per-post colophon: how the post was made, how much AI touched the text and the media, which tools and sources you used, and the license.

If you activate both plugins, Post Colophon Block registers the block. Deactivate Post Colophon Block to use Trail Imprint. Existing posts keep the same block name and saved HTML.

## Credit one part of a post

Select the Post Colophon block to edit image names and notes. In **Image disclosures**, choose a post image and set its optional **Image AI level**. Give it a public name and either a note or a level. For example, “Trail map — Jo drew the route. I used AI to extend the background.” A featured photo repeated in a gallery shares one attachment credit.

For audio, video or a passage, choose **Add a contribution**. Write the label and statement in the block. Open the panel named after the label to link the target and add details. For example, link “Spanish narration” to an audio block, set Start to `02:14` and End to `02:48`, and credit the speaker. Leave both times empty to cover the whole recording.

### Check a linked contribution

After checking a single local target, enter the reviewer and date and choose **Confirm human review**. Change the linked passage and reopen the credit panel to see the reminder. A missing target leaves the saved wording in place. Check ambiguous links, external sources and files replaced at the same URL manually. After copying a post to another site, relink the attachment and confirm the review again.

### Share selected records

In **Download public credits**, select the records and choose **Download JSON** or **Download CSV**. A change to the public credit list clears the selection. The files include public review details and omit editor links such as attachment IDs and comparison hashes. JSON preserves literal text. CSV prefixes potential spreadsheet formulas with an apostrophe.

Keep confidential information out of every field. WordPress saves block attributes in HTML comments within the post, so even a credit omitted from the rendered page can remain in the post, revisions or backups.

## Disclosure library

Save disclosures about employment, sponsorships, affiliate links or advisory roles in your WordPress account. In the Post Colophon block settings, open Disclosure library. Choose a disclosure type or enter your own. The library suggests custom types from your saved entries. Give each entry a public label under Relationship or topic and write the disclosure text. You can add an organization, role, current or former status and dates. To describe two board positions, save two entries under Board service and leadership. Only select the positions that apply to the article. Choose Add to library. Wait for “Saved to your account” before leaving the editor. If the save is unconfirmed, choose Retry account save. Check the entries that apply to this article. Only selected copies appear in the block.

For a Disclosures page, insert Post Colophon, change its heading to Disclosures and choose Use all and refresh copies. Check the result before publishing. Repeat that step and save the page after adding or editing entries. To refresh a single entry, choose Update this copy. Removing an entry from your library leaves published copies intact. Open each affected post or page and find Saved copy only in the Disclosure library. Choose the removal button for that entry (for example, “Remove Sponsorship from this post”) and save the post or page. Use all and refresh copies keeps these saved copies until you remove them.

Trail Imprint checks your account save through the built-in WordPress user API. WordPress saves your whole library in your account preferences, including entries you leave unchecked. It can keep a recovery copy in this browser. On a shared computer, use a separate browser profile. Only entries you select become part of the post. Use public wording and keep confidential information out. Clearing editor preferences may remove your library. Remove unwanted entries before deleting the plugin. Selected text becomes part of the post and may remain in revisions and backups. The plugin adds no custom REST endpoint or external service.

## What it saves

- **Rows that appear only when filled in:** Text, Images and media, Tools and sources, License, Reviewed by, Review date, WordPress version tested, and What the reviewer verified, as a `<dl>` of `<dt>`/`<dd>` pairs, followed by a `<p class="pcb-note">` process note.
- **AI Influence Level (AIL) v2.0:** text and media take separate levels from 0 to 6, using the labels in [Daniel Miessler](https://danielmiessler.com/)'s [AI Influence Level scale](https://danielmiessler.com/blog/ai-influence-level-ail). Both default to unset, and an unset level renders nothing, never "AIL 0".
- **Static HTML only:** `save.js` writes the markup into `post_content`. There's no PHP render callback, no REST route, no settings screen, and no external request, so deactivating the plugin keeps every sentence.
- **Optional disclosure:** "Let readers collapse this" keeps the heading and wraps the rows in native `<details>`/`<summary>`. The summary reads `Show details · Text AIL 2 · Media AIL 4`.
- **Locale-proof markup:** `save()` reads only attributes and never calls a translation function. The editor copies the current locale's strings into the `labels` attribute at insert, and `save()` falls back to English literals in `src/model.js`, so loading other locale data later can't break block validation.
- **Licenses:** Creative Commons options link to their deed with `rel="license"`.
- **Credit link off by default:** "About the AI Influence Level scale" appears only when the author turns on `linkScale`, per WordPress.org plugin guideline 10.

The only front-end script is `src/view.js` (about 600 bytes). It opens collapsed colophons on `beforeprint` for browsers without `::details-content` support and closes them again on `afterprint`.

## Try it in WordPress Playground

```bash
npx wp-playground-cli server \
  --mount-before-install="$PWD:/wordpress/wp-content/plugins/trail-imprint-post-colophon" \
  --blueprint=./tests/e2e/fixtures/e2e-blueprint.json
```

The blueprint seeds `/colophon-demo/`, `/colophon-collapsed-demo/`, `/colophon-rtl-demo/`, and `/colophon-unset-demo/`. Remote previews use [blueprint.json](blueprint.json).

## Development

Requirements: PHP 8.2+, Composer, Node.js 22+, npm.

```bash
npm ci
composer install
npm run build
```

Checks:

```bash
npm run lint:js
npm run lint:css
npm run test:unit
npm run check:block-dir
composer phpcs
composer phpstan
composer test
npm run test:e2e
```

Build the WordPress.org ZIP outside the repository:

```bash
npm run plugin-zip -- --out /path/to/trail-imprint-post-colophon.zip
```

`build/` is tracked in git so Git installs and Playground blueprints work without a build step.

## Documentation

- [Illustrated author guide source](docs/site/index.html)

- [Accessibility (WCAG 2.2 AA)](docs/accessibility.md)
- [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

## License

[GPL-2.0-or-later](LICENSE).
