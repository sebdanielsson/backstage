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

import { ButtonIcon, Menu, MenuItem, MenuTrigger } from '@backstage/ui';
import { RiEditLine, RiMore2Line } from '@remixicon/react';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import { scaffolderTranslationRef } from '../../../translation';

export type TemplateWizardPageContextMenuProps = {
  editUrl?: string;
};

export function TemplateWizardPageContextMenu(
  props: TemplateWizardPageContextMenuProps,
) {
  const { editUrl } = props;
  const { t } = useTranslationRef(scaffolderTranslationRef);

  if (!editUrl) {
    return null;
  }

  // Menu items open external links in a new tab
  const opensInNewTab = /^([a-z][a-z\d+.-]*:|\/\/)/i.test(editUrl);

  return (
    <MenuTrigger>
      <ButtonIcon
        variant="secondary"
        icon={<RiMore2Line />}
        aria-label="more"
        style={{ marginRight: 'var(--bui-space-4)' }}
        data-testid="menu-button"
      />
      <Menu placement="bottom end">
        <MenuItem
          href={editUrl}
          iconStart={<RiEditLine />}
          aria-label={
            opensInNewTab
              ? t(
                  'templateWizardPage.pageContextMenu.editConfigurationNewTabLabel',
                )
              : undefined
          }
        >
          {t('templateWizardPage.pageContextMenu.editConfigurationTitle')}
        </MenuItem>
      </Menu>
    </MenuTrigger>
  );
}
