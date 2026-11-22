/*
 * Copyright 2023 The Backstage Authors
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

import { identityApiRef, useApi } from '@backstage/core-plugin-api';
import { QueryEntitiesResponse } from '@backstage/catalog-client';
import { compact, intersection } from 'lodash';
import { useMemo } from 'react';
import useAsync from 'react-use/esm/useAsync';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { catalogApiRef } from '../../api';
import { catalogQueryKeys, useCatalogQueryClient } from '../../queries';
import { EntityOwnerFilter, EntityUserFilter } from '../../filters';
import { useEntityList } from '../../hooks';
import { combinePredicates, reduceCatalogFilters } from '../../utils/filters';

function selectTotalItems(response: QueryEntitiesResponse) {
  return response.totalItems;
}

export function useOwnedEntitiesCount() {
  const identityApi = useApi(identityApiRef);
  const catalogApi = useApi(catalogApiRef);
  const queryClient = useCatalogQueryClient();

  const { filters } = useEntityList();

  const { value: ownershipEntityRefs, loading: loadingEntityRefs } = useAsync(
    async () => (await identityApi.getBackstageIdentity()).ownershipEntityRefs,
    // load only on mount
    [],
  );

  const { user, owners, ...allFilters } = filters;
  const { orderFields, ...catalogFilters } = reduceCatalogFilters(
    compact(Object.values(allFilters)),
  );

  // Wait until the context contains a filter and the ownership refs are loaded
  const ready =
    Boolean(catalogFilters.filter || catalogFilters.query) &&
    ownershipEntityRefs !== undefined;
  const ownedClaims = getOwnedCountClaims(owners, ownershipEntityRefs);
  const request = {
    ...catalogFilters,
    query: combinePredicates([
      catalogFilters.query,
      EntityUserFilter.owned(ownedClaims ?? []).getCatalogQuery(),
    ]),
    limit: 0,
  };
  const { data, isLoading, isPlaceholderData } = useQuery(
    {
      queryKey: catalogQueryKeys.queryEntities(request),
      queryFn: () => catalogApi.queryEntities(request),
      select: selectTotalItems,
      // Keep showing the previous count while the filters change.
      placeholderData: keepPreviousData,
      // When there are no claims in common with the signed-in user, the count
      // is 0 and there's no need to ask the catalog.
      enabled: ready && ownedClaims !== undefined,
    },
    queryClient,
  );

  let count: number | undefined;
  let loadingEntityOwnership = true;
  if (ready) {
    count = ownedClaims === undefined ? 0 : data;
    loadingEntityOwnership =
      ownedClaims !== undefined && (isLoading || isPlaceholderData);
  }

  const loading = loadingEntityRefs || loadingEntityOwnership;

  return {
    count,
    loading,
    filter: useMemo(
      () => EntityUserFilter.owned(ownershipEntityRefs ?? []),
      [ownershipEntityRefs],
    ),
    ownershipEntityRefs,
  };
}

function getOwnedCountClaims(
  owners: EntityOwnerFilter | undefined,
  ownershipEntityRefs: string[] | undefined,
) {
  if (!ownershipEntityRefs?.length) {
    return undefined;
  }
  const ownersRefs = owners?.values ?? [];
  if (ownersRefs.length) {
    const commonOwnedBy = intersection(ownersRefs, ownershipEntityRefs);
    if (commonOwnedBy.length === 0) {
      return undefined;
    }
    return commonOwnedBy;
  }
  return ownershipEntityRefs;
}
