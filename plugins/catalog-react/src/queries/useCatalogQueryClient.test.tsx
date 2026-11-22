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

import { ApiProvider } from '@backstage/core-app-api';
import { queryClientApiRef } from '@backstage/core-plugin-api';
import { mockApis, TestApiRegistry } from '@backstage/test-utils';
import { renderHook } from '@testing-library/react';
import { ReactNode } from 'react';
import { useCatalogQueryClient } from './useCatalogQueryClient';

describe('useCatalogQueryClient', () => {
  it('uses the app client, or a shared fallback when the app has none', () => {
    const queryClient = mockApis.queryClient();
    const withClient = renderHook(() => useCatalogQueryClient(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <ApiProvider
          apis={TestApiRegistry.from([queryClientApiRef, queryClient])}
          children={children}
        />
      ),
    });
    expect(withClient.result.current).toBe(queryClient);

    const withoutClient = () =>
      renderHook(() => useCatalogQueryClient(), {
        wrapper: ({ children }: { children: ReactNode }) => (
          <ApiProvider apis={TestApiRegistry.from()} children={children} />
        ),
      }).result.current;
    const fallback = withoutClient();
    expect(fallback).not.toBe(queryClient);
    expect(withoutClient()).toBe(fallback);
    expect(fallback.getDefaultOptions()).toEqual({
      queries: {
        retry: false,
        refetchOnWindowFocus: false,
        gcTime: 0,
        networkMode: 'always',
      },
      mutations: {
        networkMode: 'always',
      },
    });
  });
});
