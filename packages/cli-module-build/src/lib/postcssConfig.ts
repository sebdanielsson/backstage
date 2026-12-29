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

import postcssLoadConfig from 'postcss-load-config';
import fs from 'fs-extra';
import { basename, dirname, extname, join as joinPath } from 'node:path';

export type PostcssConfig = Pick<
  postcssLoadConfig.Result,
  'plugins' | 'options'
> & {
  /** The path of the config file, if one was found. */
  configFile?: string;
};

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

const CONFIG_FILE_PATTERN =
  /^(?:\.postcssrc(?:\.(?:json|ya?ml|[cm]?[jt]s))?|postcss\.config\.[cm]?[jt]s)$/;

// Finds the config file that failed to load, since the error doesn't name it
async function findConfigFile(dir: string): Promise<string | undefined> {
  const names = await fs.readdir(dir);
  const name = names.find(n => CONFIG_FILE_PATTERN.test(n));
  if (name) {
    return joinPath(dir, name);
  }
  const parent = dirname(dir);
  return parent === dir ? undefined : findConfigFile(parent);
}

/**
 * Loads the PostCSS config file in the directory of a CSS file or above it.
 * Without a config file, there are no plugins or options.
 *
 * Config functions get `env` as the environment, which defaults to
 * `NODE_ENV`. Without either, postcss-load-config sets `NODE_ENV` to
 * `development` for the whole process.
 *
 * Errors have the path of the config file as `file`.
 */
export async function loadPostcssConfig(
  file: string,
  env?: string,
): Promise<PostcssConfig> {
  // The same context that rollup-plugin-postcss gave config functions, which
  // can depend on the file
  const ctx: postcssLoadConfig.ConfigContext & {
    file: { extname: string; dirname: string; basename: string };
    options: {};
  } = {
    ...(env ? { env } : {}),
    file: {
      extname: extname(file),
      dirname: dirname(file),
      basename: basename(file),
    },
    options: {},
  };
  const dir = dirname(file);
  let configFile: string | undefined;
  try {
    const result = await postcssLoadConfig(ctx, dir, {
      transform: found => {
        if (found) {
          configFile = found.filepath;
          // The config is loaded again for each file. ES modules are imported
          // anew each time, but CommonJS ones come from the module cache, which
          // would keep edits from applying until the process restarts. This
          // runs before the plugins are loaded, so that a config that fails is
          // also loaded again. The cache uses the real path of the file.
          delete require.cache[require.resolve(found.filepath)];
        }
        return copyFunctionConfigs(found);
      },
    });
    return {
      plugins: result.plugins,
      options: result.options,
      configFile: result.file,
    };
  } catch (error) {
    if (error?.message?.includes('No PostCSS Config found')) {
      return { plugins: [], options: {} };
    }
    if (error && typeof error === 'object') {
      error.file ??= configFile ?? (await findConfigFile(dir));
    }
    throw error;
  }
}
