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

import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { ButtonIcon, Menu, MenuItem, MenuTrigger } from '@backstage/ui';
import {
  RiAddCircleLine,
  RiEditLine,
  RiFileTextLine,
  RiFunctions,
  RiListUnordered,
  RiMore2Line,
} from '@remixicon/react';
import { usePermission } from '@backstage/plugin-permission-react';
import { templateManagementPermission } from '@backstage/plugin-scaffolder-common/alpha';

import { scaffolderReactTranslationRef } from '../../../translation';

/**
 * @alpha
 */
export type ScaffolderPageContextMenuProps = {
  onEditorClicked?: () => void;
  onActionsClicked?: () => void;
  onTasksClicked?: () => void;
  onCreateClicked?: () => void;
  onTemplatingExtensionsClicked?: () => void;
};

/**
 * @alpha
 */
export function ScaffolderPageContextMenu(
  props: ScaffolderPageContextMenuProps,
) {
  const { t } = useTranslationRef(scaffolderReactTranslationRef);
  const {
    onEditorClicked,
    onActionsClicked,
    onTasksClicked,
    onCreateClicked,
    onTemplatingExtensionsClicked,
  } = props;

  const { allowed: canManageTemplates } = usePermission({
    permission: templateManagementPermission,
  });

  if (
    !(
      (onEditorClicked && canManageTemplates) ||
      onActionsClicked ||
      onTasksClicked ||
      onCreateClicked ||
      onTemplatingExtensionsClicked
    )
  ) {
    return null;
  }

  return (
    <MenuTrigger>
      <ButtonIcon
        variant="secondary"
        icon={<RiMore2Line />}
        aria-label={t('scaffolderPageContextMenu.moreLabel')}
        style={{ marginRight: 'var(--bui-space-4)' }}
        data-testid="menu-button"
      />
      <Menu placement="bottom end">
        {onCreateClicked && (
          <MenuItem onAction={onCreateClicked} iconStart={<RiAddCircleLine />}>
            {t('scaffolderPageContextMenu.createLabel')}
          </MenuItem>
        )}
        {onEditorClicked && canManageTemplates && (
          <MenuItem onAction={onEditorClicked} iconStart={<RiEditLine />}>
            {t('scaffolderPageContextMenu.editorLabel')}
          </MenuItem>
        )}
        {onTemplatingExtensionsClicked && (
          <MenuItem
            onAction={onTemplatingExtensionsClicked}
            iconStart={<RiFunctions />}
          >
            {t('scaffolderPageContextMenu.templatingExtensionsLabel')}
          </MenuItem>
        )}
        {onActionsClicked && (
          <MenuItem onAction={onActionsClicked} iconStart={<RiFileTextLine />}>
            {t('scaffolderPageContextMenu.actionsLabel')}
          </MenuItem>
        )}
        {onTasksClicked && (
          <MenuItem onAction={onTasksClicked} iconStart={<RiListUnordered />}>
            {t('scaffolderPageContextMenu.tasksLabel')}
          </MenuItem>
        )}
      </Menu>
    </MenuTrigger>
  );
}
