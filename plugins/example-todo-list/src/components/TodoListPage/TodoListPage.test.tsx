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

import {
  mockApis,
  MockFetchApi,
  renderInTestApp,
  TestApiProvider,
} from '@backstage/test-utils';
import { discoveryApiRef, fetchApiRef } from '@backstage/core-plugin-api';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TodoListPage } from './TodoListPage';

describe('TodoListPage', () => {
  it('lists, adds and edits todos', async () => {
    const todos = [
      { id: '1', title: 'Buy milk', author: 'user:default/a', timestamp: 0 },
    ];
    const baseImplementation = jest.fn(async (_url: any, init?: any) => {
      const body = init?.body && JSON.parse(init.body);
      if (init?.method === 'POST') {
        todos.push({
          ...body,
          id: '2',
          author: 'user:default/b',
          timestamp: 0,
        });
      } else if (init?.method === 'PUT') {
        todos.find(({ id }) => id === body.id)!.title = body.title;
      }
      return new Response(JSON.stringify(todos));
    });

    await renderInTestApp(
      <TestApiProvider
        apis={[
          [discoveryApiRef, mockApis.discovery()],
          [fetchApiRef, new MockFetchApi({ baseImplementation })],
        ]}
      >
        <TodoListPage />
      </TestApiProvider>,
    );

    expect(
      await screen.findByRole('rowheader', { name: 'Buy milk' }),
    ).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Add todo'), 'Walk the dog');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));

    const row = await screen.findByRole('row', { name: /Walk the dog/ });
    await userEvent.click(within(row).getByRole('button', { name: 'Edit' }));

    const input = await screen.findByLabelText('Title');
    expect(input).toHaveValue('Walk the dog');
    await userEvent.clear(input);
    await userEvent.type(input, 'Walk the cat');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByRole('rowheader', { name: 'Walk the cat' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Walk the dog')).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const getTitles = () =>
      screen.getAllByRole('rowheader').map(({ textContent }) => textContent);
    expect(getTitles()).toEqual(['Buy milk', 'Walk the cat']);
    await userEvent.click(screen.getByRole('columnheader', { name: 'Title' }));
    await userEvent.click(screen.getByRole('columnheader', { name: 'Title' }));
    expect(getTitles()).toEqual(['Walk the cat', 'Buy milk']);
  });
});
