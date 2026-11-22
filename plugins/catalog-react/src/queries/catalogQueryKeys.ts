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

import {
  GetEntitiesByRefsRequest,
  GetEntitiesRequest,
  GetEntityFacetsRequest,
  QueryEntitiesRequest,
} from '@backstage/catalog-client';

/**
 * Query keys are hashed as JSON, which drops symbol values such as
 * `CATALOG_FILTER_EXISTS`. Replace them with a marker so that requests that
 * only differ in such a filter get different keys.
 */
function toKeyPart(value: unknown): unknown {
  if (typeof value === 'symbol') {
    return { $symbol: value.description };
  }
  if (Array.isArray(value)) {
    return value.map(toKeyPart);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, part]) => [key, toKeyPart(part)]),
    );
  }
  return value;
}

/**
 * Query keys for catalog requests.
 *
 * @remarks
 *
 * Each key is `['catalog', <CatalogApi method>, <request>]` and identifies one
 * catalog request, not the component that makes it. The cached value is the
 * unmodified response, with `undefined` replaced by `null`, so that every
 * component that makes the same request can share it. Use `select` to derive
 * other values from it.
 *
 * Invalidate `catalogQueryKeys.all` after changing catalog data.
 */
export const catalogQueryKeys = {
  all: ['catalog'] as const,
  getEntityByRef: (entityRef: string) =>
    ['catalog', 'getEntityByRef', entityRef] as const,
  getEntitiesByRefs: (request: GetEntitiesByRefsRequest) =>
    ['catalog', 'getEntitiesByRefs', toKeyPart(request)] as const,
  getEntityAncestors: (entityRef: string) =>
    ['catalog', 'getEntityAncestors', entityRef] as const,
  getEntities: (request?: GetEntitiesRequest) =>
    ['catalog', 'getEntities', toKeyPart(request ?? {})] as const,
  getEntityFacets: (request: GetEntityFacetsRequest) =>
    ['catalog', 'getEntityFacets', toKeyPart(request)] as const,
  queryEntities: (request?: QueryEntitiesRequest) =>
    ['catalog', 'queryEntities', toKeyPart(request ?? {})] as const,
  getLocationByRef: (locationRef: string) =>
    ['catalog', 'getLocationByRef', locationRef] as const,
};
