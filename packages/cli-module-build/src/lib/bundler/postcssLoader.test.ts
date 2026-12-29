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

import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { realpathSync } from 'node:fs';
import fs from 'fs-extra';
import { rspack, Stats } from '@rspack/core';
import { transforms } from './transforms';

// A source map from a tool that generated the CSS
const inlineSourceMap = Buffer.from(
  JSON.stringify({
    version: 3,
    sources: ['webpack://lib/./src/other.scss'],
    names: [],
    mappings: 'AAAA',
  }),
).toString('base64');

const sourceFiles = {
  'src/entry.js': `import './app.css';
import './other/app.css';
import styles from './app.module.css';
import '@fixture/styles/index.css';
globalThis.title = styles.title;`,
  'src/app.css': `@import './imported.css';
@import '@fixture/styles/imported.css';
.app { color: red; }`,
  'src/imported.css': '.imported { color: red; }',
  'src/other/app.css': `.other { color: red; }
/*# sourceMappingURL=data:application/json;base64,${inlineSourceMap} */`,
  'src/app.module.css': '.title { color: red; }',
  'node_modules/@fixture/styles/package.json': JSON.stringify({
    name: '@fixture/styles',
  }),
  'node_modules/@fixture/styles/index.css': '.dependency { color: red; }',
  'node_modules/@fixture/styles/imported.css':
    '.imported-dependency { color: red; }',
};

// A plugin that sets every color, which the config picks based on the
// environment. It also reports a file and a directory that the result depends
// on, like Tailwind CSS does for the files it scans.
const pluginFiles = {
  'postcss.config.js': `module.exports = ctx => ({
  plugins: {
    'postcss-fixture': { color: ctx.env === 'production' ? 'green' : 'blue' },
  },
});`,
  'node_modules/postcss-fixture/index.js': `module.exports = options => ({
  postcssPlugin: 'postcss-fixture',
  Declaration: { color: decl => { decl.value = options.color; } },
  Once(root, { result }) {
    const { join } = require('node:path');
    result.messages.push(
      { type: 'dependency', plugin: 'postcss-fixture', file: join(__dirname, '../../content.txt'), parent: root.source.input.file },
      { type: 'dir-dependency', plugin: 'postcss-fixture', dir: join(__dirname, '../../content'), parent: root.source.input.file },
    );
  },
});
module.exports.postcss = true;`,
};

async function compile(files: Record<string, string>) {
  // The native version also expands short names in Windows paths
  const root = realpathSync.native(
    await fs.mkdtemp(join(tmpdir(), 'backstage-postcss-')),
  );
  try {
    await Promise.all(
      Object.entries(files).map(([file, content]) =>
        fs.outputFile(join(root, file), content),
      ),
    );

    const { loaders, plugins } = transforms({ isDev: false });
    const compiler = rspack({
      mode: 'production',
      context: root,
      entry: './src/entry.js',
      output: { path: join(root, 'dist') },
      devtool: 'source-map',
      optimization: { minimize: false, emitOnErrors: true },
      module: { rules: loaders },
      plugins,
    });
    const stats = await new Promise<Stats>((resolve, reject) => {
      compiler.run((error, result) => {
        compiler.close(closeError => {
          if (error || closeError || !result) {
            reject(error ?? closeError ?? new Error('Missing stats'));
          } else {
            resolve(result);
          }
        });
      });
    });

    const { errors, warnings } = stats.toJson({
      all: false,
      errors: true,
      warnings: true,
    });
    const outputFiles = await fs.readdir(join(root, 'dist'), {
      encoding: 'utf8',
      recursive: true,
    });
    const readAssets = (extension: string) =>
      Promise.all(
        outputFiles
          .filter(file => file.endsWith(extension))
          .map(file => fs.readFile(join(root, 'dist', file), 'utf8')),
      );
    const css = (await readAssets('.css')).join('\n');
    const sourceMapSources = (await readAssets('.css.map')).flatMap(
      map => JSON.parse(map).sources as string[],
    );
    return {
      root,
      nodeEnv: process.env.NODE_ENV,
      errors,
      warnings,
      css,
      sourceMapSources,
      fileDependencies: [...stats.compilation.fileDependencies],
      contextDependencies: [...stats.compilation.contextDependencies],
    };
  } finally {
    await fs.remove(root);
  }
}

