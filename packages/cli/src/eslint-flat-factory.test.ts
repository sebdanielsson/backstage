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

import { createMockDirectory } from '@backstage/backend-test-utils';
import { execFileSync } from 'node:child_process';

type RuleEntry = [number, ...any[]];

type FileConfig = {
  settings: Record<string, any>;
  parserOptions: Record<string, any>;
  rules: Record<string, RuleEntry>;
};

// Some of the ESLint plugins in the config can't be loaded through the Jest
// module transforms, so the config is created and used in a separate process.
const inspectScript = `
const { relative, resolve } = require('node:path');
const input = JSON.parse(process.argv[1]);
(async () => {
  const factory = require(input.factoryPath);
  const config = input.role
    ? factory.createConfigForRole(input.dir, input.role, input.options)
    : factory(input.dir, input.options);
  const { loadESLint } = require(input.eslintPath);
  const ESLint = await loadESLint({ useFlatConfig: true });
  const eslint = new ESLint({
    cwd: input.dir,
    overrideConfigFile: true,
    overrideConfig: config,
    errorOnUnmatchedPattern: false,
  });
  const output = { configs: {} };
  for (const file of input.files) {
    const c = await eslint.calculateConfigForFile(resolve(input.dir, file));
    output.configs[file] = c && {
      settings: c.settings,
      parserOptions: c.languageOptions.parserOptions,
      rules: c.rules,
    };
  }
  const results = await eslint.lintFiles(['.']);
  output.lintedFiles = results.map(r => relative(input.dir, r.filePath)).sort();
  if (input.text) {
    const [result] = await eslint.lintText(input.text.code, {
      filePath: resolve(input.dir, input.text.filePath),
    });
    output.textMessages = result.messages.map(m => m.ruleId ?? m.message);
  }
  process.stdout.write(JSON.stringify(output));
})().catch(error => {
  console.error(error);
  process.exit(1);
});
`;

