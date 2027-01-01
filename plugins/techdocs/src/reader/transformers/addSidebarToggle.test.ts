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

import { waitFor } from '@testing-library/react';
import { createTestShadowDom } from '../../test-utils';
import { addSidebarToggle } from './addSidebarToggle';

describe('addSidebarToggle', () => {
  it('adds a labelled toggle with an icon to the article', async () => {
    const shadowDom = await createTestShadowDom(
      `
      <!DOCTYPE html>
      <html>
        <header class="md-header"><label class="md-icon" for="__drawer"></label></header>
        <article><h1>Title</h1></article>
      </html>
    `,
      { preTransformers: [addSidebarToggle()], postTransformers: [] },
    );

    const toggle = shadowDom.querySelector('article > #toggle-sidebar')!;
    expect(toggle).toHaveAttribute('for', '__drawer');
    expect(toggle).toHaveAttribute('title', 'Toggle Sidebar');
    await waitFor(() =>
      expect(toggle.querySelector('svg')).toHaveAttribute(
        'aria-hidden',
        'true',
      ),
    );
  });
});
