---
'@backstage/cli-module-build': minor
---

**BREAKING**: The frontend bundler now uses the built-in CSS support of Rspack instead of `css-loader`, `style-loader` and `mini-css-extract-plugin`, which are no longer maintained. Builds with `LEGACY_WEBPACK_BUILD` still use those loaders. Imports of CSS files and CSS modules work as before, including default imports such as `import styles from './styles.module.css'`, which still give a plain object with the class names as written, with these exceptions:

- The generated class names of CSS modules are different, and in development builds they now include the original class name. Don't rely on the generated names, for example in end-to-end tests or in other stylesheets.
- Loading a CSS module with `require()` now gives the class names directly, instead of in a `default` property.
- Stylesheets of lazy-loaded parts of the app are now added at the end of the document head, after Material UI v4 styles, so they take precedence over them when selectors have the same specificity. Before, they were added in front of Material UI v4 styles. To give Material UI v4 styles precedence again, put your CSS in a cascade layer with `@layer`.
- An `@import` rule after other rules in a CSS file now fails the build. CSS only allows `@import` at the top of a file, so move it there.
- Paths that start with `~`, such as `@import '~some-package/styles.css'`, are deprecated. In `@import` and `url()` they log a warning, which fails builds when the `CI` environment variable is set, and in `composes` they fail the build. Remove the `~`.
