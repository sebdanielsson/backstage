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
import { TaskApiTasksResponse } from '@backstage/plugin-devtools-common/alpha';
import { Alert, Box } from '@backstage/ui';
import { Fragment } from 'react';
import styles from './ScheduledTaskDetailedPanel.module.css';

/** @public */
export const ScheduledTaskDetailPanel = ({
  rowData,
}: {
  rowData: TaskApiTasksResponse;
}) => {
  const { settings, scope, taskState, workerState } = rowData;
  const runningState = taskState?.status === 'running' ? taskState : undefined;

  const details = {
    'Worker State': workerState?.status,
    'Frequency (Cadence)': settings?.cadence?.toString(),
    Scope: scope,
    'Started At':
      runningState?.startedAt &&
      new Date(runningState.startedAt).toLocaleString(),
    'Times Out At':
      runningState?.timesOutAt &&
      new Date(runningState.timesOutAt).toLocaleString(),
  };

  return (
    <Box p="2">
      {taskState?.lastRunError && (
        <Alert
          status="danger"
          icon
          title="Last Run Error"
          description={taskState.lastRunError}
          mb="4"
        />
      )}
      <dl className={styles.details}>
        {Object.entries(details).map(([title, value]) => (
          <Fragment key={title}>
            <dt>{title}:</dt>
            <dd>{value || 'N/A'}</dd>
          </Fragment>
        ))}
      </dl>
    </Box>
  );
};
