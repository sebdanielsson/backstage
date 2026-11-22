---
'@backstage/plugin-catalog-react': patch
---

Catalog requests from related entity lists, the entity peek-ahead popover, the inspect and unregister entity dialogs, and the catalog filter pickers and counts are now cached and deduplicated through the app's shared query client. Components that need the same catalog data share one request, and responses are reused for a short while. Unregistering or deleting an entity refreshes the cached catalog data.
