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

import { TestRouter } from '../../../testUtils/TestRouter';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import type { PropsWithChildren } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { BUIProvider } from '../../../provider/BUIProvider';
import { Cell } from './Cell';
import { Table } from './Table';
import { useTable } from '../hooks/useTable';
import type { ColumnConfig } from '../types';

const routerFuture = {
  v7_startTransition: true,
  v7_relativeSplatPath: true,
} as const;

function LocationStatus() {
  return <span role="status">{useLocation().pathname}</span>;
}

function RouterFixture({ children }: PropsWithChildren) {
  return (
    <TestRouter
      basename="/app"
      initialEntries={['/app/catalog/entity/docs']}
      future={routerFuture}
    >
      <BUIProvider>
        <Routes>
          <Route path="catalog/entity/docs/*" element={children} />
        </Routes>
        <LocationStatus />
      </BUIProvider>
    </TestRouter>
  );
}

const paginationItems = Array.from({ length: 25 }, (_, id) => ({
  id,
  name: `Item ${id}`,
}));
const paginationColumns: ColumnConfig<(typeof paginationItems)[number]>[] = [
  {
    id: 'name',
    label: 'Name',
    isRowHeader: true,
    cell: item => <Cell>{item.name}</Cell>,
  },
];

function PaginationFixture({
  showFirstLastButtons,
}: {
  showFirstLastButtons?: boolean;
}) {
  const { tableProps } = useTable({
    mode: 'complete',
    data: paginationItems,
    paginationOptions: { pageSize: 10, showFirstLastButtons },
  });

  return <Table columnConfig={paginationColumns} {...tableProps} />;
}

