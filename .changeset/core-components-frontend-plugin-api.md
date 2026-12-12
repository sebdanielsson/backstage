---
'@backstage/core-components': patch
---

Added `@backstage/frontend-plugin-api` as a dependency, since the published type declarations import its `TranslationRef` type. Package managers that don't hoist dependencies, such as pnpm, couldn't resolve it before.
