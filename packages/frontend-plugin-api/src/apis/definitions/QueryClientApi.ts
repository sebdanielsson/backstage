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

import type { QueryClient } from '@tanstack/query-core';
import type { CoreApis } from './coreApis';
import { createApiRef } from '../system';

// Retain documentation link targets in declarations.
export type { CoreApis };

/**
 * The TanStack Query client that is shared by the whole app.
 *
 * @remarks
 *
 * Always pass the client explicitly to the TanStack Query hooks, for example
 * `useQuery(options, useApi(coreApis.queryClient))`. The app doesn't render a
 * `QueryClientProvider`, so hooks called without a client throw an error.
 * Passing the client also lets plugins that end up with their own copy of
 * `@tanstack/react-query` share the cache of the app.
 *
 * The client must come from the same major version of TanStack Query as the
 * hooks that use it. For type checking, the `@tanstack/query-core` package
 * should be deduplicated to a single version.
 *
 * The default implementation changes these TanStack Query defaults:
 *
 * - `retry: false`: failed queries aren't retried, so errors show up right
 *   away.
 * - `refetchOnWindowFocus: false` and `refetchOnReconnect: false`: queries
 *   aren't refetched when the window regains focus or the network reconnects.
 * - `staleTime: 30_000`: responses count as fresh for 30 seconds, and
 *   components that mount within that time reuse the cached response. This
 *   differs from plain `useAsync` data fetching, which fetches on every mount.
 * - `networkMode: 'always'` for queries and mutations: requests run even when
 *   the browser reports that it's offline, and fail like they did with
 *   `useAsync` instead of pausing until the browser is back online.
 *
 * Plugins can override any of these per query or mutation.
 *
 * @public
 */
export type QueryClientApi = QueryClient;

/**
 * The API reference of {@link QueryClientApi}.
 *
 * @remarks
 *
 * Exposed as {@link CoreApis.queryClient | coreApis.queryClient}.
 *
 * @internal
 */
export const queryClientApiRef = createApiRef<QueryClientApi>().with({
  id: 'core.query-client',
  pluginId: 'app',
});
