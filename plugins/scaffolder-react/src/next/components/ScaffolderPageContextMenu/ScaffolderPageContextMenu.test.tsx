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

import { permissionApiRef } from '@backstage/plugin-permission-react';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import {
  mockApis,
  renderInTestApp,
  TestApiProvider,
} from '@backstage/test-utils';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SWRConfig } from 'swr';
import {
  ScaffolderPageContextMenu,
  ScaffolderPageContextMenuProps,
} from './ScaffolderPageContextMenu';

describe('<ScaffolderPageContextMenu />', () => {
  const render = (
    props: ScaffolderPageContextMenuProps,
    result: AuthorizeResult.ALLOW | AuthorizeResult.DENY,
  ) =>
    renderInTestApp(
      // SWR used by the usePermission hook needs cache to be reset for each test
      <SWRConfig value={{ provider: () => new Map() }}>
        <TestApiProvider
          apis={[
            [permissionApiRef, mockApis.permission({ authorize: result })],
          ]}
        >
          <ScaffolderPageContextMenu {...props} />
        </TestApiProvider>
      </SWRConfig>,
    );

  it('should call the handler of each item and close the menu', async () => {
    const handlers = {
      Create: jest.fn(),
      'Manage Templates': jest.fn(),
      'Templating Extensions': jest.fn(),
      'Installed Actions': jest.fn(),
      'Task List': jest.fn(),
    };

    await render(
      {
        onCreateClicked: handlers.Create,
        onEditorClicked: handlers['Manage Templates'],
        onTemplatingExtensionsClicked: handlers['Templating Extensions'],
        onActionsClicked: handlers['Installed Actions'],
        onTasksClicked: handlers['Task List'],
      },
      AuthorizeResult.ALLOW,
    );

    for (const [name, handler] of Object.entries(handlers)) {
      await userEvent.click(
        await screen.findByRole('button', { name: 'more' }),
      );
      expect(await screen.findAllByRole('menuitem')).toHaveLength(5);
      await userEvent.click(await screen.findByRole('menuitem', { name }));
      expect(handler).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    }
  });

  it('should only show items that are enabled and permitted', async () => {
    const { unmount } = await render(
      { onEditorClicked: jest.fn(), onTasksClicked: jest.fn() },
      AuthorizeResult.DENY,
    );

    await userEvent.click(await screen.findByRole('button', { name: 'more' }));
    expect(
      (await screen.findAllByRole('menuitem')).map(item => item.textContent),
    ).toEqual(['Task List']);
    unmount();

    const { unmount: unmountEditor } = await render(
      { onEditorClicked: jest.fn() },
      AuthorizeResult.DENY,
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    unmountEditor();

    await render({}, AuthorizeResult.ALLOW);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
