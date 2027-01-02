---
'@backstage/create-app': patch
---

New apps now use the ESLint flat config format. The `lint-staged` configuration moved to `lint-staged.config.js`, and lints the files of each package from its own directory. Existing apps don't need any changes. To switch to flat config, follow the [migration guide](https://backstage.io/docs/tooling/cli/build-system#migrate-to-flat-config).
