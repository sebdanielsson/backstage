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

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderInTestApp } from '@backstage/test-utils';
import { ContextProvider } from './Context';
import { Actions } from './Actions';
import { Content } from './Content';
import { Settings } from './Settings';

describe('RandomJoke', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('changes the joke type in the settings and rerolls the joke', async () => {
    const user = userEvent.setup();
    const fetchMock = jest.fn(async (url: string) => ({
      json: async () => ({
        setup: `Setup ${fetchMock.mock.calls.length}`,
        punchline: url,
      }),
    }));
    global.fetch = fetchMock as unknown as typeof fetch;

    await renderInTestApp(
      <ContextProvider>
        <>
          <Settings />
          <Content />
          <Actions />
        </>
      </ContextProvider>,
    );

    expect(await screen.findByText('Setup 1')).toBeInTheDocument();
    expect(
      screen.getByRole('radiogroup', { name: 'Joke Type' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Programming' })).toBeChecked();

    await user.click(screen.getByRole('radio', { name: 'Any' }));
    expect(await screen.findByText('Setup 2')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Any' })).toBeChecked();
    expect(fetchMock).toHaveBeenLastCalledWith(
      'https://official-joke-api.appspot.com/jokes/random',
    );

    await user.click(screen.getByRole('button', { name: 'Reroll' }));
    expect(await screen.findByText('Setup 3')).toBeInTheDocument();
  });
});
