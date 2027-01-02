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

import { cli } from 'cleye';
import fs from 'node:fs/promises';
import {
  dirname,
  relative as relativePath,
  resolve as resolvePath,
} from 'node:path';
import { PackageGraph } from '@backstage/cli-node';
import { targetPaths } from '@backstage/cli-common';
import type { CliCommandContext } from '@backstage/cli-node';
import { runPrettier } from '../lib/runPrettier';

const DOCS_URL =
  'https://backstage.io/docs/tooling/cli/build-system#migrate-to-flat-config';

const ESLINTRC_FILE = /^\.eslintrc(\.(js|cjs|json|ya?ml))?$/;
const FLAT_CONFIG_FILE = /^eslint\.config\.[cm]?js$/;

// The current path of the .eslintrc factory, and the one it was moved from
const ESLINTRC_FACTORY =
  /@backstage\/(cli-module-eslint\/config\/factory|cli\/config\/eslint-factory)(?=(\.js)?['"])/g;
const FLAT_FACTORY = '@backstage/cli-module-eslint/config/flat-factory';

async function findNestedConfigs(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const configs = await Promise.all(
    entries
      .filter(
        e => e.isDirectory() && !['node_modules', 'dist'].includes(e.name),
      )
      .map(async e => {
        const subDir = resolvePath(dir, e.name);
        const files = await fs.readdir(subDir);
        const packageJsonPath = resolvePath(subDir, 'package.json');
        return [
          ...files
            .filter(f => ESLINTRC_FILE.test(f))
            .map(f => resolvePath(subDir, f)),
          ...((await hasField(packageJsonPath, 'eslintConfig'))
            ? [packageJsonPath]
            : []),
          ...(await findNestedConfigs(subDir)),
        ];
      }),
  );
  return configs.flat();
}

// The default configuration in the project root only marks it as the root
function hasSettings(configPath: string) {
  if (!/\.(c?js|json)$/.test(configPath)) {
    return true;
  }
  try {
    return Object.keys(require(configPath)).some(key => key !== 'root');
  } catch {
    return true;
  }
}

async function hasField(packageJsonPath: string, field: string) {
  try {
    const content = await fs.readFile(packageJsonPath, 'utf8');
    return JSON.parse(content)[field] !== undefined;
  } catch {
    // Missing, or a template that isn't valid JSON
    return false;
  }
}

// Finds the configs with settings that apply to all packages below them
async function findParentConfigs(packageDir: string): Promise<string[]> {
  const configs = new Array<string>();
  let dir = packageDir;
  while (dir !== targetPaths.workspaceRootDir && dir !== dirname(dir)) {
    dir = dirname(dir);
    const file = (await fs.readdir(dir)).find(f => ESLINTRC_FILE.test(f));
    const packageJsonPath = resolvePath(dir, 'package.json');
    if (file) {
      if (hasSettings(resolvePath(dir, file))) {
        configs.push(resolvePath(dir, file));
      }
    } else if (await hasField(packageJsonPath, 'eslintConfig')) {
      configs.push(packageJsonPath);
    }
  }
  return configs;
}

async function readIgnorePatterns(packageDir: string): Promise<string[]> {
  const files = await fs.readdir(packageDir);
  if (!files.includes('.eslintignore')) {
    if (
      await hasField(resolvePath(packageDir, 'package.json'), 'eslintIgnore')
    ) {
      throw new Error(
        'eslintIgnore in package.json has to be moved to the ignorePatterns option by hand',
      );
    }
    return [];
  }
  const ignorePath = resolvePath(packageDir, '.eslintignore');
  const content = await fs.readFile(ignorePath, 'utf8');
  return content
    .split(/\r?\n/)
    .filter(line => line.trim() && !line.startsWith('#'));
}

function addIgnorePatterns(config: string, patterns: string[]): string {
  const option = `ignorePatterns: ${JSON.stringify(patterns)}`;
  const withOption = config.replace(
    /(flat-factory(?:\.js)?['"]\s*\)\(\s*__dirname)\s*(?:,\s*)?(\)|\{)/,
    (_, call, next) =>
      next === ')' ? `${call}, { ${option} })` : `${call}, { ${option},`,
  );
  if (
    withOption === config ||
    /ignorePatterns|\.\.\.|flat-factory[^]*flat-factory/.test(config)
  ) {
    throw new Error(
      'the patterns in .eslintignore have to be moved to the ignorePatterns option by hand',
    );
  }
  return withOption;
}

// Flat config fails on rules from plugins that it doesn't include, such as the
// ones that only the configuration in the project root adds
function findMissingPlugins(
  config: Array<{ plugins?: object; rules?: Record<string, unknown> }>,
): string[] {
  const plugins = new Set(config.flatMap(c => Object.keys(c.plugins ?? {})));
  const used = config.flatMap(c =>
    Object.entries(c.rules ?? {})
      .filter(([rule, value]) => {
        const severity = Array.isArray(value) ? value[0] : value;
        return rule.includes('/') && severity !== 'off' && severity !== 0;
      })
      .map(([rule]) => rule.slice(0, rule.lastIndexOf('/'))),
  );
  return [...new Set(used)].filter(plugin => !plugins.has(plugin));
}

function loadConfig(flatConfigPath: string) {
  try {
    return require(flatConfigPath);
  } catch (error) {
    throw new Error(
      `.eslintrc.js doesn't work with the flat config factory: ${
        (error as Error).message
      }`,
    );
  }
}

async function migratePackage(packageDir: string): Promise<string> {
  const eslintrcPath = resolvePath(packageDir, '.eslintrc.js');
  const flatConfigPath = resolvePath(packageDir, 'eslint.config.js');

  const files = await fs.readdir(packageDir);
  if (files.some(f => FLAT_CONFIG_FILE.test(f))) {
    throw new Error('it already has a flat config');
  }
  if (!files.includes('.eslintrc.js')) {
    throw new Error('missing .eslintrc.js');
  }

  // Keep the code of the config as it is, and only switch the factory
  const eslintrc = await fs.readFile(eslintrcPath, 'utf8');
  let flatConfig = eslintrc.replace(ESLINTRC_FACTORY, FLAT_FACTORY);
  if (flatConfig === eslintrc) {
    throw new Error('.eslintrc.js does not use the config factory');
  }

  const nestedConfigs = await findNestedConfigs(packageDir);
  if (nestedConfigs.length > 0) {
    throw new Error(
      `flat config doesn't read ${nestedConfigs
        .map(path => relativePath(packageDir, path))
        .join(', ')}`,
    );
  }

  const ignorePatterns = await readIgnorePatterns(packageDir);
  if (ignorePatterns.length > 0) {
    flatConfig = addIgnorePatterns(flatConfig, ignorePatterns);
  }

  // The factory rejects the options that it doesn't support. Configs that
  // change what the factory returns end up as something else than an array of
  // config objects.
  await fs.writeFile(flatConfigPath, flatConfig);
  try {
    const config = loadConfig(flatConfigPath);
    if (
      !Array.isArray(config) ||
      Object.keys(config).length !== config.length
    ) {
      throw new Error('.eslintrc.js changes the config from the factory');
    }
    const missingPlugins = findMissingPlugins(config);
    if (missingPlugins.length > 0) {
      throw new Error(
        `it has rules from plugins that have to be added to the flat config: ${missingPlugins.join(
          ', ',
        )}`,
      );
    }
  } catch (error) {
    await fs.rm(flatConfigPath);
    throw error;
  }

  await fs.rm(eslintrcPath);
  await fs.rm(resolvePath(packageDir, '.eslintignore'), { force: true });
  return flatConfigPath;
}

export default async ({ args, info }: CliCommandContext) => {
  cli({ name: info.usage, booleanFlagNegation: true }, undefined, args);
  const packages = await PackageGraph.listTargetPackages();

  const configPaths = new Array<string>();
  const parentConfigs = new Set<string>();
  for (const { dir, packageJson } of packages) {
    try {
      configPaths.push(await migratePackage(dir));
    } catch (error) {
      const [reason] = (error as Error).message.split('\n');
      console.log(`Skipping ${packageJson.name}, ${reason}`);
      continue;
    }
    for (const config of await findParentConfigs(dir)) {
      parentConfigs.add(relativePath(targetPaths.workspaceRootDir, config));
    }
  }

  if (configPaths.length === 0) {
    return;
  }
  console.log(`Migrated ${configPaths.length} package(s) to flat config`);
  if (parentConfigs.size > 0) {
    console.log(
      `The migrated packages no longer use the settings in ${[
        ...parentConfigs,
      ].join(', ')}, move them to the config of each package`,
    );
  }
  console.log(
    `If you run eslint from the project root, for example with lint-staged or in an editor, it needs changes to find the new configs. See ${DOCS_URL}`,
  );

  await runPrettier(configPaths);
};
