---
'@backstage/plugin-proxy-backend': patch
---

Updated `http-proxy-middleware` to version 4, which no longer uses the unmaintained `http-proxy` package. This removes the `util._extend` deprecation warning (DEP0060) that Node.js printed on the first proxied request. Proxy endpoints behave as before: path rewrites still match the full request path, requests reach the same target paths, and connections to the target are still not kept alive. The proxy no longer logs a line for each endpoint at startup.
