# Security policy

## Reporting a vulnerability

If you discover a security issue in Trail Imprint – Post Colophon, please do not open a public GitHub issue. Contact the maintainer privately through the repository's GitHub Security Advisory tab or via [courtneyr.dev](https://courtneyr.dev).

Include:

- Affected WordPress, PHP, and plugin versions
- Clear reproduction steps or a minimal proof of concept
- Observed behavior versus expected behavior

## Security posture

- WordPress saves your entire disclosure library in your account preferences, including unchecked entries. Your browser may keep a recovery copy. Keep confidential information out of the library.
- Trail Imprint checks the save through the WordPress user API on your site. It adds no external service.
- The block copies selected disclosures into the post. Removing an entry from your library leaves existing post copies in place. Edit each affected post separately. Revisions and backups may retain earlier copies.
- Editor attributes validate against enum allowlists (AIL levels `0`–`6`, license keys, heading levels) before they reach saved markup.
- The block saves static HTML only: no PHP render callback and no custom REST endpoints. The only front-end script is the print-expansion helper (`build/view.js`), which reads no data and makes no requests.
