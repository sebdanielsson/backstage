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

import {
  entityPresentationApiRef,
  entityRouteRef,
} from '@backstage/plugin-catalog-react';
import { DefaultEntityPresentationApi } from '@backstage/plugin-catalog';
import { catalogApiMock } from '@backstage/plugin-catalog-react/testUtils';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  EntityListComponent,
  EntityListComponentProps,
} from './EntityListComponent';

describe('<EntityListComponent />', () => {
  const render = (props: Partial<EntityListComponentProps>) =>
    renderInTestApp(
      <TestApiProvider
        apis={[
          [
            entityPresentationApiRef,
            DefaultEntityPresentationApi.create({
              catalogApi: catalogApiMock(),
            }),
          ],
        ]}
      >
        <EntityListComponent
          locations={[
            {
              target: 'my-target',
              entities: [
                { kind: 'component', namespace: 'default', name: 'my-entity' },
              ],
            },
          ]}
          locationListItemIcon={target => <i>icon of {target}</i>}
          {...props}
        />
      </TestApiProvider>,
      { mountedRoutes: { '/catalog/:namespace/:kind/:name': entityRouteRef } },
    );

  it('links to the entities', async () => {
    await render({ withLinks: true, firstListItem: <li>first</li> });

    expect(screen.getByText('first')).toBeInTheDocument();
    expect(screen.getByText('icon of my-target')).toBeInTheDocument();
    expect(screen.getByText('Entities: 1')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'my-entity' })).toHaveAttribute(
      'href',
      '/catalog/default/component/my-entity',
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('separates clicking a location from expanding it', async () => {
    const onItemClick = jest.fn();
    await render({ collapsed: true, onItemClick });

    expect(screen.queryByText('my-entity')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'my-target' }));
    expect(screen.getByText('my-entity')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(onItemClick).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: /Entities: 1/ }));
    expect(onItemClick).toHaveBeenCalledTimes(1);
    expect(onItemClick).toHaveBeenCalledWith('my-target');

    await userEvent.click(screen.getByRole('button', { name: 'my-target' }));
    expect(screen.queryByText('my-entity')).not.toBeInTheDocument();
  });
});
