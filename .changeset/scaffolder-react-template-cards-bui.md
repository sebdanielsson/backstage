---
'@backstage/plugin-scaffolder-react': patch
---

The template cards, the task outputs, and the error list and field descriptions in template forms now use Backstage UI components. In tests, look up the template details control and the output links by the `link` role instead of `button`, and the template details control by its accessible name instead of its `title`.
