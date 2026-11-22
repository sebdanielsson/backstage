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

import { CATALOG_FILTER_EXISTS } from '@backstage/catalog-client';
import { hashKey } from '@tanstack/react-query';
import { catalogQueryKeys } from './catalogQueryKeys';

describe('catalogQueryKeys', () => {
  it('creates distinct keys for requests that differ only in symbols', () => {
    const withExists = catalogQueryKeys.getEntities({
      filter: { kind: 'component', 'spec.type': CATALOG_FILTER_EXISTS },
    });
    const withoutExists = catalogQueryKeys.getEntities({
      filter: { kind: 'component' },
    });

    expect(withExists).toEqual([
      'catalog',
      'getEntities',
      {
        filter: {
          kind: 'component',
          'spec.type': { $symbol: CATALOG_FILTER_EXISTS.description },
        },
      },
    ]);
    expect(hashKey(withExists)).not.toBe(hashKey(withoutExists));
    expect(hashKey(catalogQueryKeys.getEntities())).toBe(
      hashKey(catalogQueryKeys.getEntities({})),
    );
    expect(catalogQueryKeys.getEntityByRef('component:default/a')).toEqual([
      ...catalogQueryKeys.all,
      'getEntityByRef',
      'component:default/a',
    ]);
  });
});
