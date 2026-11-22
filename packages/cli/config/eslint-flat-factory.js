/*
 * Copyright 2026 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

const { dirname, resolve: resolvePath } = require('node:path');
const { readFileSync } = require('node:fs');
const { FlatCompat, Legacy } = require('@eslint/eslintrc');
const { convertIgnorePatternToMinimatch } = require('@eslint/config-helpers');
const eslintrcFactory = require('./eslint-factory');

// The files that are linted, which are the same file extensions that
// `backstage-cli package lint` selects for the .eslintrc format
const SOURCE_FILES = '**/*.{js,jsx,ts,tsx,mjs,cjs}';

// Used if the React version can't be read from the package directory
const FALLBACK_REACT_VERSION = '18';

// The plugins, shareable configs and parser of the base configuration are
// resolved from this package, so that adopters don't depend on them being
// hoisted to the root of the repository.
const cliDir = resolvePath(__dirname, '..');

function resolveSharedConfig(name) {
  // Plugin configs are resolved along with their plugin, see FlatCompat below
  if (name.startsWith('plugin:')) {
    return name;
  }
  return require.resolve(
    Legacy.naming.normalizePackageName(name, 'eslint-config'),
  );
}

// Loads `@eslint/js` for the ESLint version that is installed for the package,
// so that `eslint:recommended` and `eslint:all` match the rules of that
// version. ESLint 9 and earlier depend on `@eslint/js`, while ESLint 10 and
// later expect it to be installed alongside. If it can't be found from the
// package directory, it's loaded for the ESLint version of this package.
function loadEslintJs(dir) {
  const loadFrom = from => {
    const eslintDir = dirname(
      require.resolve('eslint/package.json', { paths: [from] }),
    );
    return require(require.resolve('@eslint/js', { paths: [eslintDir, from] }));
  };
  try {
    return loadFrom(dir);
  } catch {
    return loadFrom(cliDir);
  }
}

// FlatCompat only reads these configs when `eslint:recommended` or
// `eslint:all` is used, so `@eslint/js` is only loaded then
function lazyEslintConfig(dir, name) {
  return {
    get rules() {
      return loadEslintJs(dir).configs[name].rules;
    },
  };
}

// eslint-plugin-react can't detect the React version in ESLint 10, so we
// read the version that is installed for the package instead.
function getReactVersion(dir) {
  try {
    const pkgPath = require.resolve('react/package.json', { paths: [dir] });
    return JSON.parse(readFileSync(pkgPath, 'utf8')).version;
  } catch {
    return FALLBACK_REACT_VERSION;
  }
}

// Limits a config object to source files, which also makes sure that override
// patterns such as '!src/**' don't select other files, for example images,
// for linting. Objects with only `ignores` are global ignores, for example from
// the `ignorePatterns` of a shareable config, and are kept as they are.
function forSourceFiles(config) {
  if (Object.keys(config).every(key => key === 'ignores' || key === 'name')) {
    return config;
  }
  return {
    ...config,
    files: config.files
      ? config.files.map(pattern => [
          SOURCE_FILES,
          ...(Array.isArray(pattern) ? pattern : [pattern]),
        ])
      : [SOURCE_FILES],
  };
}

// The `node` and `commonjs` environments turn on global return, which the
// .eslintrc format turns off again for modules once the config is merged.
// FlatCompat translates the environments of an override into config objects
// that come after the main config, so each override turns global return off
// again itself, unless it makes the files scripts, where it's allowed.
function withoutGlobalReturnInModules(overrides, sourceType) {
  return overrides.map(override => {
    const overrideSourceType = override.parserOptions?.sourceType ?? sourceType;
    return {
      ...override,
      ...(overrideSourceType === 'module' && {
        parserOptions: {
          ...override.parserOptions,
          ecmaFeatures: {
            ...override.parserOptions?.ecmaFeatures,
            globalReturn: false,
          },
        },
      }),
      ...(override.overrides && {
        overrides: withoutGlobalReturnInModules(
          override.overrides,
          overrideSourceType,
        ),
      }),
    };
  });
}

/**
 * Creates a configuration with the .eslintrc factory and translates it into a
 * flat config array.
 */