const sourceNames = [
  expect.stringMatching(/node_modules\/@fixture\/styles\/imported\.css$/),
  expect.stringMatching(/node_modules\/@fixture\/styles\/index\.css$/),
  expect.stringMatching(/src\/app\.css$/),
  expect.stringMatching(/src\/app\.module\.css$/),
  expect.stringMatching(/src\/imported\.css$/),
  expect.stringMatching(/src\/other\/app\.css$/),
  expect.stringMatching(/lib\/.*src\/other\.scss$/),
];

describe('postcssLoader', () => {
  it('applies the PostCSS config to the CSS of the app, but not of dependencies', async () => {
    // postcss-load-config sets NODE_ENV when it isn't set and there is no
    // environment in the context
    const env = process.env as Record<string, string | undefined>;
    const nodeEnv = env.NODE_ENV;
    delete env.NODE_ENV;
    const result = await compile({ ...sourceFiles, ...pluginFiles }).finally(
      () => {
        env.NODE_ENV = nodeEnv;
      },
    );

    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);
    expect(result.css).toMatch(/\.app\s*\{\s*color:\s*green;?\s*\}/);
    expect(result.css).toMatch(/\.imported\s*\{\s*color:\s*green;?\s*\}/);
    expect(result.css).toMatch(/\.other\s*\{\s*color:\s*green;?\s*\}/);
    expect(result.css.match(/color:\s*green/g)).toHaveLength(4);
    expect(result.css).not.toMatch(/\.title\s*\{/);
    expect(result.css).toMatch(/\.dependency\s*\{\s*color:\s*red;?\s*\}/);
    expect(result.css).toMatch(
      /\.imported-dependency\s*\{\s*color:\s*red;?\s*\}/,
    );
    expect(result.css.match(/color:\s*red/g)).toHaveLength(2);
    expect(result.sourceMapSources.sort()).toEqual(sourceNames);
    expect(result.nodeEnv).toBeUndefined();
    expect(result.fileDependencies).toEqual(
      expect.arrayContaining([
        join(result.root, 'postcss.config.js'),
        join(result.root, 'content.txt'),
      ]),
    );
    expect(result.contextDependencies).toContain(join(result.root, 'content'));
  });

  it('reports warnings and errors, and keeps watching the files with errors', async () => {
    const warned = await compile({
      ...sourceFiles,
      ...pluginFiles,
      'node_modules/postcss-fixture/index.js': `module.exports = () => ({
  postcssPlugin: 'postcss-fixture',
  Once(root, { result }) { result.warn('fixture warning'); },
});
module.exports.postcss = true;`,
    });
    expect(warned.errors).toEqual([]);
    expect(warned.warnings).toContainEqual(
      expect.objectContaining({
        message: expect.stringContaining('fixture warning'),
      }),
    );

    const invalidCss = await compile({
      ...sourceFiles,
      ...pluginFiles,
      'src/imported.css': '.imported { color: red;',
    });
    expect(invalidCss.errors).toContainEqual(
      expect.objectContaining({
        message: expect.stringContaining('Unclosed block'),
      }),
    );
    expect(invalidCss.fileDependencies).toContain(
      join(invalidCss.root, 'src/imported.css'),
    );

    for (const [config, message] of [
      [
        `module.exports = { plugins: { 'missing-plugin': {} } };`,
        'missing-plugin',
      ],
      [`throw new Error('broken config');`, 'broken config'],
    ]) {
      const invalidConfig = await compile({
        ...sourceFiles,
        'postcss.config.js': config,
      });
      expect(invalidConfig.errors).toContainEqual(
        expect.objectContaining({ message: expect.stringContaining(message) }),
      );
      expect(invalidConfig.fileDependencies).toContain(
        join(invalidConfig.root, 'postcss.config.js'),
      );
    }
  });

  it('leaves CSS unchanged without a PostCSS config', async () => {
    const result = await compile(sourceFiles);

    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);
    expect(result.css.match(/color:\s*red/g)).toHaveLength(6);
    expect(result.css).not.toMatch(/green/);
    expect(result.sourceMapSources.sort()).toEqual(sourceNames);
  });
});
