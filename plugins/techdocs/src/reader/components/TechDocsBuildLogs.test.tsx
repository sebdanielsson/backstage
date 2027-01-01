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

import { renderInTestApp } from '@backstage/test-utils';
import { screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { TechDocsBuildLogs } from './TechDocsBuildLogs';

describe('<TechDocsBuildLogs />', () => {
  it('should show the logs in a dialog', async () => {
    await renderInTestApp(
      <TechDocsBuildLogs buildLog={['Line 1', 'Line 2']} />,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: 'Show Build Logs' }),
    );
    expect(
      await screen.findByRole('dialog', { name: 'Build Details' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Line 1')).toBeInTheDocument();
    expect(screen.getByText('Line 2')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  });

  it('should say when there are no logs yet', async () => {
    await renderInTestApp(<TechDocsBuildLogs buildLog={[]} />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Show Build Logs' }),
    );
    expect(await screen.findByText('Waiting for logs...')).toBeInTheDocument();
  });
});
