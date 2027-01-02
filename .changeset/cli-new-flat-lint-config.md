---
'@backstage/cli-module-new': patch
---

The `new` command now creates packages with an `eslint.config.js` file if all existing packages in the project use the ESLint flat config format. Other projects still get an `.eslintrc.js` file.
