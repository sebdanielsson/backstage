---
'@backstage/plugin-techdocs-module-addons-contrib': patch
---

Migrated the `ExpandableNavigation`, `ReportIssue` and `TextSize` addons from Material UI to Backstage UI.

The `TextSize` slider now moves in steps of 5% and changes the text while it is dragged. The text size is based on the font size of the page's root element instead of `htmlFontSize` from the theme.

The analytics subject for clicks on the `ReportIssue` link no longer contains double spaces, for example `Open new Github issue`.
