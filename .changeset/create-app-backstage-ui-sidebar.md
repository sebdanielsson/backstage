---
'@backstage/create-app': patch
---

The sidebar of new apps no longer uses Material UI, and the app package no longer depends on `@material-ui/core` and `@material-ui/icons`. Existing apps are unaffected. To do the same in an existing app, replace the Material UI icons in `packages/app/src/modules/nav/Sidebar.tsx` with `RiSearchLine` and `RiMenuLine` from `@remixicon/react`, and the `makeStyles` styles in `LogoFull.tsx`, `LogoIcon.tsx` and `SidebarLogo.tsx` with inline styles. If nothing else in the app package imports Material UI, then update the dependencies:

```bash
yarn workspace app add '@remixicon/react@>=4.6.0 <4.9.0'
yarn workspace app remove @material-ui/core @material-ui/icons
```
