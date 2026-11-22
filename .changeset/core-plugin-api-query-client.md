---
'@backstage/core-plugin-api': minor
---

Added `queryClientApiRef` and the `QueryClientApi` type, for the [TanStack Query](https://tanstack.com/query) client that the app shares with all plugins. Pass the client to the TanStack Query hooks, for example `useQuery(options, useApi(queryClientApiRef))`.
