---
'@backstage/cli-module-build': patch
---

Package builds now bundle type declarations with Rolldown instead of `rollup-plugin-dts`. The type declarations of packages with several entry points no longer export extra names, such as `a` and `b`. The types of private packages with `backstage.inline` are now read from the output of `tsc` instead of from their source.
