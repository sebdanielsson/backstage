/*
 * Copyright 2020 The Backstage Authors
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
import { ApiResources } from './ApiResources';
import { useApiResources } from './useApiResources';
import '@testing-library/jest-dom';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

jest.mock('@backstage/plugin-catalog-react', () => ({
  ...jest.requireActual('@backstage/plugin-catalog-react'),
  useEntity: () => {
    return {
      entity: {
        metadata: {
          name: 'some-cluster',
        },
      },
    };
  },
}));

jest.mock('./useApiResources', () => ({
  useApiResources: jest.fn().mockReturnValue({
    loading: false,
    value: {
      groups: [
        {
          name: 'some-apiVersion',
          preferredVersion: {
            groupVersion: 'some-group-version',
          },
        },
      ],
    },
  }),
}));

describe('ApiResources', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  it('displays ApiResources', async () => {
    const { getByText } = await renderInTestApp(<ApiResources />);

    // Title
    expect(getByText('Name')).toBeInTheDocument();
    expect(getByText('Preferred Version')).toBeInTheDocument();

    // Row 1
    expect(getByText('some-apiVersion')).toBeInTheDocument();
    expect(getByText('some-group-version')).toBeInTheDocument();
  });

  it('can go to the last page', async () => {
    jest.mocked(useApiResources).mockReturnValue({
      loading: false,
      value: {
        groups: Array.from({ length: 12 }, (_, i) => ({ name: `group-${i}` })),
      } as any,
    });
    await renderInTestApp(<ApiResources />);

    await userEvent.click(screen.getByRole('button', { name: /last/i }));
    expect(await screen.findByText('group-11')).toBeInTheDocument();
    expect(screen.queryByText('group-0')).not.toBeInTheDocument();
  });

  it('tells loading, empty and failed requests apart', async () => {
    const mockHook = jest.mocked(useApiResources);

    mockHook.mockReturnValue({ loading: true });
    const { rerender } = await renderInTestApp(<ApiResources />);
    expect(
      screen.queryByText('No API Resources found'),
    ).not.toBeInTheDocument();

    mockHook.mockReturnValue({ loading: false, value: {} as any });
    rerender(<ApiResources />);
    expect(
      await screen.findByText('No API Resources found'),
    ).toBeInTheDocument();

    mockHook.mockReturnValue({ loading: false, error: new Error('failed') });
    rerender(<ApiResources />);
    expect(
      await screen.findByText('Error loading API Resources'),
    ).toBeInTheDocument();
  });
});
