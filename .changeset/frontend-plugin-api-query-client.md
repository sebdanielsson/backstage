---
'@backstage/frontend-plugin-api': minor
---

Added `coreApis.queryClient` and the `QueryClientApi` type. The app provides one [TanStack Query](https://tanstack.com/query) client that plugins can share, so that components that request the same data share a single request and its cached response. Pass the client to the TanStack Query hooks, for example `useQuery(options, useApi(coreApis.queryClient))`. See the [Fetching Data](https://backstage.io/docs/frontend-system/building-plugins/fetching-data) documentation for details.