describe('Table pagination', () => {
  it('shows first and last controls only when enabled', () => {
    const { rerender } = render(<PaginationFixture />);
    expect(
      screen.queryByRole('button', { name: 'First table page' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Last table page' }),
    ).not.toBeInTheDocument();
    rerender(<PaginationFixture showFirstLastButtons />);

    const firstPage = screen.getByRole('button', { name: 'First table page' });
    const lastPage = screen.getByRole('button', { name: 'Last table page' });
    expect(firstPage).toBeDisabled();
    expect(lastPage).toBeEnabled();

    fireEvent.click(lastPage);
    expect(screen.getByText('21 - 25 of 25')).toBeInTheDocument();
    expect(firstPage).toBeEnabled();
    expect(lastPage).toBeDisabled();

    fireEvent.click(firstPage);
    expect(screen.getByText('1 - 10 of 25')).toBeInTheDocument();
  });
});

describe('Table rowConfig navigation', () => {
  it('passes a relative getHref result to Row as an ordinary internal action', () => {
    const onClick = jest.fn();
    render(
      <RouterFixture>
        <Table
          columnConfig={[
            {
              id: 'name',
              label: 'Name',
              isRowHeader: true,
              cell: item => <Cell>{item.name}</Cell>,
            },
          ]}
          data={[{ id: 'child', name: 'Child' }]}
          pagination={{ type: 'none' }}
          rowConfig={{
            getHref: item => item.id,
            onClick,
          }}
        />
      </RouterFixture>,
    );

    const row = screen.getByRole('row', { name: 'Child' });
    expect(row).toHaveAttribute('data-href', '/app/catalog/entity/docs/child');
    fireEvent.click(row);
    expect(screen.getByRole('status')).toHaveTextContent(
      '/catalog/entity/docs/child',
    );
    expect(onClick).toHaveBeenCalledWith({ id: 'child', name: 'Child' });
  });
});

describe('Table rowConfig details', () => {
  const items = [
    { id: 'a', name: 'First' },
    { id: 'b', name: 'Second' },
  ];
  const columns: ColumnConfig<(typeof items)[number]>[] = [
    {
      id: 'name',
      label: 'Name',
      isRowHeader: true,
      cell: item => <Cell>{item.name}</Cell>,
    },
    { id: 'id', label: 'ID', cell: item => <Cell>{item.id}</Cell> },
  ];
  const renderedDetails = jest.fn();

  function Details({ name }: { name: string }) {
    renderedDetails(name);
    return <button type="button">Retry {name}</button>;
  }

  function DetailsFixture({ selectable }: { selectable?: boolean }) {
    const [selected, setSelected] = useState<'all' | Iterable<string | number>>(
      [],
    );
    return (
      <>
        <Table
          columnConfig={columns}
          data={items}
          pagination={{ type: 'none' }}
          rowConfig={{ renderDetails: item => <Details name={item.name} /> }}
          selection={
            selectable
              ? {
                  mode: 'multiple',
                  behavior: 'toggle',
                  selected,
                  onSelectionChange: setSelected,
                }
              : undefined
          }
        />
        <output>{selected === 'all' ? 'all' : [...selected].join()}</output>
      </>
    );
  }

  beforeEach(() => jest.clearAllMocks());

  it('shows and hides the details of a row', async () => {
    render(<DetailsFixture />);

    expect(screen.getAllByRole('row')).toHaveLength(3);
    expect(renderedDetails).not.toHaveBeenCalled();

    const row = screen.getByRole('row', { name: 'First' });
    expect(row).toHaveAttribute('aria-expanded', 'false');

    const toggle = within(row).getByRole('button', { name: /Expand.*First/ });
    await userEvent.click(toggle);

    expect(row).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveAccessibleName(/Collapse.*First/);
    const details = screen.getByRole('button', { name: 'Retry First' });
    expect(details.closest('td')).toHaveAttribute('colspan', '3');
    expect(
      screen.queryByRole('button', { name: 'Retry Second' }),
    ).not.toBeInTheDocument();
    expect(renderedDetails).not.toHaveBeenCalledWith('Second');

    await userEvent.click(toggle);
    expect(details).not.toBeInTheDocument();
  });

  it('leaves out the button for rows without details', () => {
    render(
      <Table
        columnConfig={columns}
        data={items}
        pagination={{ type: 'none' }}
        rowConfig={{
          renderDetails: item =>
            item.name === 'First' && <Details name={item.name} />,
        }}
      />,
    );

    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('row', { name: 'First' })).toHaveAttribute(
      'aria-expanded',
    );
    expect(screen.getByRole('row', { name: 'Second' })).not.toHaveAttribute(
      'aria-expanded',
    );
  });

  it('disables the button in disabled rows', async () => {
    render(
      <Table
        columnConfig={columns}
        data={items}
        pagination={{ type: 'none' }}
        rowConfig={{
          getIsDisabled: item => item.name === 'First',
          renderDetails: item => <Details name={item.name} />,
        }}
      />,
    );

    const toggle = screen.getByRole('button', { name: /Expand.*First/ });
    expect(toggle).toBeDisabled();
    await userEvent.click(toggle);
    expect(renderedDetails).not.toHaveBeenCalled();
    expect(
      screen.getByRole('button', { name: /Expand.*Second/ }),
    ).toBeEnabled();
  });

  it('can be used with the keyboard', async () => {
    render(<DetailsFixture />);

    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    expect(
      screen.getByRole('button', { name: 'Retry First' }),
    ).toBeInTheDocument();

    await userEvent.keyboard('{ArrowDown}{ArrowRight}');
    expect(screen.getByRole('button', { name: 'Retry First' })).toHaveFocus();
  });

  it('leaves the details out of the selection', async () => {
    render(<DetailsFixture selectable />);

    await userEvent.click(
      within(screen.getByRole('row', { name: 'First' })).getByRole('button'),
    );
    expect(
      screen.getByRole('button', { name: 'Retry First' }).closest('td'),
    ).toHaveAttribute('colspan', '4');

    for (const box of screen.getAllByRole('checkbox', { name: /Select row/ })) {
      await userEvent.click(box);
    }
    expect(screen.getByRole('status')).toHaveTextContent('a,b');
    expect(screen.getByRole('checkbox', { name: 'Select all' })).toBeChecked();
  });
});
