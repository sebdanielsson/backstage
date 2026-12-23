/*
 * Copyright 2020 The Backstage Authors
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

import fs from 'fs-extra';
import { basename } from 'node:path';
import { runInNewContext } from 'node:vm';
import {
  NormalizedOutputOptions,
  OutputAsset,
  OutputChunk,
  PluginContext,
  rollup,
} from 'rollup';

import { forwardFileImports, cssEntryPoints, cssImports } from './plugins';
import { createMockDirectory } from '@backstage/backend-test-utils';

// Helper to call generateBundle hook which can be a function or ObjectHook
async function callGenerateBundle(
  plugin: ReturnType<typeof cssEntryPoints>,
  ctx: PluginContext,
  options: NormalizedOutputOptions,
  bundle: Record<string, OutputChunk | OutputAsset>,
  isWrite: boolean,
) {
  const hook = plugin.generateBundle;
  if (typeof hook === 'function') {
    await hook.call(ctx, options, bundle, isWrite);
  } else if (hook && typeof hook === 'object' && 'handler' in hook) {
    await hook.handler.call(ctx, options, bundle, isWrite);
  }
}

const context = {
  meta: {
    rollupVersion: '0.0.0',
    watchMode: false,
  },
} as PluginContext;

describe('forwardFileImports', () => {
  it('should be created', () => {
    const plugin = forwardFileImports({ include: /\.png$/ });
    expect(plugin.name).toBe('forward-file-imports');
  });

  it('should call through to original external option', async () => {
    const plugin = forwardFileImports({ include: /\.png$/ });
    const external = jest.fn((id: string) => id.endsWith('external'));

    const options = (await plugin.options?.call(context, { external }))!;
    if (typeof options.external !== 'function') {
      throw new Error('options.external is not a function');
    }

    expect(external).toHaveBeenCalledTimes(0);
    expect(options.external('./my-module', '/dev/src/index.ts', false)).toBe(
      false,
    );
    expect(external).toHaveBeenCalledTimes(1);
    expect(options.external('./my-external', '/dev/src/index.ts', false)).toBe(
      true,
    );
    expect(external).toHaveBeenCalledTimes(2);
    expect(options.external('./my-image.png', '/dev/src/index.ts', false)).toBe(
      true,
    );
    expect(external).toHaveBeenCalledTimes(3);
    expect(options.external('./my-image.png', '/dev/src/index.ts', true)).toBe(
      true,
    );
    expect(external).toHaveBeenCalledTimes(4);

    expect(() =>
      (options as any).external('./my-image.png', undefined, false),
    ).toThrow('Unknown importer of file module ./my-image.png');
  });

  it('should handle original external array', async () => {
    const plugin = forwardFileImports({ include: /\.png$/ });

    const options = (await plugin.options?.call(context, {
      external: ['my-external'],
    }))!;
    if (typeof options.external !== 'function') {
      throw new Error('options.external is not a function');
    }

    expect(options.external('my-module', '/dev/src/index.ts', false)).toBe(
      false,
    );
    expect(options.external('my-external', '/dev/src/index.ts', false)).toBe(
      true,
    );
    expect(options.external('my-image.png', '/dev/src/index.ts', false)).toBe(
      true,
    );
  });

  describe('with createMockDirectory', () => {
    const mockDir = createMockDirectory();

    beforeEach(() => {
      mockDir.setContent({
        dev: {
          src: {
            'my-module.ts': '',
            dir: { 'my-image.png': 'my-image' },
          },
        },
      });
    });

    it('should extract files', async () => {
      const plugin = forwardFileImports({ include: /\.png$/ });

      const options = (await plugin.options?.call(context, {}))!;
      if (typeof options.external !== 'function') {
        throw new Error('options.external is not a function');
      }

      expect(
        options.external(
          './my-module',
          mockDir.resolve('dev/src/index.ts'),
          false,
        ),
      ).toBe(false);
      expect(
        options.external(
          './my-image.png',
          mockDir.resolve('dev', 'src', 'dir', 'index.ts'),
          false,
        ),
      ).toBe(true);

      const outPath = mockDir.resolve('dev', 'dist', 'dir', 'my-image.png');
      await expect(fs.pathExists(outPath)).resolves.toBe(false);

      await plugin.generateBundle?.call(
        context,
        {
          dir: mockDir.resolve('dev/dist'),
        } as NormalizedOutputOptions,
        {
          ['index.js']: {
            type: 'chunk',
            facadeModuleId: mockDir.resolve('dev/src/index.ts'),
          } as OutputChunk,
        },
        false, // isWrite = false -> no write
      );
      await expect(fs.pathExists(outPath)).resolves.toBe(false);

      await plugin.generateBundle?.call(
        context,
        {
          dir: mockDir.resolve('dev/dist'),
        } as NormalizedOutputOptions,
        {
          // output assets should not cause a write
          ['index.js']: { type: 'asset' } as OutputAsset,
          // missing facadeModuleId should not cause a write either
          ['index2.js']: { type: 'chunk' } as OutputChunk,
        },
        true,
      );
      await expect(fs.pathExists(outPath)).resolves.toBe(false);

      // output chunk + isWrite -> generate files
      await plugin.generateBundle?.call(
        context,
        {
          dir: mockDir.resolve('dev/dist'),
        } as NormalizedOutputOptions,
        {
          ['index.js']: {
            type: 'chunk',
            facadeModuleId: mockDir.resolve('dev/src/index.ts'),
          } as OutputChunk,
        },
        true,
      );
      await expect(fs.pathExists(outPath)).resolves.toBe(true);

      // should not break when triggering another write
      await plugin.generateBundle?.call(
        context,
        {
          file: mockDir.resolve('dev/dist/my-output.js'),
        } as NormalizedOutputOptions,
        {
          ['index.js']: {
            type: 'chunk',
            facadeModuleId: mockDir.resolve('dev/src/index.ts'),
          } as OutputChunk,
        },
        true,
      );
    });
  });
});

describe('cssEntryPoints', () => {
  it('should be created with correct name', () => {
    const plugin = cssEntryPoints({
      entryPoints: [],
      targetDir: '/dev',
    });
    expect(plugin.name).toBe('backstage-css-entry-points');
  });

  describe('with createMockDirectory', () => {
    const mockDir = createMockDirectory();

    const emittedFiles: Array<{ fileName: string; source: string }> = [];
    const emitContext = {
      ...context,
      emitFile: (file: { fileName: string; source: string }) => {
        emittedFiles.push(file);
        return 'asset-id';
      },
    } as unknown as PluginContext;

    beforeEach(() => {
      emittedFiles.length = 0;
      mockDir.setContent({
        dev: {
          src: {
            css: {
              'styles.css': '@import "./base.css";\n.root { color: red; }',
              'base.css': '.base { margin: 0; }',
            },
          },
        },
      });
    });

    it('should not emit when isWrite is false', async () => {
      const plugin = cssEntryPoints({
        entryPoints: [
          {
            mount: './css/styles.css',
            path: './src/css/styles.css',
            name: 'css/styles.css',
            ext: '.css',
          },
        ],
        targetDir: mockDir.resolve('dev'),
      });

      await callGenerateBundle(
        plugin,
        emitContext,
        { dir: mockDir.resolve('dev/dist') } as NormalizedOutputOptions,
        {},
        false,
      );

      expect(emittedFiles).toHaveLength(0);
    });

    it('should emit only CSS entry points with resolved imports', async () => {
      const plugin = cssEntryPoints({
        entryPoints: [
          // Non-CSS entry should be ignored
          { mount: '.', path: './src/index.ts', name: 'index', ext: '.ts' },
          {
            mount: './css/styles.css',
            path: './src/css/styles.css',
            name: 'css/styles.css',
            ext: '.css',
          },
        ],
        targetDir: mockDir.resolve('dev'),
      });

      await callGenerateBundle(
        plugin,
        emitContext,
        { dir: mockDir.resolve('dev/dist') } as NormalizedOutputOptions,
        {},
        true,
      );

      // Only CSS file should be emitted, not the .ts entry
      expect(emittedFiles).toHaveLength(1);
      expect(emittedFiles[0].fileName).toBe('css/styles.css');
      expect(emittedFiles[0].source).toContain('.base { margin: 0; }');
      expect(emittedFiles[0].source).toContain('.root { color: red; }');
      expect(emittedFiles[0].source).not.toContain('@import');
    });

    it('should only emit once per output directory', async () => {
      const plugin = cssEntryPoints({
        entryPoints: [
          {
            mount: './css/styles.css',
            path: './src/css/styles.css',
            name: 'css/styles.css',
            ext: '.css',
          },
        ],
        targetDir: mockDir.resolve('dev'),
      });

      // First call should emit
      await callGenerateBundle(
        plugin,
        emitContext,
        { dir: mockDir.resolve('dev/dist') } as NormalizedOutputOptions,
        {},
        true,
      );
      expect(emittedFiles).toHaveLength(1);

      // Second call to same dir should not emit again
      await callGenerateBundle(
        plugin,
        emitContext,
        { dir: mockDir.resolve('dev/dist') } as NormalizedOutputOptions,
        {},
        true,
      );
      expect(emittedFiles).toHaveLength(1);

      // Call to different dir should emit
      await callGenerateBundle(
        plugin,
        emitContext,
        { dir: mockDir.resolve('dev/dist2') } as NormalizedOutputOptions,
        {},
        true,
      );
      expect(emittedFiles).toHaveLength(2);
    });
  });
});

describe('cssImports', () => {
  const mockDir = createMockDirectory();

  async function build(files: Record<string, string>, input = 'index.js') {
    mockDir.setContent(files);
    const bundle = await rollup({
      input: mockDir.resolve(input),
      plugins: [
        cssImports({
          generateScopedName: (name, filename) =>
            `${basename(filename, '.module.css')}_${name}`,
        }),
      ],
    });
    try {
      const { output } = await bundle.generate({ format: 'cjs' });
      return output[0].code;
    } finally {
      await bundle.close();
    }
  }

  it('should turn CSS imports into modules that inject their styles', async () => {
    const code = await build({
      'index.js': `
        import styles from './Button.module.css';
        import globalCss from './global.css';
        import './empty.css';
        export { styles, globalCss };
      `,
      'Button.module.css': `
        .base { color: red; }
        .primary { composes: base; font-weight: bold; }
        .shared { composes: text from './Text.module.css'; }
        :global(.outside) { color: blue; }
      `,
      'Text.module.css': '.text { font-size: 1rem; }',
      'global.css': '.global { margin: 0; }',
      'empty.css': '',
    });

    const head: string[] = [];
    const document = {
      createElement: (tag: string) => {
        const children: string[] = [];
        return {
          appendChild: (text: string) => children.push(text),
          toString: () => `<${tag}>${children.join('')}`,
        };
      },
      createTextNode: (text: string) => text,
      head: { appendChild: (element: object) => head.push(String(element)) },
    };
    const exports: Record<string, unknown> = {};
    runInNewContext(code, { document, exports });

    expect(exports.styles).toEqual({
      base: 'Button_base',
      primary: 'Button_primary Button_base',
      shared: 'Button_shared Text_text',
    });
    expect(exports.globalCss).toBe('.global { margin: 0; }');
    expect(head).toEqual([
      expect.stringMatching(/^<style>/),
      '<style>.global { margin: 0; }',
    ]);
    expect(head[0]).toContain('.Button_base { color: red; }');
    expect(head[0]).toContain('.Button_primary { font-weight: bold; }');
    expect(head[0]).toContain('.outside { color: blue; }');
    expect(head[0]).toContain('.Text_text { font-size: 1rem; }');

    // Without a document, such as in server-side rendering, nothing is added
    expect(() => runInNewContext(code, { exports: {} })).not.toThrow();
  });

  it('should fail on invalid CSS', async () => {
    await expect(
      build({
        'index.js': `import './broken.css';`,
        'broken.css': '.broken { color: red;',
      }),
    ).rejects.toThrow('Unclosed block');

    await expect(
      build({
        'index.js': `import './Button.module.css';`,
        'Button.module.css': `.base { composes: text from './missing.module.css'; }`,
      }),
    ).rejects.toThrow('missing.module.css');
  });

  it('should fail on Sass files', async () => {
    await expect(
      build({
        'index.js': `import './styles.scss';`,
        'styles.scss': '.a { .b { color: red; } }',
      }),
    ).rejects.toThrow('.scss files are not supported');
  });

  it('should apply the PostCSS config of the directory', async () => {
    const code = await build({
      'postcss.config.js': `module.exports = {
        plugins: [
          {
            postcssPlugin: 'test',
            Once(root) {
              root.append({ text: 'from config' });
            },
          },
        ],
      };`,
      'index.js': `import './global.css';`,
      'global.css': '.global { margin: 0; }',
    });

    expect(code).toContain('/* from config */');
  });

  it('should give config functions the context of each file', async () => {
    // Separate directory, as Node caches config files by path
    const code = await build(
      {
        'per-file/postcss.config.js': `module.exports = ctx => ({
        plugins: [
          {
            postcssPlugin: 'test',
            Once(root) {
              root.append({
                text: ctx.file.basename + ' ' + JSON.stringify(ctx.options),
              });
            },
          },
        ],
      });`,
        'per-file/index.js': `import './a.css'; import './b.css';`,
        'per-file/a.css': '.a { margin: 0; }',
        'per-file/b.css': '.b { margin: 0; }',
      },
      'per-file/index.js',
    );

    expect(code).toContain('/* a.css {} */');
    expect(code).toContain('/* b.css {} */');
  });

  it('should apply config functions that return a shared object to each file', async () => {
    const code = await build(
      {
        'shared/postcss.config.js': `
          const config = {
            plugins: [
              {
                postcssPlugin: 'test',
                Once(root) {
                  root.append({ text: 'shared config' });
                },
              },
            ],
          };
          module.exports = () => config;
        `,
        'shared/index.js': `import './a.css'; import './b.css'; import './c.css';`,
        'shared/a.css': '.a { margin: 0; }',
        'shared/b.css': '.b { margin: 0; }',
        'shared/c.css': '.c { margin: 0; }',
      },
      'shared/index.js',
    );

    expect(code.match(/shared config/g)).toHaveLength(3);
  });
});
