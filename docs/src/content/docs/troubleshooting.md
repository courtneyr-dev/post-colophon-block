---
title: "Troubleshoot a colophon"
description: "Find a missing block or row, restore a scale link and check a disclosure that still shows old wording."
---

Start by saving the draft and opening the post preview. The editor shows field prompts and keeps the details open so you can edit them.

## The inserter can’t find Post Colophon

Check that **Trail Imprint – Post Colophon** is active. Search for **colophon** in the block editor. Ask the site administrator whether the editor limits allowed blocks. If you installed a source checkout, check for `build/block.json` or [install the packaged plugin](../installation/).

## The heading or a row disappeared

A heading alone produces no colophon. Enter a source, review note or other disclosure. The block omits empty rows. For a custom license, enter the license wording in the block. Save the draft and check the preview again.

## The scale link is missing

Select at least one [AI Influence Level](../ai-influence-levels/) and turn on **Link to the AIL scale**. If both levels are **Not shown**, the published block omits the link.

## The summary won’t close

Try **Show details** in the post preview. To start with the rows closed, turn on **Let readers collapse this** and turn off **Start open** under **Display**.

## The post shows an older disclosure

Open **Disclosure library** and choose **Update this copy** for that entry. If you removed the library entry, [remove the saved copy from the post](../disclosure-library/). Save the post and check the result.

## Ask for help

Use the [Trail Imprint support forum](https://wordpress.org/support/plugin/trail-imprint-post-colophon/) for help. Include your WordPress version, theme and the steps to reproduce the issue using sample text. Keep private drafts and account details out of public reports. Follow the [private reporting instructions](https://github.com/courtneyr-dev/post-colophon-block/blob/main/SECURITY.md) for security concerns.
