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

import { renderInTestApp } from '@backstage/test-utils';
import { screen } from '@testing-library/react';
import { AboutField } from './AboutField';

describe('<AboutField />', () => {
  it('renders the label as a heading, followed by its children or value', async () => {
    await renderInTestApp(
      <>
        <AboutField label="Owner" value="team-a" />
        <AboutField label="System" value="No System">
          <a href="/system">my-system</a>
        </AboutField>
        <AboutField label="Domain" value="No Domain">
          {false}
        </AboutField>
        <AboutField label="Lifecycle" />
      </>,
    );

    for (const [label, content] of [
      ['Owner', 'team-a'],
      ['System', 'my-system'],
      ['Domain', 'No Domain'],
      ['Lifecycle', 'unknown'],
    ]) {
      expect(
        screen.getByRole('heading', { level: 2, name: label }).nextSibling,
      ).toHaveTextContent(content);
    }
    expect(screen.getByRole('link', { name: 'my-system' })).toBeInTheDocument();
    expect(screen.queryByText('No System')).not.toBeInTheDocument();
  });
});