describe('eslint-flat-factory', () => {
  const mockDir = createMockDirectory();

  function inspect(input: {
    role?: string;
    options?: object;
    files: string[];
    text?: { code: string; filePath: string };
  }) {
    const output = execFileSync(
      process.execPath,
      [
        '-e',
        inspectScript,
        JSON.stringify({
          ...input,
          dir: mockDir.path,
          factoryPath: require.resolve('../config/eslint-flat-factory'),
          eslintPath: require.resolve('eslint'),
        }),
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
    return JSON.parse(output) as {
      configs: Record<string, FileConfig>;
      lintedFiles: string[];
      textMessages?: string[];
    };
  }

  function restrictedImportNames(rule: RuleEntry) {
    return rule[1].paths.map((p: string | { name: string }) =>
      typeof p === 'string' ? p : p.name,
    );
  }

  function restrictedSyntaxMessages(rule: RuleEntry) {
    return rule.slice(1).map((s: { message: string }) => s.message);
  }

  it('creates a config based on the package role', () => {
    mockDir.setContent({
      'package.json': JSON.stringify({
        name: 'test-plugin',
        backstage: { role: 'frontend-plugin' },
      }),
      'node_modules/react/package.json': JSON.stringify({
        name: 'react',
        version: '17.0.2',
      }),
    });

    const frontend = inspect({
      files: ['src/Component.tsx'],
      text: {
        code: '// eslint-disable-next-line no-alert\nexport {};\n',
        filePath: 'src/index.ts',
      },
    });
    const tsxConfig = frontend.configs['src/Component.tsx'];
    // The installed React version is used instead of 'detect'
    expect(tsxConfig.settings.react).toEqual({ version: '17.0.2' });
    expect(tsxConfig.parserOptions.ecmaFeatures).toEqual({
      jsx: true,
      globalReturn: false,
    });
    expect(tsxConfig.rules).toMatchObject({
      'react/react-in-jsx-scope': [0],
      'react/prop-types': [0],
      'react-hooks/rules-of-hooks': [2],
      '@backstage/no-undeclared-imports': [2],
    });
    expect(
      restrictedImportNames(tsxConfig.rules['no-restricted-imports']),
    ).toEqual(expect.arrayContaining(['@mui/material', 'fs']));
    // Unused disable directives are not reported by default
    expect(frontend.textMessages).toEqual([]);

    // React falls back to version 18 if it isn't installed
    mockDir.clear();
    const webLibrary = inspect({
      role: 'web-library',
      files: ['src/index.ts'],
    });
    expect(webLibrary.configs['src/index.ts'].settings.react).toEqual({
      version: '18',
    });

    const commonLibrary = inspect({
      role: 'common-library',
      files: ['src/index.ts'],
    });
    const commonConfig = commonLibrary.configs['src/index.ts'];
    expect(commonConfig.settings?.react).toBeUndefined();
    expect(
      restrictedSyntaxMessages(commonConfig.rules['no-restricted-syntax']),
    ).toEqual([
      expect.stringContaining("Named imports from 'lodash'"),
      expect.stringContaining("Named re-exports from 'lodash'"),
    ]);
  }, 60_000);

  it('applies options and only lints source files', () => {
    mockDir.setContent({
      'package.json': JSON.stringify({
        name: 'test-backend',
        backstage: { role: 'backend-plugin' },
      }),
      'node_modules/eslint-plugin-local/index.js': `module.exports = {
        rules: {
          'no-program': {
            create: context => ({
              Program: node => context.report({ node, message: 'Program' }),
            }),
          },
        },
      };`,
      'node_modules/eslint-config-local/index.js': `module.exports = {
        rules: { 'local/no-program': 'warn' },
      };`,
      'src/index.ts': 'export {};\n',
      'src/index.test.ts': 'export {};\n',
      'src/static/data.ts': 'export {};\n',
      'src/templates/template.ts': 'export {};\n',
      'src/__mocks__/data.json': '{}\n',
      'src/logo.png': 'not a script\n',
      'src/types.d.mts': 'export {};\n',
      'dev/index.js': 'export {};\n',
      'templates/template.ts': 'export {};\n',
      'dist/index.cjs': 'export {};\n',
      'dist-types/index.d.ts': 'export {};\n',
      '.storybook/main.js': 'export {};\n',
      'eslint.config.js': 'module.exports = [];\n',
      'README.md': '# test\n',
      bin: '#!/usr/bin/env node\n',
    });

    const result = inspect({
      options: {
        extends: ['local'],
        plugins: ['local'],
        ignorePatterns: ['templates/**', 'static/'],
        rules: { 'no-empty': 'off' },
        tsRules: { 'no-debugger': 'warn' },
        testRules: { 'no-alert': 'off' },
        restrictedImports: [{ name: 'lodash', message: 'all' }],
        restrictedSrcImports: [{ name: 'chalk', message: 'src' }],
        restrictedTestImports: [{ name: 'supertest', message: 'tests' }],
        restrictedSyntax: [{ selector: 'WithStatement', message: 'all' }],
        restrictedSrcSyntax: [{ selector: 'ThisExpression', message: 'src' }],
        restrictedTestSyntax: [{ selector: 'Super', message: 'tests' }],
      },
      files: ['src/index.ts', 'src/index.test.ts', 'dev/index.js'],
      text: { code: 'export {};\n', filePath: 'src/other.ts' },
    });

    // Only script files are linted, and dotfiles, the config file, build
    // output and the ignore patterns from the options are ignored
    expect(result.lintedFiles).toEqual([
      'dev/index.js',
      'src/index.test.ts',
      'src/index.ts',
      'src/templates/template.ts',
    ]);

    // Plugins and shareable configs in the options are loaded from the package
    expect(result.textMessages).toEqual(['local/no-program']);

    const srcConfig = result.configs['src/index.ts'];
    expect(srcConfig.rules).toMatchObject({
      'no-console': [0],
      'no-empty': [0],
      'no-debugger': [1],
      'no-alert': [2],
    });
    expect(
      restrictedImportNames(srcConfig.rules['no-restricted-imports']),
    ).toEqual(['lodash', 'chalk']);
    expect(
      restrictedSyntaxMessages(srcConfig.rules['no-restricted-syntax']),
    ).toEqual([
      expect.stringContaining('winston'),
      'all',
      expect.stringContaining('__dirname'),
      'src',
    ]);

    // Tests and files outside of src get the test rules
    for (const file of ['src/index.test.ts', 'dev/index.js']) {
      const testConfig = result.configs[file];
      expect(testConfig.rules['no-alert']).toEqual([0]);
      expect(
        restrictedImportNames(testConfig.rules['no-restricted-imports']),
      ).toEqual(['lodash', 'supertest']);
      expect(
        restrictedSyntaxMessages(testConfig.rules['no-restricted-syntax']),
      ).toEqual([expect.stringContaining('winston'), 'all', 'tests']);
    }
    expect(result.configs['dev/index.js'].rules['no-debugger']).toEqual([2]);
  }, 60_000);

  it('supports eslint configs and package overrides and shareable configs', () => {
    const packageContent = {
      'package.json': JSON.stringify({
        name: 'test-backend',
        backstage: { role: 'backend-plugin' },
      }),
      'src/index.ts': 'export {};\n',
      'src/index.test.ts': 'export {};\n',
      'src/generated/index.ts': 'export {};\n',
    };

    // Without ESLint in the package, the rules of eslint:recommended come
    // from the ESLint version of the CLI
    mockDir.setContent(packageContent);
    const cliEslint = inspect({
      options: {
        overrides: [
          { files: ['**/*.test.ts'], extends: ['eslint:recommended'] },
        ],
      },
      files: ['src/index.ts', 'src/index.test.ts'],
    });
    expect(
      cliEslint.configs['src/index.ts'].rules['getter-return'],
    ).toBeUndefined();
    expect(
      cliEslint.configs['src/index.test.ts'].rules['getter-return'],
    ).toEqual([2]);

    mockDir.setContent({
      ...packageContent,
      // ESLint 10 doesn't depend on @eslint/js, it's installed alongside
      'node_modules/eslint/package.json': JSON.stringify({
        name: 'eslint',
        version: '10.0.0',
      }),
      'node_modules/@eslint/js/index.js': `module.exports = {
        configs: {
          recommended: { rules: { 'no-bitwise': 'error' } },
          all: { rules: {} },
        },
      };`,
      'node_modules/eslint-plugin-local/index.js': `module.exports = {
        rules: {
          'no-program': {
            create: context => ({
              Program: node => context.report({ node, message: 'Program' }),
            }),
          },
        },
      };`,
      // A different copy of a plugin that the base configuration uses
      'node_modules/eslint-plugin-jest/index.js': `module.exports = {
        configs: {
          recommended: {
            plugins: ['jest'],
            rules: { 'jest/no-disabled-tests': 'off' },
          },
        },
      };`,
      'node_modules/eslint-config-local/index.js': `module.exports = {
        ignorePatterns: ['src/generated/'],
      };`,
    });
    const result = inspect({
      options: {
        extends: ['eslint:recommended', 'local'],
        overrides: [
          {
            files: ['**/*.test.ts'],
            extends: ['plugin:jest/recommended'],
            plugins: ['local'],
            rules: { 'local/no-program': 'warn' },
          },
        ],
        reportUnusedDisableDirectives: true,
      },
      files: ['src/index.ts', 'src/index.test.ts'],
      text: {
        code: '// eslint-disable-next-line no-alert\nexport {};\n',
        filePath: 'src/other.ts',
      },
    });

    // The ignore patterns of shareable configs apply to all files
    expect(result.lintedFiles).toEqual(['src/index.test.ts', 'src/index.ts']);

    // The rules of eslint:recommended come from the ESLint of the package
    const srcConfig = result.configs['src/index.ts'];
    expect(srcConfig.rules['no-bitwise']).toEqual([2]);
    expect(srcConfig.rules['getter-return']).toBeUndefined();

    // Overrides load plugins and configs from the package, and use the base
    // copy of plugins that the base configuration also uses
    const testConfig = result.configs['src/index.test.ts'];
    expect(srcConfig.rules['jest/no-disabled-tests']).toEqual([1]);
    expect(testConfig.rules['jest/no-disabled-tests']).toEqual([0]);
    expect(srcConfig.rules['local/no-program']).toBeUndefined();
    expect(testConfig.rules['local/no-program']).toEqual([1]);

    // The options can turn on reports of unused disable directives
    expect(result.textMessages).toEqual([
      expect.stringContaining('Unused eslint-disable directive'),
    ]);
  }, 60_000);

  it('keeps global return off for modules in overrides', () => {
    mockDir.setContent({
      'package.json': JSON.stringify({
        name: 'test-backend',
        backstage: { role: 'backend-plugin' },
      }),
    });
    const result = inspect({
      options: {
        overrides: [
          { files: ['scripts/**'], env: { node: true } },
          {
            files: ['bin/**'],
            env: { node: true },
            parserOptions: { sourceType: 'script' },
          },
        ],
      },
      files: ['scripts/run.ts', 'bin/run.js'],
      text: {
        code: 'var value = 1;\nvar value = 2;\nexport { value };\n',
        filePath: 'scripts/run.ts',
      },
    });

    // The node environment of an override doesn't turn global return back on
    // for modules, which would hide the redeclared variable
    expect(
      result.configs['scripts/run.ts'].parserOptions.ecmaFeatures.globalReturn,
    ).toBe(false);
    expect(result.textMessages).toContain('@typescript-eslint/no-redeclare');

    // Scripts can still use global return, like with .eslintrc
    expect(
      result.configs['bin/run.js'].parserOptions.ecmaFeatures.globalReturn,
    ).toBe(true);
  }, 60_000);
});
