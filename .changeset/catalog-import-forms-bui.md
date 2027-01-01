---
'@backstage/plugin-catalog-import': patch
---

Most of the catalog import page now uses Backstage UI components. The stepper and the pull request form still use Material UI. When selecting locations, "Select All" and each location are now checkboxes instead of buttons, which can affect tests that look them up by role.
