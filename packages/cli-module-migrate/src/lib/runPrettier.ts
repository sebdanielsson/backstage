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

import { readFileSync } from 'node:fs';
import { resolve as resolvePath } from 'node:path';
import { runOutput, targetPaths } from '@backstage/cli-common';

// The command isn't necessarily in the PATH, e.g. in a package directory
function findPrettier() {
  try {
    const packageJsonPath = require.resolve('prettier/package.json', {
      paths: [targetPaths.installationRootDir],
    });
    const { bin } = JSON.parse(readFileSync(packageJsonPath, 'utf8'));
    return resolvePath(
      packageJsonPath,
      '..',
      typeof bin === 'string' ? bin : bin.prettier,
    );
  } catch {
    return undefined;
  }
}

/** Formats the files if Prettier is present in the project */
export async function runPrettier(paths: string[]) {
  const prettierPath = paths.length > 0 && findPrettier();
  if (prettierPath) {
    await runOutput([process.execPath, prettierPath, '--write', ...paths]);
  }
}
