# Security policy

## Reporting a vulnerability

If you discover a security issue in Post Colophon Block, please do not open a public GitHub issue. Contact the maintainer privately through the repository's GitHub Security Advisory tab or via [courtneyr.dev](https://courtneyr.dev).

Include:

- Affected WordPress, PHP, and plugin versions
- Clear reproduction steps or a minimal proof of concept
- Observed behavior versus expected behavior

## Security posture

- Post Colophon Block stores no sensitive user data, sets no cookies or `localStorage` entries, and makes zero external network requests.
- Editor attributes validate against enum allowlists (AIL levels `0`–`6`, license keys, heading levels) before they reach saved markup.
- The block saves static HTML only: no PHP render callback, no REST endpoints, and no front-end JavaScript.