function createFlatConfig(dir, extraConfig, createEslintrcConfig) {
  const baseDir = dir ?? process.cwd();
  const {
    extends: extraExtends,
    plugins: extraPlugins,
    overrides: extraOverrides,
    ...otherExtraConfig
  } = extraConfig ?? {};

  const {
    extends: baseExtends,
    ignorePatterns,
    parser,
    parserOptions,
    settings,
    ...config
  } = createEslintrcConfig(otherExtraConfig);

  const eslintConfigs = {
    recommendedConfig: lazyEslintConfig(baseDir, 'recommended'),
    allConfig: lazyEslintConfig(baseDir, 'all'),
  };

  // The patterns in `overrides` are resolved relative to the package
  // directory, just like for the .eslintrc format
  const compat = new FlatCompat({
    ...eslintConfigs,
    baseDirectory: baseDir,
    resolvePluginsRelativeTo: cliDir,
  });

  // Plugins and shareable configs in the options belong to the package and
  // are resolved from there
  const packageCompat = new FlatCompat({
    ...eslintConfigs,
    baseDirectory: baseDir,
  });

  // The `node` environment enables global return, which the .eslintrc format
  // turns off again for modules, while flat config only does that for the
  // default parser. Global return changes the scope analysis, for example
  // redeclared variables are no longer reported.
  const flatParserOptions =
    parserOptions.sourceType === 'module'
      ? {
          ...parserOptions,
          ecmaFeatures: { ...parserOptions.ecmaFeatures, globalReturn: false },
        }
      : parserOptions;

  const reactSettings = settings?.react;
  const flatSettings =
    reactSettings?.version === 'detect'
      ? {
          ...settings,
          react: { ...reactSettings, version: getReactVersion(baseDir) },
        }
      : settings;

  const baseConfigs = compat.config({
    extends: baseExtends.map(resolveSharedConfig),
  });
  const mainConfigs = compat.config({
    ...config,
    parser: require.resolve(parser),
    parserOptions: flatParserOptions,
    settings: flatSettings,
  });

  // The package can resolve a different copy of a plugin that the base
  // configuration loads from this package, for example when an override in
  // the options extends 'plugin:jest/recommended'. Flat config doesn't allow
  // two different plugins with the same name, so the copy of the base
  // configuration is used for those.
  const basePlugins = Object.assign(
    {},
    ...[...baseConfigs, ...mainConfigs].map(c => c.plugins),
  );
  const withBasePlugins = configs =>
    configs.map(c =>
      c.plugins
        ? {
            ...c,
            plugins: Object.fromEntries(
              Object.entries(c.plugins).map(([name, plugin]) => [
                name,
                basePlugins[name] ?? plugin,
              ]),
            ),
          }
        : c,
    );

  return [
    {
      ignores: [
        // The .eslintrc format ignores dotfiles by default, while flat config
        // doesn't
        '**/.*',
        // Matches the '.eslintrc.*' pattern in the .eslintrc factory
        '**/eslint.config.*',
        ...ignorePatterns.map(convertIgnorePatternToMinimatch),
      ],
    },
    ...[
      {
        // Unused disable directives are not reported with the .eslintrc
        // format, while ESLint 9 and later reports them by default. This comes
        // first so that the `reportUnusedDisableDirectives` option can still
        // turn them on.
        linterOptions: { reportUnusedDisableDirectives: false },
      },
      ...baseConfigs,
      ...(extraExtends || extraPlugins
        ? withBasePlugins(
            packageCompat.config({
              extends: extraExtends,
              plugins: extraPlugins,
            }),
          )
        : []),
      ...mainConfigs,
      // Overrides in the options come last, which gives them precedence
      // just like in the .eslintrc format
      ...(extraOverrides
        ? withBasePlugins(
            packageCompat.config({
              overrides: withoutGlobalReturnInModules(
                extraOverrides,
                parserOptions.sourceType,
              ),
            }),
          )
        : []),
    ].map(forSourceFiles),
  ];
}

/**
 * Creates an ESLint flat config that extends the base Backstage configuration.
 * The `extraConfig` parameter accepts the same keys as the `createConfig`
 * function of the .eslintrc factory in `@backstage/cli/config/eslint-factory`,
 * in the .eslintrc format. Plugins and shareable configs in the `plugins`,
 * `extends` and `overrides` keys are resolved from the package directory.
 *
 * The returned array can be exported directly from `eslint.config.js`, or
 * extended with additional flat config objects.
 */
function createConfig(dir, extraConfig) {
  return createFlatConfig(dir, extraConfig, options =>
    eslintrcFactory.createConfig(dir, options),
  );
}

/**
 * Creates an ESLint flat config for the given package role.
 * The `extraConfig` parameter accepts the same keys as for the `createConfig` function.
 */
function createConfigForRole(dir, role, extraConfig) {
  return createFlatConfig(dir, extraConfig, options =>
    eslintrcFactory.createConfigForRole(dir, role, options),
  );
}

/**
 * Creates an ESLint flat config for the package in the given directory.
 * The `extraConfig` parameter accepts the same keys as for the `createConfig` function.
 */
function createPackageConfig(dir, extraConfig) {
  return createFlatConfig(dir, extraConfig, options =>
    eslintrcFactory.createPackageConfig(dir, options),
  );
}

module.exports = createPackageConfig; // Alias
module.exports.createConfig = createConfig;
module.exports.createConfigForRole = createConfigForRole;
module.exports.createPackageConfig = createPackageConfig;
