---
'@backstage/test-utils': minor
'@backstage/frontend-test-utils': minor
---

Test apps and `TestApiProvider` now provide a new [TanStack Query](https://tanstack.com/query) client for each test, unless the test provides its own. The client doesn't retry failed requests. Use the new `mockApis.queryClient()` to create a client that you can inspect or prefill in a test, or `mockApis.queryClient.mock()` for a client whose methods are Jest spies.
