---
'@backstage/cli-module-migrate': patch
---

Added the `migrate flat-lint-configs` command, which migrates the `.eslintrc.js` files of all packages to the ESLint flat config format. Packages that need manual changes are left as they are. See the [migration guide](https://backstage.io/docs/tooling/cli/build-system#migrate-to-flat-config) for more information.
