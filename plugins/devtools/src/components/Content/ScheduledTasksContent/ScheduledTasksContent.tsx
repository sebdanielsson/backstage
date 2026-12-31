/*
 * Copyright 2025 The Backstage Authors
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

import { useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { ErrorPanel, Progress } from '@backstage/core-components';
import { ResponseError } from '@backstage/errors';
import {
  Alert,
  Box,
  ButtonIcon,
  Cell,
  CellText,
  Combobox,
  Flex,
  SearchField,
  Table,
  Text,
  Tooltip,
  TooltipTrigger,
  VisuallyHidden,
  useBgConsumer,
  useTable,
  type ColumnConfig,
} from '@backstage/ui';
import { Focusable } from 'react-aria-components';
import { useScheduledTasks, useScheduledTasksOperations } from '../../../hooks';
import {
  devToolsTaskSchedulerCreatePermission,
  TaskApiTasksResponse,
} from '@backstage/plugin-devtools-common/alpha';
import { configApiRef, useApi } from '@backstage/core-plugin-api';
import {
  RiErrorWarningFill,
  RiForbidLine,
  RiLoader4Line,
  RiMoonClearLine,
  RiRefreshLine,
  RiStopFill,
} from '@remixicon/react';
import { ScheduledTaskDetailPanel } from './ScheduledTaskDetailedPanel';
import { RequirePermission } from '@backstage/plugin-permission-react';
import { toastApiRef, useTranslationRef } from '@backstage/frontend-plugin-api';
import { devToolsTranslationRef } from '../../../translation';
import styles from './ScheduledTasksContent.module.css';

const StatusDisplay = ({ icon, text }: { icon: ReactNode; text: string }) => (
  <Flex align="center" gap="2">
    {icon}
    <Text variant="body-small">{text}</Text>
  </Flex>
);

const CreateNotAllowed = () => {
  const { bg } = useBgConsumer();

  return (
    <TooltipTrigger>
      <Focusable>
        <span
          className={styles.permissionIndicator}
          data-on-bg={bg}
          role="img"
          aria-label="You are not allowed to perform this action"
        >
          <RiForbidLine aria-hidden="true" />
        </span>
      </Focusable>
      <Tooltip>You are not allowed to perform this action</Tooltip>
    </TooltipTrigger>
  );
};

type ScheduledTaskRow = TaskApiTasksResponse & { id: string };

const getLastRun = (task: TaskApiTasksResponse) =>
  task.taskState?.lastRunEndedAt
    ? new Date(task.taskState.lastRunEndedAt).toLocaleString()
    : 'N/A';

const getNextRun = (task: TaskApiTasksResponse) =>
  task.taskState?.status === 'idle' && task.taskState.startsAt
    ? new Date(task.taskState.startsAt).toLocaleString()
    : 'N/A';

const getSortValue = (task: TaskApiTasksResponse, column: string | number) => {
  switch (column) {
    case 'status':
      return task.taskState?.status ?? '';
    case 'lastRun':
      return task.taskState?.lastRunEndedAt ?? '';
    default:
      return task.taskId;
  }
};

const ScheduledTasksTable = ({
  plugin,
  tasks,
  columns,
}: {
  plugin: string;
  tasks: TaskApiTasksResponse[];
  columns: ColumnConfig<ScheduledTaskRow>[];
}) => {
  const { t } = useTranslationRef(devToolsTranslationRef);
  const { tableProps, search } = useTable({
    mode: 'complete',
    data: tasks.map((task, index) => ({
      ...task,
      // The scheduler can return the same task ID more than once
      id:
        tasks.findIndex(({ taskId }) => taskId === task.taskId) === index
          ? task.taskId
          : `${task.taskId}:${index}`,
    })),
    paginationOptions: { pageSize: 5, pageSizeOptions: [5, 10, 20] },
    sortFn: (data, { column, direction }) =>
      [...data].sort(
        (a, b) =>
          getSortValue(a, column).localeCompare(getSortValue(b, column)) *
          (direction === 'descending' ? -1 : 1),
      ),
    searchFn: (data, query) => {
      const q = query.toLocaleLowerCase('en-US');
      return data.filter(task =>
        [task.taskId, task.taskState?.status].some(value =>
          value?.toLocaleLowerCase('en-US').includes(q),
        ),
      );
    },
  });

  return (
    <>
      <Flex justify="between" align="center" mb="2">
        <Text variant="title-small" as="h2">
          Scheduled Tasks ({plugin})
        </Text>
        <SearchField
          aria-label={t('scheduledTasksTable.searchLabel')}
          placeholder={t('scheduledTasksTable.searchPlaceholder')}
          className={styles.search}
          {...search}
        />
      </Flex>
      <Table
        {...tableProps}
        columnConfig={columns}
        rowConfig={{
          renderDetails: task => <ScheduledTaskDetailPanel rowData={task} />,
        }}
        emptyState={
          tasks.length === 0 ? (
            <Alert
              status="info"
              icon
              description={`No scheduled tasks found for ${plugin}.`}
            />
          ) : (
            <Text>{t('scheduledTasksTable.noSearchResults')}</Text>
          )
        }
      />
    </>
  );
};

/** @public */
export const ScheduledTasksContent = () => {
  const configApi = useApi(configApiRef);
  const toastApi = useApi(toastApiRef);
  const plugins =
    configApi.getOptionalStringArray('devTools.scheduledTasks.plugins') || [];
  const [selectedPlugin, setSelectedPlugin] = useState(plugins[0] || '');
  const { scheduledTasks, loading, error, refresh, loadedPlugin } =
    useScheduledTasks(selectedPlugin);
  const { triggerTask, cancelTask, isLoading } = useScheduledTasksOperations();

  const [inputValue, setInputValue] = useState(selectedPlugin);
  // Skip the Enter that picked an option, so it doesn't also commit the typed text
  const optionSelectedRef = useRef(false);

  const handleSelectionChange = (key: string | number | null) => {
    if (key === null) {
      return;
    }
    const pluginId = String(key);
    optionSelectedRef.current = true;
    setSelectedPlugin(pluginId);
    setInputValue(pluginId);
  };

  const handleInputChange = (value: string) => {
    optionSelectedRef.current = false;
    setInputValue(value);
  };

  const handleCommitChange = () => {
    const pluginId = inputValue.trim();
    if (!pluginId) {
      setInputValue(selectedPlugin);
      return;
    }
    if (pluginId !== selectedPlugin) {
      setSelectedPlugin(pluginId);
    }
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      if (optionSelectedRef.current) {
        optionSelectedRef.current = false;
        return;
      }
      handleCommitChange();
    }
  };

  if (!plugins || plugins.length === 0) {
    return (
      <Alert
        status="info"
        icon
        description="No plugins configured for scheduled tasks. Please configure `devTools.scheduledTasks.plugins` in app-config.yaml."
      />
    );
  }

  const columns: ColumnConfig<ScheduledTaskRow>[] = [
    {
      id: 'taskId',
      label: 'Task ID',
      isRowHeader: true,
      isSortable: true,
      width: '3.5fr',
      cell: task => (
        <CellText
          title={task.taskId}
          leadingIcon={
            task.taskState?.lastRunError && (
              <RiErrorWarningFill
                size={20}
                className={styles.errorIcon}
                aria-label="Last run failed"
                role="img"
              />
            )
          }
        />
      ),
    },
    {
      id: 'status',
      label: 'Status',
      isSortable: true,
      width: '1.5fr',
      cell: task => {
        const status = task.taskState?.status;

        if (status === 'idle') {
          return (
            <Cell>
              <StatusDisplay icon={<RiMoonClearLine size={20} />} text="Idle" />
            </Cell>
          );
        }

        if (status === 'running') {
          return (
            <Cell>
              <StatusDisplay
                icon={
                  <RiLoader4Line
                    size={20}
                    className={styles.spinner}
                    aria-hidden
                  />
                }
                text="Running"
              />
            </Cell>
          );
        }

        return <CellText title={status || 'N/A'} />;
      },
    },
    {
      id: 'lastRun',
      label: 'Last Run',
      isSortable: true,
      width: '2fr',
      cell: task => <CellText title={getLastRun(task)} />,
    },
    {
      id: 'nextRun',
      label: 'Next Run',
      width: '2fr',
      cell: task => <CellText title={getNextRun(task)} />,
    },
    {
      id: 'actions',
      label: 'Actions',
      width: 100,
      cell: task => (
        <Cell>
          <RequirePermission
            permission={devToolsTaskSchedulerCreatePermission}
            errorPage={<CreateNotAllowed />}
          >
            <Flex gap="1">
              <TooltipTrigger>
                <ButtonIcon
                  aria-label="Trigger"
                  variant="tertiary"
                  icon={<RiRefreshLine />}
                  isDisabled={isLoading}
                  onPress={async () => {
                    try {
                      await triggerTask(selectedPlugin, task.taskId);
                      toastApi.post({
                        title: `Successfully triggered task ${task.taskId}`,
                        status: 'success',
                      });
                    } catch (e) {
                      toastApi.post({
                        title: `Error triggering task ${task.taskId}: ${e.message}`,
                        status: 'danger',
                      });
                    } finally {
                      refresh();
                    }
                  }}
                />
                <Tooltip>Run Task</Tooltip>
              </TooltipTrigger>
              <TooltipTrigger>
                <ButtonIcon
                  aria-label="Cancel"
                  variant="tertiary"
                  icon={<RiStopFill />}
                  isDisabled={isLoading}
                  onPress={async () => {
                    try {
                      await cancelTask(selectedPlugin, task.taskId);
                      toastApi.post({
                        title: `Successfully cancelled task ${task.taskId}`,
                        status: 'success',
                      });
                    } catch (e) {
                      toastApi.post({
                        title: `Error cancelling task ${task.taskId}: ${e.message}`,
                        status: 'danger',
                      });
                    } finally {
                      refresh();
                    }
                  }}
                />
                <Tooltip>Cancel Task</Tooltip>
              </TooltipTrigger>
            </Flex>
          </RequirePermission>
        </Cell>
      ),
    },
  ];

  const isLoadingDifferentPlugin = loading && selectedPlugin !== loadedPlugin;
  const isNotFoundError =
    error?.name === 'ResponseError' &&
    (error as ResponseError).statusCode === 404;

  return (
    <Box>
      <Box mb="4">
        <Combobox
          label="Select Plugin"
          className={styles.pluginSelect}
          size="medium"
          allowsCustomValue
          options={plugins.map(plugin => ({ id: plugin, label: plugin }))}
          value={plugins.includes(selectedPlugin) ? selectedPlugin : null}
          onChange={handleSelectionChange}
          search={{ inputValue, onInputChange: handleInputChange }}
          onKeyDown={handleKeyDown}
          onBlur={handleCommitChange}
        />
      </Box>

      <VisuallyHidden role="status">
        {!loading &&
        !error &&
        loadedPlugin === selectedPlugin &&
        scheduledTasks?.length === 0
          ? `No scheduled tasks found for ${selectedPlugin}.`
          : ''}
      </VisuallyHidden>

      {isLoadingDifferentPlugin && <Progress />}

      {!isLoadingDifferentPlugin && error && (
        <ErrorPanel
          error={error}
          title={
            isNotFoundError
              ? 'No Scheduled Tasks Found'
              : 'Error Loading Scheduled Tasks'
          }
        >
          {isNotFoundError && (
            <>
              <Text as="p" variant="body-small">
                The plugin ID "{selectedPlugin}" doesn't have any scheduled
                tasks or may contain a typo.
              </Text>
              <Box mt="2">
                <Text as="p" variant="body-small">
                  Please verify:
                </Text>
              </Box>
              <ul>
                <li>
                  <Text variant="body-small">
                    The plugin ID is spelled correctly
                  </Text>
                </li>
                <li>
                  <Text variant="body-small">
                    The plugin has registered scheduled tasks
                  </Text>
                </li>
              </ul>
            </>
          )}
        </ErrorPanel>
      )}

      {!isLoadingDifferentPlugin && !error && scheduledTasks && (
        <ScheduledTasksTable
          plugin={selectedPlugin}
          tasks={scheduledTasks}
          columns={columns}
        />
      )}
    </Box>
  );
};
