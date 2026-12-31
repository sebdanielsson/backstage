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

import { analyticsApiRef } from '@backstage/core-plugin-api';
import {
  mockApis,
  renderInTestApp,
  TestApiProvider,
} from '@backstage/test-utils';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TemplateWizardPageContextMenu } from './TemplateWizardPageContextMenu';

describe('<TemplateWizardPageContextMenu />', () => {
  it('should open the edit URL in a new tab and capture the click', async () => {
    const analyticsApi = mockApis.analytics();
    const editUrl = 'https://example.com/edit/template.yaml';

    await renderInTestApp(
      <TestApiProvider apis={[[analyticsApiRef, analyticsApi]]}>
        <TemplateWizardPageContextMenu editUrl={editUrl} />
      </TestApiProvider>,
    );

    await userEvent.click(await screen.findByRole('button', { name: 'more' }));

    const item = await screen.findByRole('menuitem', {
      name: 'Edit Configuration, opens in a new tab',
    });
    expect(item).toHaveAttribute('href', editUrl);
    expect(item).toHaveAttribute('target', '_blank');
    expect(item).toHaveAttribute('rel', 'noopener noreferrer');

    await userEvent.click(item);
    expect(analyticsApi.captureEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'click',
        attributes: { to: editUrl },
      }),
    );
  });
});
