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

import { queryClientApiRef, useApiHolder } from '@backstage/core-plugin-api';
import { QueryClient } from '@tanstack/react-query';

let fallbackQueryClient: QueryClient | undefined;

/**
 * Returns the query client of the app.
 *
 * @remarks
 *
 * Apps built with versions of `@backstage/app-defaults` or
 * `@backstage/plugin-app` from before the query client API don't provide one.
 * They get a client that keeps today's behavior: it deduplicates concurrent
 * requests, but drops data as soon as no component uses it.
 */
export function useCatalogQueryClient(): QueryClient {
  const queryClient = useApiHolder().get(queryClientApiRef);
  if (queryClient) {
    return queryClient;
  }
  fallbackQueryClient ??= new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        refetchOnWindowFocus: false,
        gcTime: 0,
        networkMode: 'always',
      },
      mutations: {
        networkMode: 'always',
      },
    },
  });
  return fallbackQueryClient;
}
