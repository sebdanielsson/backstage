/*
 * Copyright 2022 The Backstage Authors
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
import useAsync from 'react-use/esm/useAsync';
import {
  discoveryApiRef,
  fetchApiRef,
  useApi,
} from '@backstage/core-plugin-api';
import {
  Alert,
  Button,
  Cell,
  CellText,
  Flex,
  Table,
  Text,
  useTable,
  type ColumnConfig,
} from '@backstage/ui';

export type Todo = {
  title: string;
  id: string;
  author?: string;
  timestamp: number;
};

type TodosTableProps = {
  todos?: Todo[];
  onEdit(todo: Todo): any;
};

export const TodoList = ({ onEdit }: { onEdit(todo: Todo): any }) => {
  const discoveryApi = useApi(discoveryApiRef);
  const { fetch } = useApi(fetchApiRef);

  const { value, error } = useAsync(async (): Promise<Todo[]> => {
    const response = await fetch(
      `${await discoveryApi.getBaseUrl('todolist')}/todos`,
    );
    return response.json();
  }, []);

  if (error) {
    return <Alert role="alert" status="danger" icon title={error.message} />;
  }

  return <TodosTable todos={value} onEdit={onEdit} />;
};

export function TodosTable({ todos, onEdit }: TodosTableProps) {
  const { tableProps } = useTable({
    mode: 'complete',
    data: todos,
    paginationOptions: { type: 'none' },
    sortFn: (data, { column, direction }) =>
      [...data].sort((a, b) => {
        const order =
          column === 'timestamp'
            ? a.timestamp - b.timestamp
            : String(a[column as keyof Todo] ?? '').localeCompare(
                String(b[column as keyof Todo] ?? ''),
              );
        return direction === 'descending' ? -order : order;
      }),
  });

  const columns: ColumnConfig<Todo>[] = [
    {
      id: 'title',
      label: 'Title',
      isSortable: true,
      isRowHeader: true,
      cell: todo => <CellText title={todo.title} />,
    },
    {
      id: 'author',
      label: 'Author',
      isSortable: true,
      cell: todo => <CellText title={todo.author ?? ''} />,
    },
    {
      id: 'timestamp',
      label: 'Last edit',
      isSortable: true,
      cell: todo => (
        <CellText title={new Date(todo.timestamp).toLocaleString()} />
      ),
    },
    {
      id: 'action',
      label: 'Action',
      cell: todo => (
        <Cell>
          <Button variant="secondary" onPress={() => onEdit(todo)}>
            Edit
          </Button>
        </Cell>
      ),
    },
  ];

  return (
    <Flex direction="column" gap="2">
      <Text as="h2" variant="title-small">
        Todos
      </Text>
      <Table
        {...tableProps}
        columnConfig={columns}
        emptyState={<Text>No todos yet</Text>}
      />
    </Flex>
  );
}
