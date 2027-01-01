/*
 * Copyright 2024 The Backstage Authors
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
  Button,
  Menu,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '@backstage/ui';
import { useTranslationRef } from '@backstage/frontend-plugin-api';

import { scaffolderTranslationRef } from '../../../translation';

export function TemplateEditorToolbarFileMenu(props: {
  onOpenDirectory?: () => void;
  onCreateDirectory?: () => void;
  onCloseDirectory?: () => void;
}) {
  const { onOpenDirectory, onCreateDirectory, onCloseDirectory } = props;
  const { t } = useTranslationRef(scaffolderTranslationRef);

  return (
    <MenuTrigger>
      <Button variant="tertiary" size="medium">
        {t('templateEditorToolbarFileMenu.button')}
      </Button>
      <Menu placement="bottom start">
        <MenuItem onAction={onOpenDirectory} isDisabled={!onOpenDirectory}>
          {t('templateEditorToolbarFileMenu.options.openDirectory')}
        </MenuItem>
        <MenuItem onAction={onCreateDirectory} isDisabled={!onCreateDirectory}>
          {t('templateEditorToolbarFileMenu.options.createDirectory')}
        </MenuItem>
        <MenuSeparator />
        <MenuItem onAction={onCloseDirectory} isDisabled={!onCloseDirectory}>
          {t('templateEditorToolbarFileMenu.options.closeEditor')}
        </MenuItem>
      </Menu>
    </MenuTrigger>
  );
}
