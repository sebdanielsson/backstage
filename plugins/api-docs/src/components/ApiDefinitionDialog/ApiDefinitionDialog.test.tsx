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

import { ApiEntity } from '@backstage/catalog-model';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { ApiDocsConfig, apiDocsConfigRef } from '../../config';
import { ApiDefinitionDialog } from './ApiDefinitionDialog';

const entity: ApiEntity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'API',
  metadata: { name: 'my-name', title: 'My Name' },
  spec: {
    type: 'custom-type',
    lifecycle: 'production',
    owner: 'me',
    definition: 'Custom Definition',
  },
};

const isRawDefinition = (_text: string, element: Element | null) =>
  element?.tagName === 'CODE' && element.textContent === 'Custom Definition';

describe('<ApiDefinitionDialog />', () => {
  const getApiDefinitionWidget = jest.fn();
  const onClose = jest.fn();

  function Example() {
    const [open, setOpen] = useState(false);
    return (
      <TestApiProvider
        apis={[[apiDocsConfigRef, { getApiDefinitionWidget } as ApiDocsConfig]]}
      >
        <button onClick={() => setOpen(true)}>Open</button>
        <ApiDefinitionDialog
          open={open}
          entity={entity}
          onClose={() => {
            onClose();
            setOpen(false);
          }}
        />
      </TestApiProvider>
    );
  }

  afterEach(() => jest.resetAllMocks());

  it('switches between the definition widget and the raw definition', async () => {
    getApiDefinitionWidget.mockReturnValue({
      type: 'custom-type',
      title: 'Custom',
      component: (definition: string) => <div>Widget for {definition}</div>,
    });
    await renderInTestApp(<Example />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(
      await screen.findByRole('dialog', { name: /API - Custom\s*My Name/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('tablist', { name: 'API definition options' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Custom' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByText('Widget for Custom Definition')).toBeVisible();

    await userEvent.click(screen.getByRole('tab', { name: 'Raw' }));
    expect(await screen.findByText(isRawDefinition)).toBeInTheDocument();
    expect(
      screen.queryByText('Widget for Custom Definition'),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByText('Close'));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // The first tab is selected again the next time the dialog opens
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(
      await screen.findByText('Widget for Custom Definition'),
    ).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('only shows the raw definition without a matching widget', async () => {
    await renderInTestApp(<Example />);
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));

    expect(
      await screen.findByRole('dialog', { name: /API - Raw\s*My Name/ }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('tab')).toHaveLength(1);
    expect(await screen.findByText(isRawDefinition)).toBeInTheDocument();
  });
});
