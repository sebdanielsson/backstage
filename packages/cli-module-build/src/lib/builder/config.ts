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

import chalk from 'chalk';
import fs from 'fs-extra';
import { realpathSync } from 'node:fs';
import {
  extname,
  relative as relativePath,
  resolve as resolvePath,
} from 'node:path';
import { withFilter } from 'rolldown/filter';
import { dts } from 'rolldown-plugin-dts';
import yaml from '@rollup/plugin-yaml';
import {
  Plugin,
  RenderedChunk,
  InputOptions,
  OutputOptions,
  WarningHandlerWithDefault,
} from 'rolldown';

import {
  forwardFileImports,
  cssEntryPoints,
  cssImports,
  generateScopedName,
  commonJsInterop,
  preserveRelativeRequires,
} from './plugins';
import { BuildOptions, Output } from './types';
import { targetPaths } from '@backstage/cli-common';

import { BackstagePackageJson } from '@backstage/cli-node';
import { detectPackageManager } from '@backstage/cli-node/alpha';
import { readEntryPoints, SCRIPT_EXTS } from '../entryPoints';

const MODULE_EXTS = ['.mjs', '.mts'];
const COMMONJS_EXTS = ['.cjs', '.cts'];
const MOD_EXT = '.mjs';
const CJS_EXT = '.cjs';
const CJS_JS_EXT = '.cjs.js';

function isFileImport(source: string) {
  if (source.startsWith('.')) {
    return true;
  }
  if (source.startsWith('/')) {
    return true;
  }
  if (source.match(/[a-z]:/i)) {
    return true;
  }
  return false;
}

function buildInternalImportPattern(options: BuildOptions) {
  const inlinedPackages = options.workspacePackages.filter(
    pkg => pkg.packageJson.backstage?.inline,
  );
  for (const { packageJson } of inlinedPackages) {
    if (!packageJson.private) {
      throw new Error(
        `Inlined package ${packageJson.name} must be marked as private`,
      );
    }
  }
  const names = inlinedPackages.map(pkg => pkg.packageJson.name);
  return new RegExp(`^(?:${names.join('|')})(?:$|/)`);
}

// This Rolldown output plugin enables support for mixed CommonJS and ESM output.
// It does it by filtering out the unwanted output files that don't match the
// input file format, allowing the Rolldown configuration to have overlapping
// output configurations for different formats. Helper files that none of the
// remaining files import are removed as well.
function multiOutputFormat(): Plugin {
  return {
    name: 'backstage-multi-output-format',
    generateBundle(opts, bundle) {
      // Source maps belong to the file that they are named after
      const isModule = (name: string) =>
        name.replace(/\.map$/, '').endsWith(MOD_EXT);

      // Delete any files that don't match the current output format
      for (const name of Object.keys(bundle)) {
        // Other files, such as CSS entry points, don't belong to a format
        const isScript = /\.[cm]?js(?:\.map)?$/.test(name);
        if (isScript && isModule(name) === (opts.format === 'cjs')) {
          delete bundle[name];
        }
      }

      // Helpers are only needed if the remaining files import them, either
      // directly or through other helpers
      const chunks = Object.values(bundle).filter(o => o.type === 'chunk');
      const used = new Set(
        chunks
          .filter(chunk => !chunk.facadeModuleId?.startsWith('\0'))
          .map(chunk => chunk.fileName),
      );
      // Files that are added during the iteration are visited too
      for (const fileName of used) {
        const chunk = chunks.find(c => c.fileName === fileName);
        chunk?.imports.forEach(name => used.add(name));
      }
      for (const { fileName } of chunks) {
        if (!used.has(fileName)) {
          delete bundle[fileName];
          delete bundle[`${fileName}.map`];
        }
      }
    },
  };
}

