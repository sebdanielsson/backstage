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

import { ButtonIcon, Menu, MenuItem, MenuTrigger } from '@backstage/ui';
import {
  RiAddCircleLine,
  RiCloseCircleLine,
  RiFileListLine,
  RiMore2Line,
  RiRepeatLine,
  RiRestartLine,
} from '@remixicon/react';
import { usePermission } from '@backstage/plugin-permission-react';
import {
  taskReadPermission,
  taskCreatePermission,
} from '@backstage/plugin-scaffolder-common/alpha';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import { scaffolderTranslationRef } from '../../translation';

export type ContextMenuProps = {
  cancelEnabled?: boolean;
  canRetry: boolean;
  isRetryableTask: boolean;
  logsVisible?: boolean;
  buttonBarVisible?: boolean;
  onRetry?: () => void;
  onStartOver?: () => void;
  onToggleLogs?: (state: boolean) => void;
  onToggleButtonBar?: (state: boolean) => void;
  taskId?: string;
  isCancelButtonDisabled: boolean;
  onCancel: () => void;
  /** Set when the menu isn't placed on a colored page header */
  plain?: boolean;
};

export const ContextMenu = (props: ContextMenuProps) => {
  const {
    cancelEnabled,
    canRetry,
    isRetryableTask,
    logsVisible,
    buttonBarVisible,
    onRetry,
    onStartOver,
    onToggleLogs,
    onToggleButtonBar,
    taskId,
    plain,
  } = props;
  const { t } = useTranslationRef(scaffolderTranslationRef);

  const { allowed: canReadTask } = usePermission({
    permission: taskReadPermission,
    resourceRef: taskId,
  });

  const { allowed: canCreateTask } = usePermission({
    permission: taskCreatePermission,
  });

  // Start Over endpoint requires user to have both read (to grab parameters) and create (to create new task) permissions
  const canStartOver = canReadTask && canCreateTask;

  return (
    <MenuTrigger>
      <ButtonIcon
        variant={plain ? 'tertiary' : 'secondary'}
        icon={<RiMore2Line />}
        aria-label={t('ongoingTask.contextMenu.moreOptions')}
        style={plain ? undefined : { marginRight: 'var(--bui-space-4)' }}
        data-testid="menu-button"
      />
      <Menu placement="bottom end">
        <MenuItem
          onAction={() => onToggleLogs?.(!logsVisible)}
          iconStart={<RiFileListLine />}
        >
          {logsVisible
            ? t('ongoingTask.contextMenu.hideLogs')
            : t('ongoingTask.contextMenu.showLogs')}
        </MenuItem>
        <MenuItem
          onAction={() => onToggleButtonBar?.(!buttonBarVisible)}
          iconStart={<RiAddCircleLine />}
        >
          {buttonBarVisible
            ? t('ongoingTask.contextMenu.hideButtonBar')
            : t('ongoingTask.contextMenu.showButtonBar')}
        </MenuItem>
        <MenuItem
          onAction={onStartOver}
          isDisabled={cancelEnabled || !canStartOver}
          iconStart={<RiRepeatLine />}
          data-testid="start-over-task"
        >
          {t('ongoingTask.contextMenu.startOver')}
        </MenuItem>
        {isRetryableTask && (
          <MenuItem
            onAction={onRetry}
            isDisabled={cancelEnabled || !canRetry}
            iconStart={<RiRestartLine />}
            data-testid="retry-task"
          >
            {t('ongoingTask.contextMenu.retry')}
          </MenuItem>
        )}
        <MenuItem
          onAction={props.onCancel}
          isDisabled={props.isCancelButtonDisabled}
          iconStart={<RiCloseCircleLine />}
          color="danger"
          data-testid="cancel-task"
        >
          {t('ongoingTask.contextMenu.cancel')}
        </MenuItem>
      </Menu>
    </MenuTrigger>
  );
};
