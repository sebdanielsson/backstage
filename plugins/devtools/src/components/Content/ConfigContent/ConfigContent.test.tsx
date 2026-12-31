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
import { ConfigContent } from './ConfigContent';
import { useConfig } from '../../../hooks';

jest.mock('../../../hooks', () => ({ useConfig: jest.fn() }));

const mockUseConfig = jest.mocked(useConfig);

describe('ConfigContent', () => {
  it('shows the config together with validation errors', async () => {
    mockUseConfig.mockReturnValue({
      loading: false,
      configInfo: {
        config: { app: { title: 'My App' } },
        error: { name: 'Error', message: 'invalid', messages: ['bad port'] },
      },
    });

    await renderInTestApp(<ConfigContent />);

    expect(await screen.findByText('"My App"')).toBeInTheDocument();
    expect(screen.getByText('bad port')).toBeInTheDocument();
  });

  it('shows an error when the config cannot be loaded', async () => {
    mockUseConfig.mockReturnValue({
      loading: false,
      error: new Error('no access'),
    });

    await renderInTestApp(<ConfigContent />);

    expect(await screen.findByText('no access')).toBeInTheDocument();
  });
});