async function assertDeclarationExists(path: string, targetDir: string) {
  if (!(await fs.pathExists(path))) {
    const declarationPath = relativePath(targetDir, path);
    const packageManager = await detectPackageManager();
    throw new Error(
      `No declaration files found at ${declarationPath}, be sure to run ${chalk.bgRed.white(
        packageManager.getCommandHint(['tsc']),
      )} to generate .d.ts files before packaging`,
    );
  }
}

/**
 * Reads the types of inlined packages from the declarations that `tsc` wrote,
 * just like the types of the package itself.
 */
function inlinedDeclarations(
  targetDir: string,
  internalImportPattern: RegExp,
): Plugin {
  // Resolved files have their real path
  const rootDir = realpathSync(targetPaths.installationRootDir);
  const typesDir = resolvePath(rootDir, 'dist-types');

  return {
    name: 'backstage-inlined-declarations',
    resolveId: {
      // Has to run before the resolver of the declaration plugin
      order: 'pre',
      async handler(source, importer, { kind }) {
        if (!importer || !internalImportPattern.test(source)) {
          return null;
        }
        // Dependencies are installed next to the source and not in dist-types.
        // The declaration plugin also ignores importers that aren't declarations.
        const typesPath = relativePath(typesDir, importer);
        const sourceImporter = typesPath.startsWith('..')
          ? resolvePath(importer, '../index.js')
          : resolvePath(rootDir, typesPath, '../index.js');
        const resolved = await this.resolve(source, sourceImporter, {
          kind,
          skipSelf: true,
        });
        if (!resolved) {
          throw new Error(`Failed to resolve inlined package import ${source}`);
        }
        if (
          resolved.external ||
          /\.d\.[cm]?ts$/.test(resolved.id) ||
          !/\.[cm]?[jt]sx?$/.test(resolved.id)
        ) {
          return resolved;
        }
        const path = resolvePath(
          typesDir,
          relativePath(rootDir, resolved.id).replace(
            /\.([cm]?)[jt]sx?$/,
            '.d.$1ts',
          ),
        );
        await assertDeclarationExists(path, targetDir);
        return path;
      },
    },
  };
}

/**
 * Allows declarations to re-export names that don't exist, as long as they
 * don't end up in the output. This happens when `tsc` strips a declaration that
 * is marked as `@internal`, but not the exports that refer to it. By default
 * Rolldown rejects these even if they are unused.
 */
function unusedMissingExports(): Plugin {
  const missing = new Array<{ file: string; name: string }>();
  const chunks = new Array<RenderedChunk>();

  return {
    name: 'backstage-unused-missing-exports',
    options: options => ({ ...options, shimMissingExports: true }),
    renderChunk(_code, chunk) {
      chunks.push(chunk);
    },
    onLog(_level, { code, exporter, binding }) {
      if (code !== 'SHIMMED_EXPORT' || !exporter || !binding) {
        return true;
      }
      missing.push({ file: exporter, name: binding });
      return false;
    },
    // Missing exports are logged after the output is written
    closeBundle() {
      for (const { file, name } of missing) {
        if (chunks.some(c => c.modules[file]?.renderedExports.includes(name))) {
          this.error(
            `"${name}" is not exported by ${file}. Declarations that are marked as @internal can't be part of the published types`,
          );
        }
      }
    },
  };
}

export interface BuildConfig {
  input: InputOptions;
  outputs: Array<{
    options: OutputOptions;
    /** Skips the output if no source file has one of these extensions */
    onlyForExtensions?: string[];
  }>;
}

