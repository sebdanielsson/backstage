---
'@backstage/plugin-app': patch
'@backstage/app-defaults': minor
---

Apps now provide a shared [TanStack Query](https://tanstack.com/query) client by default. It doesn't retry failed requests, doesn't refetch data when the window regains focus or the network reconnects, and reuses responses for 30 seconds. Requests also run while the browser reports that it's offline, so they fail with an error instead of waiting for the network to return.
