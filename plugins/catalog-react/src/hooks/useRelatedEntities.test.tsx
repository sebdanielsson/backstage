/*
 * Copyright 2023 The Backstage Authors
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

import { Entity } from '@backstage/catalog-model';
import { TestApiProvider } from '@backstage/test-utils';
import { renderHook, waitFor } from '@testing-library/react';
import { ComponentType, PropsWithChildren } from 'react';
import { catalogApiRef } from '../api';
import { useRelatedEntities } from './useRelatedEntities';
import { catalogApiMock } from '../testUtils';

describe('useRelatedEntities', () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  const entity: Entity = {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: { name: 'test' },
    relations: [
      {
        type: 'ownedBy',
        targetRef: 'group:default/the-owners-1',
      },
      {
        type: 'ownedBy',
        targetRef: 'group:default/the-owners-2',
      },
      {
        type: 'partOf',
        targetRef: 'component:default/larger-thing',
      },
    ],
  };

  const catalogApi = catalogApiMock.mock();

  const wrapper: ComponentType<PropsWithChildren<{}>> = ({ children }) => {
    return (
      <TestApiProvider apis={[[catalogApiRef, catalogApi]]}>
        {children}
      </TestApiProvider>
    );
  };

  it('filters and requests entities', async () => {
    catalogApi.getEntitiesByRefs.mockResolvedValueOnce({
      items: [entity, undefined], // one of them doesn't exist
    });

    const rendered = renderHook(
      () => useRelatedEntities(entity, { type: 'ownedby', kind: 'grOUP' }),
      { wrapper },
    );

    expect(rendered.result.current).toEqual({ loading: true });

    await waitFor(() => {
      expect(rendered.result.current.loading).toBe(false);
    });

    expect(catalogApi.getEntitiesByRefs).toHaveBeenCalledWith({
      entityRefs: ['group:default/the-owners-1', 'group:default/the-owners-2'],
    });

    expect(rendered.result.current).toEqual({
      loading: false,
      entities: [entity], // filtered out the null
    });
  });

  it('shares one request between components and skips entities without relations', async () => {
    catalogApi.getEntitiesByRefs.mockResolvedValue({ items: [entity] });

    const rendered = renderHook(
      () => [
        useRelatedEntities(entity, { type: 'partOf' }),
        useRelatedEntities(entity, { kind: 'component' }),
        useRelatedEntities({ ...entity, relations: [] }, {}),
      ],
      { wrapper },
    );

    expect(rendered.result.current[2]).toEqual({
      entities: [],
      loading: false,
    });
    await waitFor(() => {
      expect(rendered.result.current[0].loading).toBe(false);
    });
    expect(rendered.result.current[0].entities).toEqual([entity]);
    expect(rendered.result.current[1].entities).toEqual([entity]);
    expect(catalogApi.getEntitiesByRefs).toHaveBeenCalledTimes(1);
    expect(catalogApi.getEntitiesByRefs).toHaveBeenCalledWith({
      entityRefs: ['component:default/larger-thing'],
    });
  });
});