export async function makeRolldownConfigs(
  options: BuildOptions,
): Promise<BuildConfig[]> {
  const configs = new Array<BuildConfig>();
  const targetDir = options.targetDir ?? targetPaths.dir;

  let targetPkg = options.packageJson;
  if (!targetPkg) {
    const packagePath = resolvePath(targetDir, 'package.json');
    targetPkg = (await fs.readJson(packagePath)) as BackstagePackageJson;
  }

  const onwarn: WarningHandlerWithDefault = ({ code, message }) => {
    if (code === 'EMPTY_BUNDLE') {
      return; // We don't care about this one
    }
    if (options.logPrefix) {
      console.log(options.logPrefix + message);
    } else {
      console.log(message);
    }
  };

  const distDir = resolvePath(targetDir, 'dist');
  const entryPoints = readEntryPoints(targetPkg, options.role);

  const scriptEntryPoints = entryPoints.filter(e =>
    SCRIPT_EXTS.includes(e.ext),
  );

  const internalImportPattern = buildInternalImportPattern(options);
  const external = (
    source: string,
    importer: string | undefined,
    isResolved: boolean,
  ) => {
    if (source.startsWith('node:')) {
      return true;
    }
    // Syntax helpers are bundled, as the built package doesn't depend on them
    if (source.startsWith('@oxc-project/runtime/')) {
      return false;
    }

    return Boolean(
      importer &&
        !isResolved &&
        !internalImportPattern.test(source) &&
        !isFileImport(source),
    );
  };

  if (options.outputs.has(Output.cjs) || options.outputs.has(Output.esm)) {
    const outputs: BuildConfig['outputs'] = [];
    const mainFields = ['module', 'main'];
    const codeStyle = {
      comments: { legal: true, annotation: true, jsdoc: false },
      generatedCode: { symbols: false },
      polyfillRequire: false,
      // Rolldown removes dead code by default when this is undefined
      minify: options.minify ?? false,
    } satisfies OutputOptions;

    // Avoid using node_modules as a directory name, since it's trimmed from published packages.
    // This can happen when inlining dependencies.
    const rewriteNodeModules = (name: string) =>
      name.replaceAll('node_modules', 'node_modules_dist');

    // For CommonJS we build both CommonJS and ESM output. Each of these outputs
    // can output both .cjs and .mjs files. The files from each of these outputs
    // will overlap, but we trim away files where the format doesn't match the
    // file extensions. That way we are left with a combination of .cjs and .mjs
    // files where the module format in the file matches the file extension.
    // Each output is a full build, so the one that doesn't match the type of the
    // package is skipped if there are no files for it.
    if (options.outputs.has(Output.cjs)) {
      const cjsExt = targetPkg.type === 'module' ? CJS_EXT : CJS_JS_EXT;
      const defaultExt = targetPkg.type === 'module' ? MOD_EXT : CJS_JS_EXT;
      const makeOutputOpts = (format: 'cjs' | 'module'): OutputOptions => ({
        format,
        dir: distDir,
        entryFileNames(chunkInfo) {
          const cleanName = rewriteNodeModules(chunkInfo.name);

          const inputId = chunkInfo.facadeModuleId;
          // Each format has its own copy of virtual modules, such as the
          // runtime and syntax helpers
          if (inputId?.startsWith('\0')) {
            return cleanName + (format === 'module' ? MOD_EXT : cjsExt);
          }
          if (!inputId) {
            return cleanName + defaultExt;
          }

          const inputExt = extname(inputId);
          if (MODULE_EXTS.includes(inputExt)) {
            return cleanName + MOD_EXT;
          }
          if (COMMONJS_EXTS.includes(inputExt)) {
            return cleanName + CJS_EXT;
          }
          return cleanName + defaultExt;
        },
        sourcemap: true,
        preserveModules: true,
        preserveModulesRoot: `${targetDir}/src`,
        exports: 'named',
        strict: true,
        ...codeStyle,
        // Compression rewrites `true` to `!0`, and Node.js then doesn't find
        // all named exports when the output is imported from an ES module
        minify: Boolean(options.minify) && {
          compress: false,
          mangle: true,
          codegen: true,
        },
        plugins: [multiOutputFormat()],
      });

      const cjsOptions = makeOutputOpts('cjs');
      const moduleOptions = makeOutputOpts('module');
      if (targetPkg.type === 'module') {
        outputs.push(
          { options: moduleOptions },
          { options: cjsOptions, onlyForExtensions: COMMONJS_EXTS },
        );
      } else {
        outputs.push(
          { options: cjsOptions },
          { options: moduleOptions, onlyForExtensions: MODULE_EXTS },
        );
      }
    }
    if (options.outputs.has(Output.esm)) {
      outputs.push({
        options: {
          dir: distDir,
          entryFileNames: chunkInfo =>
            `${rewriteNodeModules(chunkInfo.name)}.esm.js`,
          chunkFileNames: `esm/[name]-[hash].esm.js`,
          format: 'module',
          sourcemap: true,
          ...codeStyle,
          preserveModules: true,
          preserveModulesRoot: `${targetDir}/src`,
        },
      });
      // Assume we're building for the browser if ESM output is included
      mainFields.unshift('browser');
    }

    configs.push({
      outputs,
      input: {
        input: Object.fromEntries(
          scriptEntryPoints.map(e => [e.name, resolvePath(targetDir, e.path)]),
        ),
        onwarn,
        makeAbsoluteExternalsRelative: false,
        preserveEntrySignatures: 'strict',
        // All module imports are always marked as external
        external,
        resolve: {
          mainFields,
          extensions: SCRIPT_EXTS,
          // The node platform doesn't apply file mappings in the `browser` field
          aliasFields: options.outputs.has(Output.esm) ? [['browser']] : [],
        },
        moduleTypes: { '.yaml': 'js', '.yml': 'js' },
        // Leaves `require` and `process.env.NODE_ENV` as they are in ESM output,
        // together with `polyfillRequire`. It's up to the app to handle them.
        platform: 'node',
        transform: { target: 'es2024' },
        experimental: { attachDebugInfo: 'none' },
        optimization: { inlineConst: false },
        plugins: [
          preserveRelativeRequires(),
          options.outputs.has(Output.cjs) && commonJsInterop(),
          cssImports({ generateScopedName }),
          forwardFileImports({
            srcDir: resolvePath(targetDir, 'src'),
            exclude: /\.icon\.svg$/,
            include: [
              /\.svg$/,
              /\.png$/,
              /\.gif$/,
              /\.jpg$/,
              /\.jpeg$/,
              /\.webp$/,
              /\.eot$/,
              /\.woff$/,
              /\.woff2$/,
              /\.ttf$/,
              /\.md$/,
            ],
          }),
          // Avoids calling the plugin for every file
          withFilter(yaml() as Plugin, { transform: { id: /\.ya?ml$/i } }),
          cssEntryPoints({ entryPoints, targetDir }),
        ],
      },
    });
  }

  if (options.outputs.has(Output.types)) {
    const input = Object.fromEntries(
      scriptEntryPoints.map(e => [
        e.name,
        targetPaths.resolveInstallationRoot(
          'dist-types',
          relativePath(targetPaths.installationRootDir, targetDir),
          e.path.replace(/\.[jt]sx?$/, '.d.ts'),
        ),
      ]),
    );

    for (const path of Object.values(input)) {
      await assertDeclarationExists(path, targetDir);
    }

    configs.push({
      outputs: [
        {
          options: {
            dir: distDir,
            entryFileNames: `[name].d.ts`,
            chunkFileNames: `types/[name]-[hash].d.ts`,
            format: 'es',
          },
        },
      ],
      input: {
        input,
        external: (source, importer, isResolved) =>
          /\.(?:css|scss|sass|svg|eot|woff|woff2|ttf)$/.test(source) ||
          external(source, importer, isResolved),
        onwarn,
        // Nearly all of the time is always spent in the declaration plugin
        checks: { bundlerTimings: false },
        plugins: [
          inlinedDeclarations(targetDir, internalImportPattern),
          unusedMissingExports(),
          dts({
            dtsOnly: true,
            generator: 'oxc',
            sourcemap: false,
          }),
        ],
      },
    });
  }

  return configs;
}
