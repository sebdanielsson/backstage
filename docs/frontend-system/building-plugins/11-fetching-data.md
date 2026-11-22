---
id: fetching-data
title: Fetching Data
sidebar_label: Fetching Data
description: Fetching, caching and invalidating data in frontend plugins with TanStack Query
---

Frontend plugins fetch data from their backends and from other plugins through Utility APIs, for example the catalog client. Every Backstage app provides one shared [TanStack Query](https://tanstack.com/query/v5/docs/framework/react/overview) client, so that components that ask for the same data share a single request and its cached response.

## The shared query client

The app provides the client as a Utility API, `coreApis.queryClient`. Pass it explicitly as the second argument to the TanStack Query hooks, instead of relying on a `QueryClientProvider`:

```tsx title="src/components/ExampleCard.tsx"
import { coreApis, useApi } from '@backstage/frontend-plugin-api';
import { useQuery } from '@tanstack/react-query';
import { exampleApiRef } from '../api';

export function ExampleCard(props: { name: string }) {
  const exampleApi = useApi(exampleApiRef);
  const queryClient = useApi(coreApis.queryClient);

  const { data, error, isLoading } = useQuery(
    {
      queryKey: ['example', 'getItem', props.name],
      queryFn: () => exampleApi.getItem(props.name),
    },
    queryClient,
  );

  // ...
}
```

Plugins for the old frontend system use `queryClientApiRef` from `@backstage/core-plugin-api` in the same way. Both refer to the same client.

Add `@tanstack/react-query` to the dependencies of your plugin. Always pass the client from the Utility API. Backstage apps don't render a `QueryClientProvider`, so TanStack Query hooks that you call without a client throw a "No QueryClient set" error. Passing the client also works when your plugin resolves to a different copy of `@tanstack/react-query` than other plugins, but the client and the hooks must come from the same major version of TanStack Query. For type checking, `@tanstack/query-core` must resolve to a single copy in your project. Run `yarn dedupe` if TypeScript reports that two `QueryClient` types are incompatible.

## Default behavior

The shared client changes TanStack Query's defaults so that data fetching behaves the way it did with the `useAsync` hook from `react-use`, apart from caching:

- Failed queries aren't retried, so errors show up right away.
- Queries aren't fetched again when the browser window regains focus or the network reconnects.
- Queries and mutations run even when the browser reports that it's offline, so a request that can't reach the backend fails with an error instead of waiting for the browser to be back online.
- Responses count as fresh for 30 seconds. Within that time, components that mount with the same query key use the cached response instead of making a new request. After that, they show the cached response while a new request runs in the background.

You can change any of these per query or mutation, for example `useQuery({ ..., staleTime: 5 * 60 * 1000 }, queryClient)` for data that rarely changes.

## Query keys

A query key identifies a request, not the component that makes it. Every component that uses the same key shares the cached response, so the value that `queryFn` returns for a key must always be the same. Derive component-specific values with the `select` option instead of in `queryFn`.

Use the following structure for query keys:

```ts
[pluginId, operation, parameters];
```

- `pluginId` is the ID of the plugin that owns the data, for example `catalog`. It lets you invalidate all data of a plugin at once.
- `operation` names the request, for example the client method that fetches it, such as `getEntityByRef`.
- `parameters` holds everything that the request depends on, such as an entity ref or a request object.

Keys are compared as JSON, so they must only contain values that survive JSON serialization. In particular, symbol values such as `CATALOG_FILTER_EXISTS` are dropped, which makes different requests share a key. Replace them with a plain value in the key.

## Changing data

Use `useMutation` for requests that change data, and invalidate the queries that the change affects, so that components fetch them again:

```tsx title="src/hooks/useRemoveItem.ts"
import { coreApis, useApi } from '@backstage/frontend-plugin-api';
import { useMutation } from '@tanstack/react-query';
import { exampleApiRef } from '../api';

export function useRemoveItem() {
  const exampleApi = useApi(exampleApiRef);
  const queryClient = useApi(coreApis.queryClient);

  return useMutation(
    {
      mutationFn: (name: string) => exampleApi.removeItem(name),
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ['example'] }),
    },
    queryClient,
  );
}
```

## Testing

`renderInTestApp` and `TestApiProvider` from `@backstage/frontend-test-utils` provide a new query client for each test, so tests don't share cached data. The test client doesn't retry failed queries and doesn't garbage collect cached data, which avoids timers that keep Jest running.

To inspect the cache or fill it in advance, create a client with `mockApis.queryClient()` and pass it to the test app, together with the APIs that the component uses. The test client treats cached data as stale right away, so a component that mounts still makes its request and replaces the data that you filled in with the response. To make the component use that data without a request, set an unlimited `staleTime` for those queries with `setQueryDefaults`:

```tsx
import { mockApis, renderInTestApp } from '@backstage/frontend-test-utils';

const queryClient = mockApis.queryClient();
queryClient.setQueryDefaults(['example'], { staleTime: Infinity });
queryClient.setQueryData(['example', 'getItem', 'my-item'], {
  name: 'my-item',
});

await renderInTestApp(<ExampleCard name="my-item" />, {
  apis: [queryClient, [exampleApiRef, exampleApi]],
});
```

The `@backstage/test-utils` package of the old frontend system does the same in `renderInTestApp`, `wrapInTestApp` and `TestApiProvider`, and offers `mockApis.queryClient()` as well.
