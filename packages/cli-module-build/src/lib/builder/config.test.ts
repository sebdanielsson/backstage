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

import { BackstagePackageJson } from '@backstage/cli-node';
import { ExternalOption } from 'rolldown';
import { makeRolldownConfigs } from './config';
import { Output } from './types';

describe('makeRolldownConfigs', () => {
  it('should mark external modules correctly', async () => {
    const importerPath = '/some/path.ts'; // when specified we don't care about the path

    const [{ input }] = await makeRolldownConfigs({
      outputs: new Set([Output.cjs]),
      packageJson: {
        name: 'test',
        version: '0.0.0',
        main: './src/index.ts',
      },
      workspacePackages: [],
    });
    const external = input.external as Exclude<
      ExternalOption,
      string | RegExp | (string | RegExp)[]
    >;

    expect(external('foo', importerPath, false)).toBe(true);
    expect(external('./foo', importerPath, false)).toBe(false);
    expect(external('/foo', importerPath, false)).toBe(false);
    expect(external('.\\foo', importerPath, false)).toBe(false);
    expect(external('c:\\foo', importerPath, false)).toBe(false);
    expect(external('@foo/bar', importerPath, false)).toBe(true);
    expect(external('../foo', importerPath, false)).toBe(false);

    // Modules without an importer are entry points, i.e. not external
    expect(external('foo', undefined, false)).toBe(false);
    expect(external('./foo', undefined, false)).toBe(false);
    expect(external('/foo', undefined, false)).toBe(false);
    expect(external('.\\foo', undefined, false)).toBe(false);
    expect(external('c:\\foo', undefined, false)).toBe(false);
    expect(external('@foo/bar', undefined, false)).toBe(false);
    expect(external('../foo', undefined, false)).toBe(false);

    // After modules have been resolved they're never marked as external
    expect(external('foo', importerPath, true)).toBe(false);
    expect(external('./foo', importerPath, true)).toBe(false);
    expect(external('/foo', importerPath, true)).toBe(false);
    expect(external('.\\foo', importerPath, true)).toBe(false);
    expect(external('c:\\foo', importerPath, true)).toBe(false);
    expect(external('@foo/bar', importerPath, true)).toBe(false);
    expect(external('../foo', importerPath, true)).toBe(false);

    // Node.js built-ins remain external after resolution
    expect(external('node:stream', importerPath, true)).toBe(true);
  });

  it('only builds the other module format if there are files for it', async () => {
    const getOutputs = async (type?: 'module') => {
      const [{ outputs }] = await makeRolldownConfigs({
        outputs: new Set([Output.cjs, Output.esm]),
        packageJson: {
          name: 'test',
          version: '0.0.0',
          type,
          main: './src/index.ts',
        } as BackstagePackageJson,
        workspacePackages: [],
      });
      return outputs.map(o => [o.options.format, o.onlyForExtensions]);
    };

    await expect(getOutputs()).resolves.toEqual([
      ['cjs', undefined],
      ['module', ['.mjs', '.mts']],
      ['module', undefined],
    ]);
    await expect(getOutputs('module')).resolves.toEqual([
      ['module', undefined],
      ['cjs', ['.cjs', '.cts']],
      ['module', undefined],
    ]);
  });
});
