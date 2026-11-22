---
'@backstage/plugin-gateway-backend': patch
---

Updated `http-proxy-middleware` to version 4, which no longer uses the unmaintained `http-proxy` package. This removes the `util._extend` deprecation warning (DEP0060) that Node.js printed on the first proxied request. Requests are forwarded to the same paths as before, and connections to other backends are still not kept alive.
