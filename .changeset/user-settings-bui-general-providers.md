---
'@backstage/plugin-user-settings': patch
---

The general settings and authentication providers now use Backstage UI for their controls, lists and avatars. The theme options are now radio buttons, the pin sidebar control is a switch, and the sign-in and sign-out buttons are named after their provider for assistive technologies. This can affect tests that look them up by role, name or title.
