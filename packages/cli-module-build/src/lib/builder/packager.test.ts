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

import { execFileSync } from 'node:child_process';
import { posix } from 'node:path';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import { createMockDirectory } from '@backstage/backend-test-utils';
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';
import { buildPackage } from './packager';
import { Output } from './types';

describe('package entry points', () => {
  const mockDir = createMockDirectory();

  it('reports an extensionless input before passing it to Rolldown', async () => {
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
    minify = false,
  ) {
    mockDir.setContent(files);
    await buildPackage({
      targetDir: mockDir.path,
      outputs: new Set(outputs),
      minify,
      packageJson: { name: 'test-package', version: '1.0.0', exports },
      workspacePackages: [],
    });
    return mockDir.content({ path: 'dist' }) as Record<string, any>;
  }

  // Jest has its own module system, so this uses a separate Node.js process
  function evaluateInNode(expression: string) {
    const url = pathToFileURL(mockDir.resolve('dist/index.cjs.js'));
    const script = `
      const pkg = await import(${JSON.stringify(url)});
      console.log(JSON.stringify(${expression}));
    `;
    return JSON.parse(
      execFileSync(
        process.execPath,
        ['--input-type=module', '--eval', script],
        { encoding: 'utf8' },
      ),
    );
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
          export const First = () => [first, second];
        `,
        ".assets/it's.png": 'first',
        'node_modules/a/b.png': 'second',
      },
      [Output.cjs, Output.esm],
      { '.': 'index.ts' },
    );

    for (const code of [dist['index.esm.js'], dist['index.cjs.js']]) {
      const [, literal] = code.match(/(?:from |require\()(['"].*it.*['"])/);
      expect(runInNewContext(literal)).toBe("./_/.assets/it's.png");
      expect(code).toMatch(/['"]\.\/_\/node_modules_dist\/a\/b\.png['"]/);
    }
    expect(dist._).toEqual({
      '.assets': { "it's.png": Buffer.from('first') },
      node_modules_dist: { a: { 'b.png': Buffer.from('second') } },
    });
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
          export const paths = () => require.resolve('external');
          export const hasRequire = typeof require === 'function';
        `,
      },
      [Output.esm],
    );

    expect(dist['index.esm.js']).toContain('process.env.NODE_ENV');
    expect(dist['index.esm.js']).toMatch(/=> require\(['"]external['"]\)/);
    expect(dist['index.esm.js']).toMatch(
      /=> require\.resolve\(['"]external['"]\)/,
    );
    expect(dist['index.esm.js']).toContain('typeof require ===');
    expect(Object.keys(dist)).toEqual(['index.esm.js', 'index.esm.js.map']);
  });

  it('keeps the shape of lazy modules in CommonJS output', async () => {
    const dist = await build(
      {
        'src/index.ts': `
          export const loadLazy = () => import('./lazy');
          export const loadPackage = () =>
            Promise.resolve().then(() => require("external"));
          export const loadFile = () =>
            Promise.resolve().then(() => require("./file"));
          export const loadSelf = () => import('./index');
        `,
        'src/lazy.ts': `
          const other: any = {};
          export default other.__esModule ? 0 : 1;
        `,
      },
      [Output.cjs],
    );

    expect(dist['index.cjs.js']).toContain('import("./lazy.cjs.js")');
    expect(dist['index.cjs.js']).toContain('require("external")');
    expect(dist['index.cjs.js']).toContain('require("./file")');
    expect(dist['index.cjs.js']).toContain('import("./index.cjs.js")');

    const exports = {};
    runInNewContext(dist['lazy.cjs.js'], { exports });
    expect(exports).toMatchObject({ default: 1 });
    expect(Object.getOwnPropertyDescriptor(exports, '__esModule')?.value).toBe(
      true,
    );
  });

  it('only includes the syntax helpers that are used', async () => {
    const dist = await build(
      {
        'src/index.ts': `
          function decorate(value: any, _context: unknown) {
            return value;
          }
          @decorate
          export class Decorated {
            @decorate method() { return 'called'; }
          }
        `,
      },
      [Output.cjs],
    );

    expect(JSON.stringify(Object.keys(dist._virtual ?? {}))).not.toBe('[]');
    expect(JSON.stringify(dist)).not.toContain('.mjs"');
    expect(evaluateInNode('new pkg.Decorated().method()')).toBe('called');
  });

  it('keeps named exports of minified CommonJS visible to ES modules', async () => {
    await build(
      {
        'src/index.ts': `
          export let counter = 1;
          export const increment = () => { counter += 1; };
          export const load = () => import('./lazy');
        `,
        'src/lazy.ts': `
          export let lazy = 1;
          export const change = () => { lazy = 2; };
        `,
      },
      [Output.cjs],
      undefined,
      true,
    );

    expect(evaluateInNode('[pkg.counter, (await pkg.load()).lazy]')).toEqual([
      1, 1,
    ]);
  });

  it('gives each module format its own syntax helpers', async () => {
    const dist = await build(
      {
        'src/index.ts': `export const load = () => import('./module.mts');`,
        'src/module.mts': `
          export function run(resource) {
            using _ = resource;
            return 'ran';
          }
        `,
      },
      [Output.cjs],
    );

    const [, helper] = dist['module.mjs'].match(/from "(.*usingCtx.*)"/);
    expect(helper).toMatch(/\.mjs$/);
    expect(evaluateInNode('(await pkg.load()).run(null)')).toBe('ran');
  });

  it('drops unused modules of packages without side effects', async () => {
    const dist = await build(
      {
        'package.json': JSON.stringify({ sideEffects: false }),
        'src/index.ts': `import './unused'; export const value = 1;`,
        'src/unused.ts': `console.log('unused');`,
      },
      [Output.esm],
    );

    expect(Object.keys(dist)).toEqual(['index.esm.js', 'index.esm.js.map']);
  });

  it('explains how to use JSX in JavaScript files', async () => {
    await expect(
      build(
        {
          'src/index.ts': `import './a.js';`,
          'src/a.js': `export default <a />`,
        },
        [Output.esm],
      ),
    ).rejects.toThrow('JavaScript files with JSX should use a .jsx extension');
  });

  it('names the plugin and file that caused an error', async () => {
    await expect(
      build(
        { 'src/index.ts': `import './a.css';`, 'src/a.css': '.a { color: red' },
        [Output.esm],
      ),
    ).rejects.toThrow(/\(plugin backstage-css-imports\) .*a\.css: /);
  });

  it('bundles types and keeps what entry points share or augment', async () => {
    overrideTargetPaths(mockDir.path);
    const dist = await build(
      {
        'src/index.ts': '',
        'src/alpha.ts': '',
        'dist-types/src/index.d.ts': `
          import './augmentation';
          import { ReactNode } from 'react';
          import { Shared } from './shared';
          export { Shared } from './shared';
          export type { JsonValue } from '@backstage/types';
          export declare function render(shared: Shared): ReactNode;
        `,
        'dist-types/src/alpha.d.ts': `
          import { Shared } from './shared';
          export declare const alpha: Shared;
        `,
        'dist-types/src/shared.d.ts': `
          /** Used by both entry points */
          export declare class Shared {
            private secret;
          }
        `,
        'dist-types/src/augmentation.d.ts': `
          declare module 'external' {
            interface Augmented { added: string }
          }
          declare global {
            interface Window { addedGlobal: string }
          }
          export {};
        `,
      },
      [Output.types],
      { '.': 'src/index.ts', './alpha': 'src/alpha.ts' },
    );

    // A class with private members must only be declared once
    expect(JSON.stringify(dist).match(/declare class Shared/g)).toHaveLength(1);
    expect(JSON.stringify(dist)).toContain('Used by both entry points');

    expect(dist['index.d.ts']).toMatch(
      /import .*ReactNode.* from ['"]react['"]/,
    );
    expect(dist['index.d.ts']).toMatch(
      /JsonValue.* from ['"]@backstage\/types['"]/,
    );
    expect(dist['index.d.ts']).toMatch(/declare module ['"]external['"]/);
    expect(dist['index.d.ts']).toContain('addedGlobal: string');
  });

  it('shows where a type annotation is missing in inlined source files', async () => {
    overrideTargetPaths(mockDir.path);
    await expect(
      build(
        {
          'src/index.ts': '',
          'dist-types/src/index.d.ts': `export { inlined } from './inlined';`,
          'dist-types/src/inlined.ts': `export const inlined = [1].map(n => n);`,
        },
        [Output.types],
      ),
    ).rejects.toThrow(/TS9010[^]*inlined\.ts/);
  });

  it('includes data files', async () => {
    await build(
      {
        'src/index.ts': `
          import json from './data.json';
          import yaml from './data.yaml';
          export const data = [json.value, yaml.value];
        `,
        'src/data.json': '{ "value": "json" }',
        'src/data.yaml': 'value: yaml',
      },
      [Output.cjs],
    );

    expect(evaluateInNode('pkg.data')).toEqual(['json', 'yaml']);
  });

  it('applies browser mappings to ESM output only', async () => {
    const files = {
      'package.json': JSON.stringify({
        browser: { './src/node.ts': './src/browser.ts' },
      }),
      'src/index.ts': `export { value } from './node';`,
      'src/node.ts': `export const value = 'for node';`,
      'src/browser.ts': `export const value = 'for browser';`,
    };

    const esm = JSON.stringify(await build(files, [Output.esm]));
    expect(esm).toContain('for browser');
    expect(esm).not.toContain('for node');

    const cjs = JSON.stringify(await build(files, [Output.cjs]));
    expect(cjs).toContain('for node');
    expect(cjs).not.toContain('for browser');
  });

  it('leaves relative require calls in source files as they are', async () => {
    const dist = await build(
      {
        'src/index.ts': `export const load = () => require('./missing');`,
      },
      [Output.cjs, Output.esm],
    );

    expect(dist['index.cjs.js']).toMatch(/require\(['"]\.\/missing['"]\)/);
    expect(dist['index.esm.js']).toMatch(/require\(['"]\.\/missing['"]\)/);
  });
});
