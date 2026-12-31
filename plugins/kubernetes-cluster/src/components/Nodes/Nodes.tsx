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
import { useNodes } from './useNodes';
import { useCallback, useEffect } from 'react';
import startCase from 'lodash/startCase';
import { EntityInfoCard, useEntity } from '@backstage/plugin-catalog-react';
import type { INode } from 'kubernetes-models/v1';
import {
  Cell,
  CellText,
  Flex,
  Table,
  Text,
  useTable,
  type ColumnConfig,
} from '@backstage/ui';
import { MetadataView } from '@backstage/ui-devx';
import { useKubernetesClusterError } from '../KubernetesClusterErrorContext/KubernetesClusterErrorContext';
import { KubernetesDrawer } from '@backstage/plugin-kubernetes-react';

type NodeRow = { id: string; node: INode };

const getStatus = (node: INode) => {
  // TODO add an icon
  const readyCondition = node.status?.conditions?.find(c => {
    return c.type === 'Ready';
  });
  if (!readyCondition) {
    return 'Unknown';
  }
  return readyCondition.status === 'True' ? 'Ready' : 'Not Ready';
};

const columns: ColumnConfig<NodeRow>[] = [
  {
    id: 'name',
    label: 'Name',
    isRowHeader: true,
    width: '3fr',
    cell: ({ node }) => (
      <Cell>
        <KubernetesDrawer
          kubernetesObject={node}
          label={node.metadata?.name ?? 'unknown-node'}
        >
          <Flex direction="column" gap="4">
            <div>
              <Text as="h5" variant="title-small" weight="bold">
                Node Info
              </Text>
              <MetadataView
                formatKey={startCase}
                data={node.status?.nodeInfo ?? {}}
              />
            </div>
            <div>
              <Text as="h5" variant="title-small" weight="bold">
                Addresses
              </Text>
              <MetadataView
                formatKey={startCase}
                data={
                  node.status?.addresses?.reduce((accum, next) => {
                    accum[next.type] = next.address;
                    return accum;
                  }, {} as any) ?? {}
                }
              />
            </div>
            <div>
              <Text as="h5" variant="title-small" weight="bold">
                Taints
              </Text>
              <MetadataView
                formatKey={startCase}
                data={
                  node.spec?.taints?.reduce((accum, next) => {
                    accum[`${next.effect}`] = `${next.key} (${next.value})`;
                    return accum;
                  }, {} as any) ?? {}
                }
              />
            </div>
          </Flex>
        </KubernetesDrawer>
      </Cell>
    ),
  },
  {
    id: 'schedulable',
    label: 'Schedulable',
    width: '1fr',
    cell: ({ node }) => (
      <CellText title={node.spec?.unschedulable ? '❌' : '✅'} />
    ),
  },
  {
    id: 'status',
    label: 'Status',
    width: '1fr',
    cell: ({ node }) => <CellText title={getStatus(node)} />,
  },
  {
    id: 'os',
    label: 'OS',
    width: '1fr',
    cell: ({ node }) => (
      <CellText
        title={`${node.status?.nodeInfo?.operatingSystem ?? 'unknown'} (${
          node.status?.nodeInfo?.architecture ?? '?'
        })`}
      />
    ),
  },
];

export const Nodes = () => {
  const { entity } = useEntity();
  const { value, error, loading } = useNodes({
    clusterName: entity.metadata.name,
  });
  const { setError } = useKubernetesClusterError();
  const setErrorCallback = useCallback(setError, [setError]);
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
        : value?.items?.map((node, index) => ({
            id: node.metadata?.name ?? String(index),
            node,
          })) ?? [],
    paginationOptions: {
      pageSize: 5,
      pageSizeOptions: [5, 10, 20],
      showFirstLastButtons: true,
    },
  });

  return (
    <EntityInfoCard title="Nodes">
      <Table
        {...tableProps}
        columnConfig={columns}
        emptyState={
          <Text>
            {error !== undefined ? 'Error loading nodes' : 'No nodes found'}
          </Text>
        }
      />
    </EntityInfoCard>
  );
};
