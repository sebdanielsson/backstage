/*
 * Copyright 2020 The Backstage Authors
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

import { GetEntitiesByRefsResponse } from '@backstage/catalog-client';
import { Entity, parseEntityRef } from '@backstage/catalog-model';
import { useApi } from '@backstage/core-plugin-api';
import { useQuery } from '@tanstack/react-query';
import { catalogApiRef } from '../api';
import { catalogQueryKeys, useCatalogQueryClient } from '../queries';

function selectEntities(response: GetEntitiesByRefsResponse): Entity[] {
  return response.items.filter((x): x is Entity => Boolean(x));
}

/**
 * Fetches all entities that appear in the entity's relations, optionally
 * filtered by relation type and kind.
 *
 * @public
 */
export function useRelatedEntities(
  entity: Entity,
  relationFilter: { type?: string; kind?: string },
): {
  entities: Entity[] | undefined;
  loading: boolean;
  error: Error | undefined;
} {
  const filterByTypeLower = relationFilter?.type?.toLowerCase();
  const filterByKindLower = relationFilter?.kind?.toLowerCase();
  const catalogApi = useApi(catalogApiRef);
  const queryClient = useCatalogQueryClient();

  const entityRefs =
    entity.relations
      ?.filter(
        r =>
          (!filterByTypeLower || r.type.toLowerCase() === filterByTypeLower) &&
          (!filterByKindLower ||
            parseEntityRef(r.targetRef).kind === filterByKindLower),
      )
      .map(r => r.targetRef) ?? [];

  const { data, isLoading, error } = useQuery(
    {
      queryKey: catalogQueryKeys.getEntitiesByRefs({ entityRefs }),
      queryFn: () => catalogApi.getEntitiesByRefs({ entityRefs }),
      select: selectEntities,
      enabled: entityRefs.length > 0,
    },
    queryClient,
  );

  if (entityRefs.length === 0) {
    return { entities: [], loading: false, error: undefined };
  }

  return {
    entities: data,
    loading: isLoading,
    error: error ?? undefined,
  };
}
