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

import {
  QueryEntitiesInitialRequest,
  QueryEntitiesResponse,
} from '@backstage/catalog-client';
import { useApi } from '@backstage/core-plugin-api';
import { compact, isEqual } from 'lodash';
import { useMemo, useRef } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { catalogApiRef } from '../../api';
import { catalogQueryKeys, useCatalogQueryClient } from '../../queries';
import { EntityUserFilter } from '../../filters';
import { useEntityList, useStarredEntities } from '../../hooks';
import { combinePredicates, reduceCatalogFilters } from '../../utils/filters';

function selectTotalItems(response: QueryEntitiesResponse) {
  return response.totalItems;
}

export function useStarredEntitiesCount() {
  const catalogApi = useApi(catalogApiRef);
  const queryClient = useCatalogQueryClient();
  const { filters } = useEntityList();
  const { starredEntities } = useStarredEntities();

  const prevRequest = useRef<QueryEntitiesInitialRequest>();
  const request = useMemo(() => {
    const { user, ...allFilters } = filters;
    const compacted = compact(Object.values(allFilters));
    const { orderFields, ...catalogFilters } = reduceCatalogFilters(compacted);

    const newRequest: QueryEntitiesInitialRequest = {
      ...catalogFilters,
      query: combinePredicates([
        catalogFilters.query,
        EntityUserFilter.starred(Array.from(starredEntities)).getCatalogQuery(),
      ]),
      limit: 0,
    };
    if (isEqual(newRequest, prevRequest.current)) {
      return prevRequest.current;
    }
    prevRequest.current = newRequest;

    return newRequest;
  }, [filters, starredEntities]);

  const { data, isLoading, isPlaceholderData } = useQuery(
    {
      queryKey: catalogQueryKeys.queryEntities(request),
      queryFn: () => catalogApi.queryEntities(request),
      select: selectTotalItems,
      // Keep showing the previous count while the filters change.
      placeholderData: keepPreviousData,
      enabled: starredEntities.size > 0,
    },
    queryClient,
  );
  const count = starredEntities.size > 0 ? data : 0;
  const loading = starredEntities.size > 0 && (isLoading || isPlaceholderData);

  const filter = useMemo(
    () => EntityUserFilter.starred(Array.from(starredEntities)),
    [starredEntities],
  );

  return { count, loading, filter };
}
