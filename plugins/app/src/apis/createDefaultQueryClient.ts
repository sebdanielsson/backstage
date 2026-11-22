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

import { QueryClient } from '@tanstack/query-core';

/**
 * Creates the app-wide TanStack Query client.
 *
 * The defaults keep the behavior of the `useAsync` based data fetching that
 * this client replaces, apart from caching and request deduplication.
 *
 * Keep in sync with the default in `@backstage/app-defaults`.
 *
 * @internal
 */
export function createDefaultQueryClient(): QueryClient {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        // useAsync never retries, while TanStack Query retries three times
        // with backoff, which delays errors by about seven seconds.
        retry: false,
        // Only refetch when a component mounts or the query is invalidated,
        // not when the window regains focus or the network reconnects.
        // Queries can opt in to either.
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        // Reuse responses for a short while, so that the components of a page
        // load, tab switches and back-and-forth navigation share requests.
        // This is far below how often the catalog reprocesses entities.
        staleTime: 30_000,
        // Run even when the browser reports that it's offline. Requests then
        // fail like they did with useAsync, rather than pausing without data
        // or an error until the browser is back online.
        networkMode: 'always',
      },
      mutations: {
        // Same as for queries, so that changes fail instead of pausing.
        networkMode: 'always',
      },
    },
  });
  // Subscribes to window focus and network status, which a
  // QueryClientProvider would otherwise do. The client lives as long as the
  // app, so it's never unmounted.
  queryClient.mount();
  return queryClient;
}
