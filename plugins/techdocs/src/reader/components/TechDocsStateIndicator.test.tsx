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

import { renderInTestApp } from '@backstage/test-utils';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TechDocsStateIndicator } from './TechDocsStateIndicator';
import { useTechDocsReader } from './TechDocsReaderProvider';

jest.mock('./TechDocsReaderProvider', () => ({
  useTechDocsReader: jest.fn(),
}));

jest.mock('./TechDocsNotFound', () => ({
  TechDocsNotFound: () => <div>docs not found</div>,
}));

const contentReload = jest.fn();

const renderState = (state: string, syncErrorMessage?: string) => {
  (useTechDocsReader as jest.Mock).mockReturnValue({
    state,
    syncErrorMessage,
    contentReload,
    buildLog: ['a log line'],
  });
  return renderInTestApp(<TechDocsStateIndicator />);
};

describe('<TechDocsStateIndicator />', () => {
  beforeEach(() => jest.clearAllMocks());

  it.each([
    ['INITIAL_BUILD', /accessed for the first time/],
    ['CONTENT_STALE_REFRESHING', /newer version .* is being prepared/],
  ])('shows progress and the build logs for %s', async (state, message) => {
    await renderState(state);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(message);
    expect(within(alert).getByRole('progressbar')).toBeInTheDocument();

    await userEvent.click(
      within(alert).getByRole('button', { name: 'Show Build Logs' }),
    );
    expect(await screen.findByText('Build Details')).toBeInTheDocument();
  });

  it('reloads the content when a newer version is ready', async () => {
    await renderState('CONTENT_STALE_READY');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/newer version .* is now available/);
    expect(within(alert).queryByRole('progressbar')).not.toBeInTheDocument();
    expect(contentReload).not.toHaveBeenCalled();

    await userEvent.click(
      within(alert).getByRole('button', { name: 'Refresh' }),
    );
    expect(contentReload).toHaveBeenCalledTimes(1);
  });

  it('shows why a build failed, with and without existing content', async () => {
    const { unmount } = await renderState('CONTENT_STALE_ERROR', 'mkdocs died');
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/newer version .* failed/);
    expect(within(alert).getByText('mkdocs died')).toBeInTheDocument();
    expect(
      within(alert).getByRole('button', { name: 'Show Build Logs' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('docs not found')).not.toBeInTheDocument();
    unmount();

    const second = await renderState('CONTENT_NOT_FOUND', 'mkdocs died');
    expect(await screen.findByRole('alert')).toHaveTextContent('mkdocs died');
    expect(screen.getByText('docs not found')).toBeInTheDocument();
    second.unmount();

    await renderState('CONTENT_NOT_FOUND');
    expect(await screen.findByText('docs not found')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows nothing when the content is fresh', async () => {
    await renderState('CONTENT_FRESH');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
