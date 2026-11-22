---
'@backstage/plugin-kubernetes-backend': minor
---

**BREAKING**: `KubernetesProxy.createRequestHandler()` now returns the `RequestHandler` type of Express instead of the one of `http-proxy-middleware`. The returned handler works as before, but it no longer has the optional `upgrade` property in its type, which was never set.

Updated `http-proxy-middleware` to version 4, which no longer uses the unmaintained `http-proxy` package. This removes the `util._extend` deprecation warning (DEP0060) that Node.js printed on the first request through the Kubernetes proxy.
