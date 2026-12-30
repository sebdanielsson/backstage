/*
 * Copyright 2021 The Backstage Authors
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

import { rm } from 'node:fs/promises';
import { posix } from 'node:path';
import { runInNewContext } from 'node:vm';
import { createMockDirectory } from '@backstage/backend-test-utils';
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';
import { buildPackage, formatErrorMessage } from './packager';
import { Output } from './types';

describe('formatErrorMessage with esbuild plugin error', () => {
  it('given error with missing errors array then error message should be shown', () => {
    const msg = formatErrorMessage({
      code: 'PLUGIN_ERROR',
      plugin: 'esbuild',
      message: 'test',
    });
    expect(msg).toBe('test');
  });
  it('given error with errors array then error message should have new lines', () => {
    const msg = formatErrorMessage({
      code: 'PLUGIN_ERROR',
      plugin: 'esbuild',
      message: 'test',
      id: 'index.js',
      errors: [{ text: 'Sample', location: { line: 1, column: 1 } }],
    });
    expect(msg).toContain('test\n\n');
  });
});

describe('package entry points', () => {
  const mockDir = createMockDirectory();

  it('reports an extensionless input before passing it to Rollup', async () => {
    await expect(
      buildPackage({
        targetDir: mockDir.path,
        outputs: new Set([Output.cjs]),
        packageJson: {
          name: 'test-package',
          version: '1.0.0',
          main: 'src/index',
        },
        workspacePackages: [],
      }),
    ).rejects.toThrow(
      "Invalid main entry 'src/index' in test-package. Specify a source file with an explicit extension",
    );
  });
});

describe('package output', () => {
  const mockDir = createMockDirectory();

  async function build(
    files: Record<string, string>,
    outputs: Output[],
    exports: Record<string, string> = { '.': 'src/index.ts' },
  ) {
    mockDir.setContent(files);
    await buildPackage({
      targetDir: mockDir.path,
      outputs: new Set(outputs),
      packageJson: { name: 'test-package', version: '1.0.0', exports },
      workspacePackages: [],
    });
    return mockDir.content({ path: 'dist' }) as Record<string, any>;
  }

  it('copies assets and imports them from the right place', async () => {
    const dist = await build(
      {
        // Outside of the source directory
        'shared.png': 'shared',
        'src/index.ts': `
          import logo from './assets/logo.png';
          import { icon } from './components';
          export { Card } from './components/Card';
          export { nested } from './components/nested';
          export const Logo = () => [logo, icon];
        `,
        'src/assets/logo.png': 'logo',
        // Files that only re-export can be left out of the output
        'src/components/index.ts': `export { default as icon } from './icon.png';`,
        'src/components/icon.png': 'icon',
        'src/components/nested/index.ts': `export { default as nested } from './icon.png';`,
        'src/components/nested/icon.png': 'nested',
        'src/components/Card.ts': `
          import icon from './icon.png';
          import logo from '../assets/logo.png';
          import shared from '../../shared.png';
          export const Card = () => [icon, logo, shared];
        `,
        // Entry points are placed at the root of the output
        'src/alpha/index.ts': `
          import icon from './icon.png';
          import logo from '../assets/logo.png';
          export const Alpha = () => [icon, logo];
        `,
        'src/alpha/icon.png': 'alpha',
      },
      [Output.esm],
      { './alpha': 'src/alpha/index.ts', '.': 'src/index.ts' },
    );

    const files: Record<string, string> = {};
    const collect = (dir: Record<string, any>, prefix: string) => {
      for (const [name, value] of Object.entries(dir)) {
        if (typeof value === 'string' || Buffer.isBuffer(value)) {
          files[prefix + name] = value.toString();
        } else {
          collect(value, `${prefix}${name}/`);
        }
      }
    };
    collect(dist, '');

    // The contents of the assets that each output file imports
    const importedAssets = (file: string) =>
      Array.from(
        files[file].matchAll(/['"](\.[^'"]*\.png)['"]/g),
        ([, path]) => {
          return files[posix.join(posix.dirname(file), path)];
        },
      ).sort();

    const {
      'alpha.esm.js': alpha,
      'components/Card.esm.js': card,
      ...others
    } = Object.fromEntries(
      Object.keys(files)
        .filter(file => file.endsWith('.js'))
        .map(file => [file, importedAssets(file)]),
    );
    expect(alpha).toEqual(['alpha', 'logo']);
    expect(card).toEqual(['icon', 'logo', 'shared']);
    expect(Object.values(others).flat().sort()).toEqual([
      'icon',
      'logo',
      'nested',
    ]);
    expect(Object.keys(files).filter(f => f.endsWith('.png'))).toHaveLength(5);

    // Nothing is written outside of dist
    expect(Object.keys(mockDir.content() as object).sort()).toEqual([
      'dist',
      'shared.png',
      'src',
    ]);
  });

  it('supports unusual asset paths in packages without a source directory', async () => {
    const dist = await build(
      {
        'index.ts': `
          import first from "./.assets/it's.png";
          import second from './node_modules/a/b.png';
          import third from ${JSON.stringify(mockDir.resolve('abs.png'))};
          export const First = () => [first, second, third];
        `,
        ".assets/it's.png": 'first',
        'node_modules/a/b.png': 'second',
        'abs.png': 'third',
      },
      [Output.cjs, Output.esm],
      { '.': 'index.ts' },
    );

    for (const code of [dist['index.esm.js'], dist['index.cjs.js']]) {
      const [, literal] = code.match(/(?:from |require\()(['"].*it.*['"])/);
      expect(runInNewContext(literal)).toBe("./_/.assets/it's.png");
      expect(code).toMatch(/['"]\.\/_\/node_modules_dist\/a\/b\.png['"]/);
      expect(code).toMatch(/['"]\.\/_\/abs\.png['"]/);
    }
    expect(dist._).toEqual({
      '.assets': { "it's.png": Buffer.from('first') },
      node_modules_dist: { a: { 'b.png': Buffer.from('second') } },
      'abs.png': Buffer.from('third'),
    });
  });

  it('rejects assets that would be written to the same path', async () => {
    await expect(
      build(
        {
          'shared.png': 'outside',
          'src/_/shared.png': 'inside',
          'src/index.ts': `
            import outside from '../shared.png';
            import inside from './_/shared.png';
            export const Shared = () => [outside, inside];
          `,
        },
        [Output.esm],
      ),
    ).rejects.toThrow(/would both be written to _\/shared\.png/);
  });

  it('includes source maps for both module formats', async () => {
    const dist = await build(
      {
        'src/index.ts': `export const load = () => import('./module.mts');`,
        'src/module.mts': `export const value = 1;`,
      },
      [Output.cjs],
    );

    expect(Object.keys(dist).sort()).toEqual([
      'index.cjs.js',
      'index.cjs.js.map',
      'module.mjs',
      'module.mjs.map',
    ]);
    expect(dist['index.cjs.js']).toMatch(/import\(['"]\.\/module\.mjs['"]\)/);
  });

  it('leaves decisions about the environment to the app', async () => {
    const dist = await build(
      {
        'src/index.ts': `
          export const isProduction = process.env.NODE_ENV === 'production';
          export const loadExternal = () => require('external');
        `,
      },
      [Output.esm],
    );

    expect(dist['index.esm.js']).toContain('process.env.NODE_ENV');
    expect(dist['index.esm.js']).toMatch(/=> require\(['"]external['"]\)/);
  });
});

describe('type declaration output', () => {
  const mockDir = createMockDirectory();

  // Packages are installed next to the source of the package that uses them
  function inlinedPackage(
    name: string,
    installedIn: string,
    main: string,
    files: Record<string, string>,
  ) {
    const packageJson = {
      name: `@internal/${name}`,
      version: '1.0.0',
      private: true,
      main,
      types: main,
      backstage: { inline: true },
    };
    return {
      files: {
        ...files,
        [`packages/${name}/package.json`]: JSON.stringify(packageJson),
        [`packages/${installedIn}/node_modules/@internal/${name}`]: (ctx: {
          symlink(target: string): void;
        }) => ctx.symlink(`../../../${name}`),
      },
      package: { dir: mockDir.resolve(`packages/${name}`), packageJson },
    };
  }

  // The names that a declaration file exports
  function exportedNames(code: string) {
    const names = Array.from(
      code.matchAll(/^export declare \w+ (\w+)/gm),
      ([, name]) => name,
    );
    for (const [, list] of code.matchAll(/^export (?:type )?\{(.*?)\}/gms)) {
      for (const item of list.split(',')) {
        const name = item.trim().split(/\s+/).pop();
        if (name) {
          names.push(name);
        }
      }
    }
    return names.sort();
  }

  it('bundles the declarations of each entry point', async () => {
    const first = inlinedPackage('first', 'svg-tools', 'src/index.ts', {
      'packages/first/src/index.ts': `
        import { createNested } from '@internal/second';
        export const createInlined = () => ({ nested: createNested() });
      `,
      'dist-types/packages/first/src/index.d.ts': `
        import { Nested } from '@internal/second';
        export declare const createInlined: () => { nested: Nested };
      `,
    });
    // Written by hand, so there is no other declaration of it
    const second = inlinedPackage('second', 'first', 'src/index.d.ts', {
      'packages/second/src/index.d.ts': `
        import { Value } from '@internal/third';
        export interface Nested { fromInlinedPackage: Value }
        export declare const createNested: () => Nested;
      `,
    });
    const third = inlinedPackage('third', 'second', 'src/index.mts', {
      'packages/third/src/index.mts': `
        export const values = () => ['value'];
        export type Value = { fromModule: string };
      `,
      'dist-types/packages/third/src/index.d.mts': `
        export declare const values: () => string[];
        export type Value = { fromModule: string };
      `,
    });
    // The name of the directory looks like a file that is ignored
    const targetDir = mockDir.resolve('packages/svg-tools');
    mockDir.setContent({
      ...first.files,
      ...second.files,
      ...third.files,
      'packages/svg-tools/tsconfig.json': JSON.stringify({
        compilerOptions: { declaration: true, declarationMap: true },
      }),
      'dist-types/packages/svg-tools/src': {
        'index.d.ts': `
          import './styles.css';
          export { createThing, type Thing } from './things';
        `,
        // All of the shared code is used by this entry point as well
        'alpha.d.ts': `export { createAlphaThing } from './things';`,
        'things.d.ts': `
          import { Config } from 'external';
          import { createInlined } from '@internal/first';
          /** A documented thing */
          export interface Thing {
            config: Config;
            inlined: ReturnType<typeof createInlined>;
          }
          export declare function createThing(): Thing;
          export declare function createAlphaThing(): import('external/sub').Sub;
        `,
      },
    });

    const override = overrideTargetPaths({
      dir: targetDir,
      workspaceRootDir: mockDir.path,
    });
    // The tsconfig.json is found from the working directory
    const cwd = jest.spyOn(process, 'cwd').mockReturnValue(targetDir);
    const options = {
      targetDir,
      outputs: new Set([Output.types]),
      packageJson: {
        name: 'test-package',
        version: '1.0.0',
        exports: { '.': 'src/index.ts', './alpha': 'src/alpha.ts' },
      },
      workspacePackages: [first.package, second.package, third.package],
    };
    let dist: Record<string, any>;
    try {
      await buildPackage(options);
      dist = mockDir.content({ path: 'packages/svg-tools/dist' }) as object;

      await rm(mockDir.resolve('dist-types/packages/third'), {
        recursive: true,
      });
      await expect(buildPackage(options)).rejects.toThrow(
        /No declaration files found at .*third.src.index\.d\.mts, be sure to run/,
      );

      await rm(mockDir.resolve('packages/second/node_modules/@internal/third'));
      await expect(buildPackage(options)).rejects.toThrow(
        'Failed to resolve inlined package import @internal/third',
      );
    } finally {
      override.restore();
      cwd.mockRestore();
    }

    const { types, ...entries } = dist;
    const files: Record<string, string> = { ...entries, ...types };
    expect(exportedNames(files['index.d.ts'])).toEqual([
      'Thing',
      'createThing',
    ]);
    expect(exportedNames(files['alpha.d.ts'])).toEqual(['createAlphaThing']);
    expect(Object.keys(files).filter(f => !f.endsWith('.d.ts'))).toEqual([]);

    const code = Object.values(files).join('\n');
    expect(code).toContain('/** A documented thing */');
    expect(code).toMatch(/from ['"]external['"]/);
    expect(code).toMatch(/['"]external\/sub['"]/);
    expect(code).toContain('fromInlinedPackage: Value');
    expect(code).toContain('fromModule: string');
    expect(code).not.toContain('@internal/');
  });

  it('only rejects missing declarations that are published', async () => {
    const buildTypes = async (index: string) => {
      mockDir.setContent({
        'package.json': '{}',
        'dist-types/src/index.d.ts': index,
        'dist-types/src/component/index.d.ts': `export { Internal, type Props } from './Component';`,
        'dist-types/src/component/Component.d.ts': `export interface Props { title: string }`,
      });
      const override = overrideTargetPaths(mockDir.path);
      try {
        await buildPackage({
          targetDir: mockDir.path,
          outputs: new Set([Output.types]),
          packageJson: {
            name: 'test-package',
            version: '1.0.0',
            exports: { '.': 'src/index.ts' },
          },
          workspacePackages: [],
        });
      } finally {
        override.restore();
      }
      return mockDir.content({ path: 'dist' }) as Record<string, string>;
    };

    const dist = await buildTypes(`export type { Props } from './component';`);
    expect(dist['index.d.ts']).toContain('title: string');
    expect(dist['index.d.ts']).not.toContain('Internal');

    await expect(buildTypes(`export * from './component';`)).rejects.toThrow(
      /"Internal" is not exported by .*Component\.d\.ts/,
    );
    await expect(
      buildTypes(`
        import { Internal } from './component';
        export interface Public { value: Internal }
      `),
    ).rejects.toThrow(/"Internal" is not exported by .*Component\.d\.ts/);
  });
});
