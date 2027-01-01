---
'@backstage/plugin-scaffolder': patch
---

The toolbar, menus, file tree, start page and parts of the dry-run results in the template editor now use Backstage UI, while the side panels still use Material UI. The file tree is now a `treegrid` with `row` items, and the items in the templates menu have the `menuitemradio` role. Icon buttons are named with `aria-label` instead of `title`, and the start page cards are named by their heading only.
