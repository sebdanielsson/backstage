/*
 * Copyright 2021 The Backstage Authors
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
  Entity,
  CompoundEntityRef,
  getCompoundEntityRef,
  ANNOTATION_ORIGIN_LOCATION,
} from '@backstage/catalog-model';
import { catalogApiRef } from '../../api';
import { catalogQueryKeys, useCatalogQueryClient } from '../../queries';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useApi } from '@backstage/core-plugin-api';

/**
 * Each distinct state that the dialog can be in at any given time.
 */
export type UseUnregisterEntityDialogState =
  | {
      type: 'loading';
    }
  | {
      type: 'error';
      error: Error;
    }
  | {
      type: 'bootstrap';
      location: string;
      deleteEntity: () => Promise<void>;
    }
  | {
      type: 'unregister';
      location: string;
      colocatedEntities: CompoundEntityRef[];
      unregisterLocation: () => Promise<void>;
      deleteEntity: () => Promise<void>;
    }
  | {
      type: 'only-delete';
      deleteEntity: () => Promise<void>;
    };

/**
 * Houses the main logic for unregistering entities and their locations.
 */
export function useUnregisterEntityDialogState(
  entity: Entity,
): UseUnregisterEntityDialogState {
  const catalogApi = useApi(catalogApiRef);
  const queryClient = useCatalogQueryClient();
  const locationRef = entity.metadata.annotations?.[ANNOTATION_ORIGIN_LOCATION];
  const uid = entity.metadata.uid;
  const isBootstrap = locationRef === 'bootstrap:bootstrap';

  // Load the prerequisite data: what entities that are colocated with us, and
  // what location that spawned us
  const colocatedEntitiesRequest = {
    filter: {
      [`metadata.annotations.${ANNOTATION_ORIGIN_LOCATION}`]: locationRef!,
    },
    fields: ['kind', 'metadata.uid', 'metadata.name', 'metadata.namespace'],
  };
  const locationQuery = useQuery(
    {
      queryKey: catalogQueryKeys.getLocationByRef(locationRef!),
      queryFn: async () =>
        (await catalogApi.getLocationByRef(locationRef!)) ?? null,
      enabled: Boolean(locationRef) && !isBootstrap,
    },
    queryClient,
  );
  const colocatedEntitiesQuery = useQuery(
    {
      queryKey: catalogQueryKeys.getEntities(colocatedEntitiesRequest),
      queryFn: () => catalogApi.getEntities(colocatedEntitiesRequest),
      enabled: Boolean(locationRef) && !isBootstrap,
    },
    queryClient,
  );

  // Changes to the catalog make all cached catalog data potentially outdated.
  // Don't wait for the catalog queries in use to be fetched again, which
  // would keep the dialog busy until all of them have finished.
  const onSuccess = () => {
    void queryClient.invalidateQueries({ queryKey: catalogQueryKeys.all });
  };

  // Unregisters the underlying location which will remove all of the entities that are spawned from
  // it. Can only ever be called when the prerequisites have finished loading successfully, and if
  // there was a matching location.
  const { mutateAsync: unregisterLocation } = useMutation(
    {
      mutationFn: async () => {
        await catalogApi.removeLocationById(locationQuery.data!.id);
      },
      onSuccess,
    },
    queryClient,
  );

  // Just removes the entity, without affecting locations in any way.
  const { mutateAsync: deleteEntity } = useMutation(
    {
      mutationFn: async () => {
        await catalogApi.removeEntityByUid(uid!);
      },
      onSuccess,
    },
    queryClient,
  );

  // If this is a bootstrap location entity, don't even block on loading
  // prerequisites. We know that all that we will do is to offer to remove the
  // entity, and that doesn't require anything from the prerequisites.
  if (isBootstrap) {
    return { type: 'bootstrap', location: locationRef!, deleteEntity };
  }

  // Return early if prerequisites still loading or failing
  if (!locationRef) {
    return { type: 'only-delete', deleteEntity };
  }
  if (locationQuery.isLoading || colocatedEntitiesQuery.isLoading) {
    return { type: 'loading' };
  }
  const error = locationQuery.error ?? colocatedEntitiesQuery.error;
  if (error) {
    return { type: 'error', error };
  }

  const location = locationQuery.data;
  const colocatedEntities = colocatedEntitiesQuery.data?.items ?? [];
  if (!location) {
    return { type: 'only-delete', deleteEntity };
  }
  return {
    type: 'unregister',
    location: locationRef,
    colocatedEntities: colocatedEntities.map(getCompoundEntityRef),
    unregisterLocation,
    deleteEntity,
  };
}
