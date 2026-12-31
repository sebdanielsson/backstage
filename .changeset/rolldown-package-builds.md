---
'@backstage/cli-module-build': minor
---

**BREAKING**: Packages are now built with [Rolldown](https://rolldown.rs) instead of Rollup, which is faster. The files in `dist` can look different, but keep the same exports.

The types of private packages with `backstage.inline` are now read from the output of `tsc` instead of from their source. `tsc` doesn't copy handwritten `.d.ts` files, so if such a package exports types from one, move them to a `.ts` file.
