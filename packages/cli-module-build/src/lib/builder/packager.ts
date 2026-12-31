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
import { rolldown } from 'rolldown';
import chalk from 'chalk';
import { extname, resolve as resolvePath } from 'node:path';
import { targetPaths } from '@backstage/cli-common';

import { BuildConfig, makeRolldownConfigs } from './config';
import { BuildOptions, Output } from './types';
import { PackageRoles, runConcurrentTasks } from '@backstage/cli-node';
import { detectPackageManager } from '@backstage/cli-node/alpha';

function formatErrorMessage(error: any) {
  if (!error.errors?.length) {
    return `${error}`;
  }
  return error.errors
    .map(({ code, id, plugin, message, frame }: any) => {
      if (plugin) {
        // Log which plugin is causing errors to make it easier to identify.
        // Some plugins only mention the file and position in the frame.
        const location = frame ? `\n${frame}` : '';
        return `(plugin ${plugin}) ${id ? `${id}: ` : ''}${message}${location}`;
      }
      if (
        code === 'PARSE_ERROR' &&
        id?.endsWith('.js') &&
        message.includes('Unexpected JSX expression')
      ) {
        return `${message}\nJavaScript files with JSX should use a .jsx extension`;
      }
      return message;
    })
    .join('\n');
}

async function rolldownBuild({ input, outputs }: BuildConfig) {
  try {
    const bundle = await rolldown(input);
    try {
      for (const { options, onlyForExtensions } of outputs) {
        // The files are known once the first output is done
        if (
          !onlyForExtensions ||
          (await bundle.watchFiles).some(file =>
            onlyForExtensions.includes(extname(file)),
          )
        ) {
          await bundle.write(options);
        }
      }
    } finally {
      await bundle.close();
    }
  } catch (error) {
    throw new Error(formatErrorMessage(error));
  }
}

export const buildPackage = async (options: BuildOptions) => {
  try {
    const { resolutions } = await fs.readJson(
      targetPaths.resolveWorkspaceRoot('package.json'),
    );
    if (resolutions?.esbuild) {
      const packageManager = await detectPackageManager();
      console.warn(
        chalk.red(
          'Your root package.json contains a "resolutions" entry for "esbuild". This was ' +
            'included in older @backstage/create-app templates in order to work around build ' +
            `issues that have since been fixed. Please remove the entry and run \`${packageManager.getCommandHint(
              ['install'],
            )}\``,
        ),
      );
    }
  } catch {
    /* Errors ignored, this is just a warning */
  }

  const rolldownConfigs = await makeRolldownConfigs(options);

  const targetDir = options.targetDir ?? targetPaths.dir;
  await fs.remove(resolvePath(targetDir, 'dist'));

  const buildTasks = rolldownConfigs.map(rolldownBuild);

  await Promise.all(buildTasks);
};

export const buildPackages = async (options: BuildOptions[]) => {
  if (options.some(opt => !opt.targetDir)) {
    throw new Error('targetDir must be set for all build options');
  }
  const rolldownConfigs = await Promise.all(options.map(makeRolldownConfigs));

  await Promise.all(
    options.map(({ targetDir }) => fs.remove(resolvePath(targetDir!, 'dist'))),
  );

  const buildTasks = rolldownConfigs
    .flat()
    .map(opts => () => rolldownBuild(opts));

  await runConcurrentTasks({
    items: buildTasks,
    worker: async task => task(),
  });
};

export function getOutputsForRole(role: string): Set<Output> {
  const outputs = new Set<Output>();

  for (const output of PackageRoles.getRoleInfo(role).output) {
    if (output === 'cjs') {
      outputs.add(Output.cjs);
    }
    if (output === 'esm') {
      outputs.add(Output.esm);
    }
    if (output === 'types') {
      outputs.add(Output.types);
    }
  }

  return outputs;
}
