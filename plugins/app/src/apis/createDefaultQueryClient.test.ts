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

import { onlineManager } from '@tanstack/query-core';
import { createDefaultQueryClient } from './createDefaultQueryClient';

describe('createDefaultQueryClient', () => {
  it('fails fast, also while offline, and briefly reuses responses', async () => {
    const queryClient = createDefaultQueryClient();
    try {
      expect(queryClient.getDefaultOptions()).toEqual({
        queries: {
          retry: false,
          refetchOnWindowFocus: false,
          refetchOnReconnect: false,
          staleTime: 30_000,
          networkMode: 'always',
        },
        mutations: {
          networkMode: 'always',
        },
      });

      const failing = jest.fn().mockRejectedValue(new Error('Boom'));
      await expect(
        queryClient.fetchQuery({
          queryKey: ['test', 'failing'],
          queryFn: failing,
        }),
      ).rejects.toThrow('Boom');
      expect(failing).toHaveBeenCalledTimes(1);

      const succeeding = jest.fn().mockResolvedValue('value');
      const options = { queryKey: ['test', 'succeeding'], queryFn: succeeding };
      await expect(queryClient.fetchQuery(options)).resolves.toBe('value');
      await expect(queryClient.fetchQuery(options)).resolves.toBe('value');
      expect(succeeding).toHaveBeenCalledTimes(1);

      // Requests run and fail instead of pausing while the browser is offline.
      onlineManager.setOnline(false);
      const offline = jest.fn().mockRejectedValue(new Error('Offline'));
      await expect(
        queryClient.fetchQuery({
          queryKey: ['test', 'offline'],
          queryFn: offline,
        }),
      ).rejects.toThrow('Offline');
      await expect(
        queryClient
          .getMutationCache()
          .build(queryClient, { mutationFn: offline })
          .execute(undefined),
      ).rejects.toThrow('Offline');
      expect(offline).toHaveBeenCalledTimes(2);
    } finally {
      onlineManager.setOnline(true);
      queryClient.unmount();
      queryClient.clear();
    }
  });
});
