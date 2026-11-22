---
id: module-lint
title: Lint Module
description: CLI commands for linting Backstage packages.
---

The lint module (`@backstage/cli-module-lint`) runs linting on individual
packages or across the entire repository. For more on the linting setup, see
the build system [linting](./02-build-system.md#linting) section.

## package lint

Lint a package. In addition to the default `eslint` behavior, this command will
include TypeScript files, treat warnings as errors, and default to linting the
entire directory if no specific files are listed.

Both the `.eslintrc` and the flat config formats are supported. Like the
`eslint` command, `package lint` uses flat config if it finds an
`eslint.config.js`, `eslint.config.mjs`, or `eslint.config.cjs` file in the
package directory or one of its parent directories, or if the
`ESLINT_USE_FLAT_CONFIG` environment variable is set to `true`. With flat
config, the `files` patterns in your config decide which files are linted. The
`repo lint` and `repo list-deprecations` commands and the linting in
`package start --check` pick the config format for each package in the same way.

```text
Usage: backstage-cli package lint [options]

Lint a package

Options:
  --format <format>        Lint report output format (default: "eslint-formatter-friendly")
  --fix                    Attempt to automatically fix violations
  --max-warnings <number>  Fail if more than this number of warnings. -1 allows warnings. (default: -1)
```

## repo lint

Lint all packages in the project.

```text
Usage: backstage-cli repo lint [options]

Lint all packages in the project

Options:
  --format <format>           Lint report output format (default: "eslint-formatter-friendly")
  --since <ref>               Only lint packages that changed since the specified ref
  --success-cache             Enable success caching, which skips running lint for unchanged packages that were successful in the previous run
  --success-cache-dir <path>  Set the success cache location, (default: node_modules/.cache/backstage-cli)
  --fix                       Attempt to automatically fix violations
```
