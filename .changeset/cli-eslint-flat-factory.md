---
'@backstage/cli': patch
---

Added an ESLint configuration factory for the flat config format at `@backstage/cli/config/eslint-flat-factory`. It works with ESLint 8.57.1 and later, including ESLint 9 and 10, picks the configuration based on the package role, and accepts the same options as the existing `.eslintrc` factory. To use it, replace the `.eslintrc.js` file of a package with an `eslint.config.js` file:

```js
const createConfig = require('@backstage/cli/config/eslint-flat-factory');

module.exports = createConfig(__dirname);
```

Flat config doesn't read `.eslintignore` files, so move those patterns into the `ignorePatterns` option. Using flat config is optional, and the `.eslintrc` factory is unchanged.
