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

import { screen } from '@testing-library/react';
import { entityRouteRef } from '@backstage/plugin-catalog-react';
import { renderInTestApp } from '@backstage/test-utils';
import { VisitDisplayProvider } from './Context';
import { VisitList } from './VisitList';

describe('<VisitList/>', () => {
  it('renders with mandatory parameters', async () => {
    const { getByText } = await renderInTestApp(
      <VisitList title="My title" detailType="time-ago" />,
    );
    expect(getByText('My title')).toBeInTheDocument();
  });

  it('renders skeleton when loading is true', async () => {
    const { container } = await renderInTestApp(
      <VisitList title="My title" detailType="time-ago" loading />,
    );
    expect(container.querySelectorAll('li')).toHaveLength(8);
    expect(container.querySelectorAll('.bui-Skeleton')).toHaveLength(16);
  });

  it('renders specified amount of items', async () => {
    const { container } = await renderInTestApp(
      <VisitList
        title="My title"
        detailType="time-ago"
        loading
        numVisitsOpen={1}
        numVisitsTotal={2}
      />,
    );
    expect(container.querySelectorAll('li')).toHaveLength(2);
  });

  it('renders some items hidden', async () => {
    const { container } = await renderInTestApp(
      <VisitList
        title="My title"
        detailType="time-ago"
        loading
        numVisitsOpen={1}
        numVisitsTotal={2}
      />,
    );
    expect(container.querySelectorAll('li')[0]).toBeVisible();
    expect(container.querySelectorAll('li')[1]).not.toBeVisible();
  });

  it('renders all items when not collapsed', async () => {
    const { container } = await renderInTestApp(
      <VisitList
        title="My title"
        detailType="time-ago"
        loading
        collapsed={false}
        numVisitsOpen={1}
        numVisitsTotal={2}
      />,
    );
    expect(container.querySelectorAll('li')[0]).toBeVisible();
    expect(container.querySelectorAll('li')[1]).toBeVisible();
  });

  it('renders visit with time-ago', async () => {
    const { container, getByText } = await renderInTestApp(
      <VisitList
        title="My title"
        detailType="time-ago"
        visits={[
          {
            id: 'explore',
            name: 'Explore Backstage',
            pathname: '/explore',
            hits: 35,
            timestamp: Date.now() - 86400_000,
          },
        ]}
      />,
    );
    expect(container.querySelectorAll('li')).toHaveLength(1);
    expect(getByText('Explore Backstage')).toBeInTheDocument();
    expect(getByText('1 day ago')).toBeInTheDocument();
  });

  it('renders visit with hits', async () => {
    const { container, getByText } = await renderInTestApp(
      <VisitList
        title="My title"
        detailType="hits"
        visits={[
          {
            id: 'explore',
            name: 'Explore Backstage',
            pathname: '/explore',
            hits: 35,
            timestamp: Date.now() - 86400_000,
          },
        ]}
      />,
    );
    expect(container.querySelectorAll('li')).toHaveLength(1);
    expect(getByText('Explore Backstage')).toBeInTheDocument();
    expect(getByText('35 times')).toBeInTheDocument();
  });

  it('renders text warning about few items', async () => {
    const { getByText } = await renderInTestApp(
      <VisitList
        title="My title"
        detailType="hits"
        visits={[
          {
            id: 'explore',
            name: 'Explore Backstage',
            pathname: '/explore',
            hits: 35,
            timestamp: Date.now() - 86400_000,
          },
        ]}
      />,
    );
    expect(
      getByText('The more pages you visit, the more pages will appear here.'),
    ).toBeInTheDocument();
  });

  it('renders text warning about no items', async () => {
    const { getByText } = await renderInTestApp(
      <VisitList title="My title" detailType="hits" visits={[]} />,
    );
    expect(getByText('There are no visits to show yet.')).toBeInTheDocument();
  });

  it('shows the hidden items when expanded, with customized categories', async () => {
    const visits = ['component', 'api', 'user'].map((kind, index) => ({
      id: kind,
      name: kind,
      pathname: `/catalog/default/${kind}/my-${kind}`,
      entityRef: `${kind}:default/my-${kind}`,
      hits: index + 1,
      timestamp: Date.now(),
    }));
    const renderList = (collapsed: boolean) => (
      <VisitDisplayProvider
        getChipColor={visit => (visit.id === 'api' ? 'red' : 'blue')}
        getLabel={visit => `label-${visit.id}`}
      >
        <VisitList
          detailType="hits"
          visits={visits}
          numVisitsOpen={1}
          numVisitsTotal={2}
          collapsed={collapsed}
        />
      </VisitDisplayProvider>
    );
    const { rerender } = await renderInTestApp(renderList(true), {
      mountedRoutes: { '/catalog/:namespace/:kind/:name': entityRouteRef },
    });

    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'my-component' })).toHaveAttribute(
      'href',
      '/catalog/default/component/my-component',
    );
    expect(screen.getByText('label-component')).toHaveStyle({
      background: 'blue',
    });
    expect(screen.getByText('label-api')).not.toBeVisible();

    rerender(renderList(false));

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('label-api')).toBeVisible();
    expect(screen.getByText('label-api')).toHaveStyle({ background: 'red' });
    expect(screen.queryByText('label-user')).not.toBeInTheDocument();
  });
});
