/*
 * Copyright 2021 The Backstage Authors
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

import { TechDocsSearchResultListItem } from './TechDocsSearchResultListItem';
import { renderInTestApp } from '@backstage/test-utils';
import { screen } from '@testing-library/react';

const validResult = {
  location: 'https://backstage.io/docs',
  title: 'Documentation',
  text: 'Backstage is an open-source developer portal that puts the developer experience first.',
  kind: 'library',
  namespace: '',
  name: 'Backstage',
  lifecycle: 'production',
};

const validResultWithTitle = {
  location: 'https://backstage.io/docs',
  title: 'Documentation',
  text: 'Backstage is an open-source developer portal that puts the developer experience first.',
  kind: 'library',
  namespace: '',
  name: 'Backstage',
  entityTitle: 'Backstage App',
  lifecycle: 'production',
};

describe('TechDocsSearchResultListItem test', () => {
  it('should render search doc passed in', async () => {
    const { findByText } = await renderInTestApp(
      <TechDocsSearchResultListItem result={validResult} />,
    );

    expect(
      await findByText('Documentation | Backstage docs'),
    ).toBeInTheDocument();
    expect(
      await findByText(
        'Backstage is an open-source developer portal that puts the developer experience first.',
      ),
    ).toBeInTheDocument();
  });

  it('should use title if defined', async () => {
    const { findByText } = await renderInTestApp(
      <TechDocsSearchResultListItem
        result={validResult}
        title="Count Dookumentation"
      />,
    );

    expect(await findByText('Count Dookumentation')).toBeInTheDocument();
    expect(
      await findByText(
        'Backstage is an open-source developer portal that puts the developer experience first.',
      ),
    ).toBeInTheDocument();
  });

  it('should use entity title if defined', async () => {
    const { findByText } = await renderInTestApp(
      <TechDocsSearchResultListItem result={validResultWithTitle} />,
    );

    expect(
      await findByText('Documentation | Backstage App docs'),
    ).toBeInTheDocument();
  });

  it('renders valid list content with an icon and highlighted text', async () => {
    const icon = jest.fn(() => <span>an icon</span>);
    await renderInTestApp(
      <ul>
        <li>
          <TechDocsSearchResultListItem
            result={validResultWithTitle}
            icon={icon}
            highlight={{
              preTag: '<em>',
              postTag: '</em>',
              fields: {
                title: '<em>Doc</em>umentation',
                text: 'some <em>text</em>',
              },
            }}
          />
        </li>
      </ul>,
    );

    expect(icon).toHaveBeenCalledWith(validResultWithTitle);
    expect(screen.getByText('an icon')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(
      screen.getByRole('link', { name: /Documentation \| Backstage App docs/ }),
    ).toHaveAttribute('href', validResult.location);
    expect(screen.getByText('Doc').tagName).toBe('MARK');
    expect(screen.getByText('text').tagName).toBe('MARK');
  });

  it('leaves out the link and the icon when asked to', async () => {
    await renderInTestApp(
      <TechDocsSearchResultListItem
        result={validResult}
        icon={<span>an icon</span>}
        asLink={false}
        asListItem={false}
        lineClamp={2}
      />,
    );

    expect(
      screen.getByText('Documentation | Backstage docs'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByText('an icon')).not.toBeInTheDocument();
    expect(screen.getByText(validResult.text)).toHaveStyle({
      WebkitLineClamp: 2,
    });
  });
});
