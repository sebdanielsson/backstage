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
import { useApiResources } from './useApiResources';
import { useCallback, useEffect } from 'react';
import { EntityInfoCard, useEntity } from '@backstage/plugin-catalog-react';
import type { IAPIGroup } from '@kubernetes-models/apimachinery/apis/meta/v1';
import { useKubernetesClusterError } from '../KubernetesClusterErrorContext/KubernetesClusterErrorContext';
import {
  CellText,
  Table,
  Text,
  useTable,
  type ColumnConfig,
} from '@backstage/ui';

type ApiResourceRow = IAPIGroup & { id: string };

const columns: ColumnConfig<ApiResourceRow>[] = [
  {
    id: 'name',
    label: 'Name',
    isRowHeader: true,
    cell: apiGroup => <CellText title={apiGroup.name} />,
  },
  {
    id: 'preferredVersion',
    label: 'Preferred Version',
    cell: apiGroup => (
      <CellText title={apiGroup.preferredVersion?.groupVersion ?? ''} />
    ),
  },
];

export const ApiResources = () => {
  const { entity } = useEntity();
  const { setError } = useKubernetesClusterError();
  const setErrorCallback = useCallback(setError, [setError]);
  const { value, error, loading } = useApiResources({
    clusterName: entity.metadata.name,
  });

  useEffect(() => {
    if (error) {
      setErrorCallback(error.message);
    }
  }, [error, setErrorCallback]);

  const { tableProps } = useTable({
    mode: 'complete',
    // The table shows its loading state only while there is no data
    data:
      !value && loading
        ? undefined
        : value?.groups?.map(group => ({ ...group, id: group.name })) ?? [],
    paginationOptions: {
      pageSize: 5,
      pageSizeOptions: [5, 10, 20],
      showFirstLastButtons: true,
    },
  });

  return (
    <EntityInfoCard title="API Resources">
      <Table
        {...tableProps}
        columnConfig={columns}
        emptyState={
          <Text>
            {error !== undefined
              ? 'Error loading API Resources'
              : 'No API Resources found'}
          </Text>
        }
      />
    </EntityInfoCard>
  );
};
