# Third-party licenses

## Simple Icons

Technology brand icons used by this project are provided by Simple Icons.

- Package: `simple-icons` 16.24.0
- Project: https://simpleicons.org/
- Repository: https://github.com/simple-icons/simple-icons
- Package license: CC0 1.0 Universal
- License text: https://github.com/simple-icons/simple-icons/blob/16.24.0/LICENSE.md
- Disclaimer: https://github.com/simple-icons/simple-icons/blob/16.24.0/DISCLAIMER.md
- Usage: category and technology-tag icons rendered at build time

The installed package identifies separate licenses for these icons:

- Git: Git logo by Jason Long, licensed under CC BY 3.0. The logo source and
  attribution details are available at https://git-scm.com/downloads/logos.
- OpenJDK: BSD-3-Clause, as recorded in the Simple Icons 16.24.0 icon metadata.
  Source: https://hg.openjdk.java.net/duke/duke/file/ca00f100dafc/vector/Agent.svg
  and license reference: https://spdx.org/licenses/BSD-3-Clause.html.

An icon without separate license metadata is not assumed to be free of other
rights. Simple Icons' CC0 license covers the icon package; it does not grant
trademark rights in the represented brands.

## Brand and trademark use

Brand icons are used only to identify the related technology in blog category
navigation. Their use does not imply endorsement, certification, sponsorship,
or an official affiliation with any brand owner.

- Brand icons are not used as this blog's logo or favicon.
- SVG geometry and aspect ratios from Simple Icons are not altered. Icons
  inherit the surrounding text color so the navigation remains accessible in
  light, dark, hover, focus, and active states.
- No elements are removed from or added to a brand icon.
- Open-source icon licenses and trademark permissions are separate. Brand
  guidance should be checked again before an icon is added or its use changes.

Relevant official guidance for the icons registered in this project includes:

- Spring: https://spring.io/trademarks
- Git: https://git-scm.com/downloads/logos
- Docker: https://www.docker.com/company/newsroom/media-resources/
- PostgreSQL: https://www.postgresql.org/about/policies/trademarks/

The MySQL and GitHub brand icons are intentionally not registered. Their
official guidance does not clearly permit the blog's required `currentColor`
treatment across all light, dark, hover, focus, and active states:

- MySQL's third-party logo page grants no-permission use for its Conditional
  Use Logos under specified terms: https://www.mysql.com/about/legal/logos.html
- GitHub limits its logo palette to white, black, and limited grey or green
  cases: https://github.com/logos

MySQL therefore uses the project-authored Database icon, while GitHub and
GitHub Actions use the project-authored generic Repository icon. These are
conceptual substitutes and are not altered versions of either brand logo.

The general Database, Network, OS, Board, and Repository icons are simple SVG
line icons authored within this project. No general-purpose third-party icon
library is used for them.

## Fonts

Both fonts are self-hosted from npm packages and bundled at build time.

### Pretendard

- Package: `pretendard` 1.3.9 (variable dynamic subset)
- Repository: https://github.com/orioncactus/pretendard
- License: SIL Open Font License 1.1
- Copyright: Copyright (c) 2021 Kil Hyung-jin, with Reserved Font Name Pretendard.
- Usage: body, heading and UI text; also the Hangul fallback inside code blocks

### JetBrains Mono

- Package: `@fontsource-variable/jetbrains-mono` 5.3.0
- Repository: https://github.com/JetBrains/JetBrainsMono
- License: SIL Open Font License 1.1
- Copyright: Copyright 2020 The JetBrains Mono Project Authors
- Usage: code blocks and inline code
