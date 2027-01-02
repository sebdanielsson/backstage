/*
 * Copyright 2027 The Backstage Authors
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
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';
import { withLogCollector } from '@backstage/test-utils';
import flatLintConfigs from './flatLintConfigs';

const FACTORY = `require('@backstage/cli-module-eslint/config/factory')`;
const FLAT_FACTORY = `require('@backstage/cli-module-eslint/config/flat-factory')`;

// Returns an array and rejects unsupported options, like the real factory
const fakeFactory = `
  module.exports = (_dir, options) => {
    if (options?.overrides) {
      throw new Error("doesn't support these options: overrides\\nmore");
    }
    return [{ plugins: { '@backstage': {} }, rules: options?.rules }];
  };
  module.exports.createConfigForRole = (dir, _role, options) =>
    module.exports(dir, options);
`;

function pkg(name: string, files: Record<string, any>) {
  return { 'package.json': JSON.stringify({ name }), ...files };
}

describe('migrate flat-lint-configs', () => {
  const mockDir = createMockDirectory();

  beforeAll(() => overrideTargetPaths(mockDir.path));

  const run = () =>
    withLogCollector(['log'], () =>
      flatLintConfigs({ args: [], info: { usage: 'test', name: 'test' } }),
    );

  function setContent(rootFiles: object, packages: Record<string, any>) {
    mockDir.setContent({
      'package.json': JSON.stringify({ workspaces: ['packages/*'] }),
      node_modules: {
        '@backstage/cli-module-eslint/config/flat-factory.js': fakeFactory,
      },
      ...rootFiles,
      packages: Object.fromEntries(
        Object.entries(packages).map(([name, files]) => [
          name,
          pkg(name, files),
        ]),
      ),
    });
  }

  it('migrates configs that use the factory and keeps their code', async () => {
    setContent(
      { '.eslintrc.js': 'module.exports = { root: true };' },
      {
        app: {
          '.eslintrc.js': `module.exports = ${FACTORY}(\n  __dirname,\n);\n`,
          '.eslintignore': '# comment\npublic\n\n!public/keep.js\n',
        },
        backend: {
          '.eslintrc.js': `module.exports = require('@backstage/cli/config/eslint-factory')(__dirname);\n`,
        },
        options: {
          '.eslintrc.js': `// Why\nmodule.exports = ${FACTORY}(__dirname, {\n  rules: { '@backstage/a': 'error', 'x/y': ['off'] }, // here\n});\n`,
          '.eslintignore': 'generated',
        },
        role: {
          '.eslintrc.js': `const { createConfigForRole } = ${FACTORY};\nmodule.exports = createConfigForRole(__dirname, 'web-library', {});\n`,
          // ESLint only reads this file from the directory that it runs in
          templates: {
            '.eslintignore': 'x',
            'package.json': '{ "name": ${{ values.name | dump }} }',
          },
        },
      },
    );

    const { log } = await run();

    expect(log).toEqual([
      'Migrated 4 package(s) to flat config',
      expect.stringContaining('If you run eslint from the project root'),
    ]);
    const content = mockDir.content({ path: 'packages' }) as any;
    expect(
      Object.values(content)
        .flatMap((files: any) => Object.keys(files))
        .filter(name => ['.eslintrc.js', '.eslintignore'].includes(name)),
    ).toEqual([]);
    expect(content.app['eslint.config.js']).toBe(
      `module.exports = ${FLAT_FACTORY}(\n  __dirname, { ignorePatterns: ["public","!public/keep.js"] });\n`,
    );
    expect(content.backend['eslint.config.js']).toBe(
      `module.exports = ${FLAT_FACTORY}(__dirname);\n`,
    );
    expect(content.options['eslint.config.js']).toBe(
      `// Why\nmodule.exports = ${FLAT_FACTORY}(__dirname, { ignorePatterns: ["generated"],\n  rules: { '@backstage/a': 'error', 'x/y': ['off'] }, // here\n});\n`,
    );
    expect(content.role['eslint.config.js']).toBe(
      `const { createConfigForRole } = ${FLAT_FACTORY};\nmodule.exports = createConfigForRole(__dirname, 'web-library', {});\n`,
    );
  });

  it('leaves packages that it cannot migrate as they are', async () => {
    const packages = {
      custom: { '.eslintrc.js': 'module.exports = { rules: {} };' },
      comment: {
        '.eslintrc.js': `// module.exports = ${FACTORY}(__dirname);\nmodule.exports = ${FACTORY}(__dirname);`,
        '.eslintignore': 'b',
      },
      flat: {
        '.eslintrc.js': `module.exports = ${FACTORY}(__dirname);`,
        'eslint.config.mjs': 'export default [];',
      },
      ignores: {
        '.eslintrc.js': `module.exports = ${FACTORY}(__dirname, { ignorePatterns: ['a'] });`,
        '.eslintignore': 'b',
      },
      ignoreField: {
        'package.json': JSON.stringify({
          name: 'ignoreField',
          eslintIgnore: ['b'],
        }),
        '.eslintrc.js': `module.exports = ${FACTORY}(__dirname);`,
      },
      ignoreSpread: {
        '.eslintrc.js': `module.exports = ${FACTORY}(__dirname, { ...{ ignorePatterns: ['a'] } });`,
        '.eslintignore': 'b',
      },
      missing: {},
      nested: {
        '.eslintrc.js': `module.exports = ${FACTORY}(__dirname);`,
        cypress: { '.eslintrc.json': '{}' },
      },
      nestedField: {
        '.eslintrc.js': `module.exports = ${FACTORY}(__dirname);`,
        sub: { 'package.json': JSON.stringify({ eslintConfig: {} }) },
      },
      overrides: {
        '.eslintrc.js': `module.exports = ${FACTORY}(__dirname, { overrides: [] });`,
      },
      plugins: {
        '.eslintrc.js': `module.exports = ${FACTORY}(__dirname, { rules: { '@a/b/c': 1, 'x/y': ['error'] } });`,
      },
      spread: {
        '.eslintrc.js': `module.exports = { ...${FACTORY}(__dirname), rules: {} };`,
      },
    };
    setContent({}, packages);
    const before = mockDir.content();

    const { log } = await run();

    expect(log.sort()).toEqual([
      'Skipping comment, the patterns in .eslintignore have to be moved to the ignorePatterns option by hand',
      'Skipping custom, .eslintrc.js does not use the config factory',
      'Skipping flat, it already has a flat config',
      'Skipping ignoreField, eslintIgnore in package.json has to be moved to the ignorePatterns option by hand',
      'Skipping ignoreSpread, the patterns in .eslintignore have to be moved to the ignorePatterns option by hand',
      'Skipping ignores, the patterns in .eslintignore have to be moved to the ignorePatterns option by hand',
      'Skipping missing, missing .eslintrc.js',
      "Skipping nested, flat config doesn't read cypress/.eslintrc.json",
      "Skipping nestedField, flat config doesn't read sub/package.json",
      "Skipping overrides, .eslintrc.js doesn't work with the flat config factory: doesn't support these options: overrides",
      'Skipping plugins, it has rules from plugins that have to be added to the flat config: @a/b, x',
      'Skipping spread, .eslintrc.js changes the config from the factory',
    ]);
    expect(mockDir.content()).toEqual(before);
  });

  it('warns about settings from parent directories that no longer apply', async () => {
    const message = (file: string) =>
      `The migrated packages no longer use the settings in ${file}, move them to the config of each package`;
    const packages = {
      a: { '.eslintrc.js': `module.exports = ${FACTORY}(__dirname);` },
    };

    setContent(
      { '.eslintrc.json': JSON.stringify({ root: true, rules: {} }) },
      packages,
    );
    expect((await run()).log).toContain(message('.eslintrc.json'));

    setContent(
      {
        'package.json': JSON.stringify({
          workspaces: ['packages/*'],
          eslintConfig: { rules: {} },
        }),
      },
      packages,
    );
    expect((await run()).log).toContain(message('package.json'));
  });
});
