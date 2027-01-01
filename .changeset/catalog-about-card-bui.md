---
'@backstage/plugin-catalog': patch
---

The `EntityAboutCard`, `AboutContent` and `AboutField` components now use Backstage UI. The buttons in the card header show tooltips instead of a `title`, so tests that find them by title need to look them up by role and name.

The default entity page layout and the empty state of the related entities cards also use Backstage UI. The layout no longer follows custom spacing or breakpoints from the Material UI theme.
