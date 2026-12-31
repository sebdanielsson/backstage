/*
 * Copyright 2022 The Backstage Authors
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

import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { stringifyEntityRef } from '@backstage/catalog-model';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import {
  catalogApiRef,
  starredEntitiesApiRef,
  MockStarredEntitiesApi,
  entityRouteRef,
} from '@backstage/plugin-catalog-react';
import { catalogApiMock } from '@backstage/plugin-catalog-react/testUtils';
import { Content } from './Content';

const entities = [
  {
    apiVersion: '1',
    kind: 'Component',
    metadata: {
      name: 'mock-starred-entity',
    },
  },
  {
    apiVersion: '1',
    kind: 'Component',
    metadata: {
      name: 'mock-starred-entity-2',
      title: 'Mock Starred Entity 2!',
    },
  },
];

describe('StarredEntitiesContent', () => {
  it('should render list of starred entities', async () => {
    const mockedApi = new MockStarredEntitiesApi();
    mockedApi.toggleStarred('component:default/mock-starred-entity');
    mockedApi.toggleStarred('component:default/mock-starred-entity-2');
    mockedApi.toggleStarred('component:default/mock-starred-entity-3');

    const mockCatalogApi = catalogApiMock.mock({
      getEntitiesByRefs: jest.fn().mockImplementation(async ({ fields }) => {
        const expectedFields = [
          'kind',
          'metadata.namespace',
          'metadata.name',
          'spec.type',
          'metadata.title',
          'spec.profile.displayName',
        ];
        expectedFields.forEach(field => {
          expect(fields).toContain(field);
        });
        return {
          items: entities,
        };
      }),
    });

    const { getByText, queryByText } = await renderInTestApp(
      <TestApiProvider
        apis={[
          [catalogApiRef, mockCatalogApi],
          [starredEntitiesApiRef, mockedApi],
        ]}
      >
        <Content />
      </TestApiProvider>,
      {
        mountedRoutes: {
          '/catalog/:namespace/:kind/:name': entityRouteRef,
        },
      },
    );

    expect(getByText('mock-starred-entity')).toBeInTheDocument();
    expect(getByText('Mock Starred Entity 2!')).toBeInTheDocument();
    expect(queryByText('mock-starred-entity-3')).not.toBeInTheDocument();
    expect(getByText('mock-starred-entity').closest('a')).toHaveAttribute(
      'href',
      '/catalog/default/component/mock-starred-entity',
    );
    expect(getByText('Mock Starred Entity 2!').closest('a')).toHaveAttribute(
      'href',
      '/catalog/default/component/mock-starred-entity-2',
    );
  });

  it('should display call to action message if no entities are starred', async () => {
    const mockedApi = new MockStarredEntitiesApi();

    const mockCatalogApi = catalogApiMock.mock({
      getEntitiesByRefs: jest
        .fn()
        .mockImplementation(async () => ({ items: entities })),
    });

    const { getByText } = await renderInTestApp(
      <TestApiProvider
        apis={[
          [catalogApiRef, mockCatalogApi],
          [starredEntitiesApiRef, mockedApi],
        ]}
      >
        <Content />
      </TestApiProvider>,
      {
        mountedRoutes: {
          '/catalog/:namespace/:kind/:name': entityRouteRef,
        },
      },
    );

    expect(
      getByText('Click the star beside an entity name to add it to this list!'),
    ).toBeInTheDocument();
  });

  it('should display user provided message if no entities are starred', async () => {
    const mockedApi = new MockStarredEntitiesApi();

    const mockCatalogApi = catalogApiMock.mock({
      getEntitiesByRefs: jest
        .fn()
        .mockImplementation(async () => ({ items: entities })),
    });

    const { getByText } = await renderInTestApp(
      <TestApiProvider
        apis={[
          [catalogApiRef, mockCatalogApi],
          [starredEntitiesApiRef, mockedApi],
        ]}
      >
        <Content noStarredEntitiesMessage="foo" />
      </TestApiProvider>,
      {
        mountedRoutes: {
          '/catalog/:namespace/:kind/:name': entityRouteRef,
        },
      },
    );

    expect(getByText('foo')).toBeInTheDocument();
  });

  it('should group entities by kind and keep the selected kind when an entity is removed', async () => {
    const user = userEvent.setup();
    const starredEntitiesApi = new MockStarredEntitiesApi();
    const groupedEntities = [
      {
        apiVersion: '1',
        kind: 'Component',
        metadata: { name: 'my-component' },
      },
      { apiVersion: '1', kind: 'API', metadata: { name: 'my-api-1' } },
      { apiVersion: '1', kind: 'API', metadata: { name: 'my-api-2' } },
    ];
    groupedEntities.forEach(entity =>
      starredEntitiesApi.toggleStarred(stringifyEntityRef(entity)),
    );

    await renderInTestApp(
      <TestApiProvider
        apis={[
          [catalogApiRef, catalogApiMock({ entities: groupedEntities })],
          [starredEntitiesApiRef, starredEntitiesApi],
        ]}
      >
        <Content groupByKind />
      </TestApiProvider>,
      {
        mountedRoutes: {
          '/catalog/:namespace/:kind/:name': entityRouteRef,
        },
      },
    );

    expect(
      await screen.findByRole('tab', { name: 'Component', selected: true }),
    ).toBeInTheDocument();
    expect(screen.getByText('my-component')).toBeInTheDocument();
    expect(screen.queryByText('my-api-1')).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'API' }));
    expect(await screen.findByText('my-api-1')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.queryByText('my-component')).not.toBeInTheDocument();

    starredEntitiesApi.toggleStarred('api:default/my-api-1');
    await waitFor(() =>
      expect(screen.queryByText('my-api-1')).not.toBeInTheDocument(),
    );
    expect(await screen.findByText('my-api-2')).toBeInTheDocument();
    expect(
      screen.getByRole('tab', { name: 'API', selected: true }),
    ).toBeInTheDocument();

    starredEntitiesApi.toggleStarred('api:default/my-api-2');
    expect(await screen.findByText('my-component')).toBeInTheDocument();
    expect(
      screen.getByRole('tab', { name: 'Component', selected: true }),
    ).toBeInTheDocument();
  });
});
