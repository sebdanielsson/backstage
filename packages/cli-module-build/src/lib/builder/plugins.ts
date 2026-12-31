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
import MagicString from 'magic-string';
import postcss from 'postcss';
import postcssImport from 'postcss-import';
import postcssLoadConfig from 'postcss-load-config';
import postcssModules from 'postcss-modules';
import {
  basename,
  dirname,
  extname,
  isAbsolute,
  posix,
  resolve as resolvePath,
  relative as relativePath,
} from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Plugin } from 'rolldown';
import { EntryPoint } from '../entryPoints';

type ForwardFileImportsOptions = {
  /** The source directory, whose structure is kept in the output directory. */
  srcDir: string;
  include: Array<RegExp>;
  exclude?: RegExp;
};

/**
 * This Rolldown plugin keeps all encountered asset imports in the output, and
 * copies the imported files into the output directory.
 *
 * For example `import ImageUrl from './my-image.png'` inside `src/MyComponent` will
 * cause `src/MyComponent/my-image.png` to be copied to the output directory at the
 * path `dist/MyComponent/my-image.png`. The import is updated to point there from
 * the output file it ends up in, which isn't always at the path of the source file.
 */
export function forwardFileImports(options: ForwardFileImportsOptions): Plugin {
  // Each asset gets an ID that is independent of where it's imported from, and
  // is replaced by a relative path once we know which output file it ends up in.
  // The file name is included since it's used to name variables in the output.
  const assetIds = new Map<string, string>();
  const assetFiles = new Array<string>();
  const assetIdPattern = /backstage-asset:(\d+)\/[^"'`]+/g;

  // The files to copy to the output, by their path in the output directory
  const outputFiles = new Map<string, string>();

  // The output directory is shared between outputs, so we avoid copying again
  const copiedFiles = new Set<string>();

  const getOutputPath = async (file: string) => {
    // Module paths are always real paths, but the source directory may not exist
    const packageDir = await fs.realpath(dirname(options.srcDir));
    return (
      relativePath(resolvePath(packageDir, basename(options.srcDir)), file)
        .replaceAll('\\', '/')
        // Files outside of the source directory should still end up in the output
        .replace(/^(?:\.\.\/)+/, parents => parents.replaceAll('..', '_'))
        // Directories with this name are trimmed from published packages
        .replaceAll('node_modules', 'node_modules_dist')
    );
  };

  return {
    name: 'forward-file-imports',
    resolveId: {
      order: 'pre',
      filter: { id: { include: options.include, exclude: options.exclude } },
      async handler(source, importer) {
        if (!importer || !(source.startsWith('.') || isAbsolute(source))) {
          return null;
        }
        // Importers are real paths, but absolute imports may not be
        const file = isAbsolute(source)
          ? await fs.realpath(source).catch(() => source)
          : resolvePath(dirname(importer), source);
        let id = assetIds.get(file);
        if (!id) {
          const name = encodeURIComponent(basename(file)).replaceAll(
            "'",
            '%27',
          );
          id = `backstage-asset:${assetFiles.length}/${name}`;
          assetIds.set(file, id);
          assetFiles.push(file);
        }
        return { id, external: true, moduleSideEffects: false };
      },
    },
    renderChunk: {
      filter: { code: /backstage-asset:/ },
      async handler(code, chunk) {
        const result = new MagicString(code);
        for (const match of code.matchAll(assetIdPattern)) {
          const file = assetFiles[Number(match[1])];
          const outputPath = await getOutputPath(file);
          const existing = outputFiles.get(outputPath);
          if (existing && existing !== file) {
            this.error(
              `Assets ${existing} and ${file} would both be written to ${outputPath} in the output directory, rename or move one of them`,
            );
          }
          outputFiles.set(outputPath, file);

          const path = posix.relative(
            posix.dirname(chunk.fileName),
            outputPath,
          );
          result.update(
            match.index,
            match.index + match[0].length,
            (path.startsWith('../') ? path : `./${path}`).replace(
              /['"`\\]/g,
              '\\$&',
            ),
          );
        }
        if (!result.hasChanged()) {
          return null;
        }
        return {
          code: result.toString(),
          map: result.generateMap({ hires: 'boundary' }),
        };
      },
    },
    async generateBundle(outputOptions, _bundle, isWrite) {
      if (!isWrite) {
        return;
      }
      const dir = outputOptions.dir || dirname(outputOptions.file!);
      await Promise.all(
        Array.from(outputFiles, async ([outputPath, file]) => {
          const targetFile = resolvePath(dir, outputPath);
          if (copiedFiles.has(targetFile)) {
            return;
          }
          copiedFiles.add(targetFile);
          await fs.ensureDir(dirname(targetFile));
          await fs.copyFile(file, targetFile);
        }),
      );
    },
  };
}

interface CssEntryPointsOptions {
  entryPoints: EntryPoint[];
  targetDir: string;
}

/**
 * Rolldown plugin that bundles CSS entry points using postcss-import.
 * CSS files declared in package.json exports are processed and emitted
 * as part of the Rolldown bundle.
 */
export function cssEntryPoints(options: CssEntryPointsOptions): Plugin {
  const cssEntries = options.entryPoints.filter(ep => ep.ext === '.css');

  // Track output directories we've already emitted CSS to, to avoid duplicates
  // when Rolldown runs generateBundle multiple times (once per output format)
  const generatedFor = new Set<string>();

  return {
    name: 'backstage-css-entry-points',

    async generateBundle(outputOptions, _bundle, isWrite) {
      if (!isWrite) {
        return;
      }

      const dir = outputOptions.dir || dirname(outputOptions.file!);
      if (generatedFor.has(dir)) {
        return;
      }
      generatedFor.add(dir);

      for (const entryPoint of cssEntries) {
        const sourcePath = resolvePath(options.targetDir, entryPoint.path);
        // Strip the src/ prefix to create an output filename relative to the Rolldown output directory
        const outputPath = entryPoint.path.replace(/^(\.\/)?src\//, '');

        // Read source CSS
        const source = await fs.readFile(sourcePath, 'utf8');

        // Bundle @import statements using postcss-import
        const result = await postcss([postcssImport()]).process(source, {
          from: sourcePath,
        });

        // Emit the bundled CSS as an asset
        this.emitFile({
          type: 'asset',
          fileName: outputPath,
          source: result.css,
        });
      }
    },
  };
}

// The module that adds styles to the document, shared by all CSS imports
const STYLE_INJECT_ID = '\0backstage-style-inject';
const STYLE_INJECT_PATTERN = /^\0backstage-style-inject$/;
const STYLE_INJECT_SOURCE = `export default function styleInject(css) {
  if (!css || typeof document === 'undefined') {
    return;
  }
  const style = document.createElement('style');
  style.appendChild(document.createTextNode(css));
  document.head.appendChild(style);
}
`;

const CSS_FILE_PATTERN = /\.(?:css|sss|pcss|scss|sass|less|styl|stylus)$/;
const CSS_MODULE_PATTERN = /\.module\.[a-z]{2,6}$/;

type PostcssConfig = Pick<postcssLoadConfig.Result, 'plugins' | 'options'>;

// postcss-load-config deletes the plugins from the object that a config function
// returns. Without a copy, a function that returns the same object every time
// would only apply its plugins to the first file.
function copyFunctionConfigs(result: { config: any; filepath: string } | null) {
  const config = result?.config?.__esModule
    ? result.config.default
    : result?.config;
  if (!result || typeof config !== 'function') {
    return result;
  }
  return { ...result, config: (ctx: unknown) => ({ ...config(ctx) }) };
}

async function loadPostcssConfig(file: string): Promise<PostcssConfig> {
  // The same context that rollup-plugin-postcss gave config functions, which
  // can depend on the file
  const ctx: postcssLoadConfig.ConfigContext & {
    file: { extname: string; dirname: string; basename: string };
    options: {};
  } = {
    file: {
      extname: extname(file),
      dirname: dirname(file),
      basename: basename(file),
    },
    options: {},
  };
  try {
    const { plugins, options } = await postcssLoadConfig(ctx, dirname(file), {
      transform: copyFunctionConfigs,
    });
    return { plugins, options };
  } catch (error) {
    if (error?.message?.includes('No PostCSS Config found')) {
      return { plugins: [], options: {} };
    }
    throw error;
  }
}

// The parts of the API of Sass 1 and 2 that are used here. Sass is installed by
// the packages that use it.
interface Sass {
  // Added in 1.45
  compileAsync?(
    path: string,
    options: {
      importers: {
        findFileUrl(
          url: string,
          // Added in 1.68
          context: { containingUrl?: URL | null },
        ): URL | null;
      }[];
      loadPaths: string[];
    },
  ): Promise<{ css: string; loadedUrls: URL[] }>;
}

function readPackageMain(dir: string): string | undefined {
  const file = resolvePath(dir, 'package.json');
  const main = fs.existsSync(file) ? fs.readJsonSync(file).main : undefined;
  return /\.(?:scss|sass|css)$/.test(main) ? main : undefined;
}

// Resolves imports such as `~package/file` from the node_modules directories
// above the importing file
function findPackageFileUrl(url: string, importer: string) {
  const [, path, name] = url.match(/^~((@[^/]+\/[^/]+|[^@/]+).*)$/) ?? [];
  if (!path) {
    return null;
  }
  let dir = dirname(importer);
  while (!fs.existsSync(resolvePath(dir, 'node_modules', name))) {
    if (dir === dirname(dir)) {
      return null;
    }
    dir = dirname(dir);
  }
  const target = resolvePath(dir, 'node_modules', path);
  // Sass only looks for index files in directories, not at the package.json
  const main = path === name && readPackageMain(target);
  return pathToFileURL(main ? resolvePath(target, main) : target);
}

// Loads a preprocessor from the package that uses it
function requirePreprocessor(name: string, file: string) {
  const fileRequire = createRequire(file);
  let path: string;
  try {
    path = fileRequire.resolve(name);
  } catch {
    throw new Error(`Install ${name} to build ${file}, or convert it to CSS`);
  }
  return fileRequire(path);
}

async function compileSass(file: string) {
  const sass: Sass = requirePreprocessor('sass', file);
  if (!sass.compileAsync) {
    throw new Error(`Upgrade sass to 1.45 or later to build ${file}`);
  }
  const { css, loadedUrls } = await sass.compileAsync(file, {
    importers: [
      {
        findFileUrl: (url, { containingUrl }) =>
          findPackageFileUrl(
            url,
            containingUrl ? fileURLToPath(containingUrl) : file,
          ),
      },
    ],
    loadPaths: [process.cwd()],
  });
  return { css, files: loadedUrls.map(url => fileURLToPath(url)) };
}

async function compileLess(file: string, code: string) {
  const less = requirePreprocessor('less', file);
  const { css, imports } = await less.render(code, { filename: file });
  return { css, files: imports as string[] };
}

async function compileStylus(file: string, code: string) {
  const style = requirePreprocessor('stylus', file)(code, { filename: file });
  return { css: style.render() as string, files: style.deps() as string[] };
}

async function compileToCss(file: string, code: string) {
  switch (extname(file)) {
    case '.scss':
    case '.sass':
      return compileSass(file);
    case '.less':
      return compileLess(file, code);
    case '.styl':
    case '.stylus':
      return compileStylus(file, code);
    default:
      return { css: code, files: [] };
  }
}

/** Generates the class names of the CSS modules in package builds. */
export function generateScopedName(
  name: string,
  filename: string,
  css: string,
): string {
  const hash = createHash('md5').update(css).digest('hex').slice(0, 10);
  // Any dots left in the name would keep the selectors from matching
  const file = basename(filename).replace(/\.module\.[a-z]+$/, '');
  return `${file}_${name}__${hash}`;
}

interface CssImportsOptions {
  /**
   * Generates the class names of CSS modules, see the option with the same
   * name in postcss-modules.
   */
  generateScopedName(name: string, filename: string, css: string): string;
}

/**
 * Rolldown plugin that turns imported CSS files into modules that add their
 * styles to the document head when loaded. For CSS modules, `*.module.css`,
 * the default export maps the class names in the file to the generated ones.
 * For other CSS files it is the CSS itself. Sass, Less and Stylus files are
 * compiled first, with the compiler that the package has installed. A PostCSS
 * config file in the directory of the CSS file or above it is applied.
 */
export function cssImports(options: CssImportsOptions): Plugin {
  return {
    name: 'backstage-css-imports',

    resolveId: {
      filter: { id: STYLE_INJECT_PATTERN },
      handler(source) {
        return source;
      },
    },

    load: {
      filter: { id: STYLE_INJECT_PATTERN },
      handler() {
        return STYLE_INJECT_SOURCE;
      },
    },

    transform: {
      filter: { id: CSS_FILE_PATTERN },
      async handler(code, id) {
        const { css, files } = await compileToCss(id, code);
        files.forEach(file => this.addWatchFile(file));

        const { plugins, options: processOptions } = await loadPostcssConfig(
          id,
        );

        let classNames: Record<string, string> | undefined;
        const result = await postcss([
          ...(CSS_MODULE_PATTERN.test(id)
            ? [
                postcssModules({
                  generateScopedName: options.generateScopedName,
                  getJSON(_file, json) {
                    classNames = json;
                  },
                }),
              ]
            : []),
          ...plugins,
          // Without any plugins PostCSS skips parsing, which would let syntax
          // errors through
          { postcssPlugin: 'backstage-css-imports' },
        ]).process(css, { ...processOptions, from: id, to: id, map: false });

        for (const warning of result.warnings()) {
          this.warn(warning.toString());
        }
        for (const message of result.messages) {
          if (message.type === 'dependency') {
            this.addWatchFile(message.file);
          }
        }

        return {
          code: [
            `import styleInject from ${JSON.stringify(STYLE_INJECT_ID)};`,
            `const css = ${JSON.stringify(result.css)};`,
            'styleInject(css);',
            `export default ${
              classNames ? JSON.stringify(classNames) : 'css'
            };`,
            '',
          ].join('\n'),
          map: { mappings: '' },
          moduleType: 'js',
        };
      },
    },
  };
}

/**
 * Leaves `require` calls for relative paths in source files as they are. Only
 * CommonJS dependencies are bundled, as Rolldown can't combine `require` and
 * `module.exports` with the ES module syntax that source files are written in.
 */
export function preserveRelativeRequires(): Plugin {
  return {
    name: 'backstage-preserve-relative-requires',
    resolveId: {
      filter: { id: /^\./ },
      handler(source, importer, { kind }) {
        if (
          kind === 'require-call' &&
          importer &&
          !/[\\/]node_modules[\\/]/.test(importer)
        ) {
          return { id: source, external: true };
        }
        return null;
      },
    },
  };
}

// How Rolldown writes a dynamic import of a bundled module in CommonJS output.
// The Rolldown version is pinned, since this can change in any release.
const REQUIRED_IMPORT_PATTERN =
  /Promise\.resolve\(\)\.then\(\(\) => require\(("\.[^"]+")\)\)/g;

// How Rolldown marks entry points, not other uses of the name in the source
const ES_MODULE_MARKER_PATTERN =
  /Object\.defineProperty\(exports, ["']__esModule["']/;

/**
 * Makes the CommonJS output behave as the ES modules it's written as, in two
 * cases that Rolldown has no options for:
 *
 * - Dynamic imports of bundled modules are kept as `import()`. Rolldown turns
 *   them into `require` calls, which changes the shape of the loaded namespace.
 * - Files with a default export have the `__esModule` marker, which Rolldown
 *   only adds to entry points. Other bundlers and Jest rely on it.
 */
export function commonJsInterop(): Plugin {
  return {
    name: 'backstage-commonjs-interop',
    renderChunk(code, chunk, options) {
      if (options.format !== 'cjs' || chunk.facadeModuleId?.startsWith('\0')) {
        return null;
      }
      const result = new MagicString(code);
      result.replaceAll(REQUIRED_IMPORT_PATTERN, (match, path) => {
        // Handwritten calls can look the same, but don't point to output files
        const fileName = posix.join(
          posix.dirname(chunk.fileName),
          JSON.parse(path),
        );
        return fileName === chunk.fileName ||
          chunk.dynamicImports.includes(fileName)
          ? `import(${path})`
          : match;
      });
      if (
        chunk.exports.includes('default') &&
        !ES_MODULE_MARKER_PATTERN.test(code)
      ) {
        result.replace(
          /^(["'])use strict\1;\n/m,
          `$&Object.defineProperty(exports, "__esModule", { value: true });\n`,
        );
      }
      if (!result.hasChanged()) {
        return null;
      }
      return {
        code: result.toString(),
        map: result.generateMap({ hires: 'boundary' }),
      };
    },
  };
}
