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

import { cloneElement, JSX } from 'react';
import useObservable from 'react-use/esm/useObservable';
import {
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  TooltipTrigger,
} from '@backstage/ui';
import { RiContrastLine } from '@remixicon/react';
import { appThemeApiRef, useApi } from '@backstage/core-plugin-api';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import { userSettingsTranslationRef } from '../../translation';
import { UserSettingsRow } from './UserSettingsRow';
import styles from './UserSettingsThemeToggle.module.css';

// Theme icons follow the text color of their button, also when it is selected
const getThemeIcon = (icon: JSX.Element | undefined) =>
  icon ? cloneElement(icon, { color: undefined }) : <RiContrastLine />;

/** @public */
export const UserSettingsThemeToggle = () => {
  const appThemeApi = useApi(appThemeApiRef);
  const activeThemeId = useObservable(
    appThemeApi.activeThemeId$(),
    appThemeApi.getActiveThemeId(),
  );

  const themeIds = appThemeApi.getInstalledThemes();

  const { t } = useTranslationRef(userSettingsTranslationRef);

  const handleSetTheme = (newThemeId: string | undefined) => {
    if (themeIds.some(it => it.id === newThemeId)) {
      appThemeApi.setActiveThemeId(newThemeId);
    } else {
      appThemeApi.setActiveThemeId(undefined);
    }
  };

  return (
    <UserSettingsRow
      title={t('themeToggle.title')}
      description={t('themeToggle.description')}
    >
      <ToggleButtonGroup
        aria-label={t('themeToggle.title')}
        className={styles.group}
        selectionMode="single"
        selectedKeys={[activeThemeId ?? 'auto']}
        onSelectionChange={([newThemeId]) =>
          handleSetTheme(newThemeId as string | undefined)
        }
      >
        {themeIds.map(theme => {
          const themeId = theme.id;
          const themeTitle =
            themeId === 'light' || themeId === 'dark'
              ? t(`themeToggle.names.${themeId}`)
              : theme.title || themeId;

          return (
            <TooltipTrigger key={themeId}>
              <ToggleButton
                id={themeId}
                className={styles.button}
                iconEnd={getThemeIcon(theme.icon)}
              >
                {themeTitle}
              </ToggleButton>
              <Tooltip>
                {t('themeToggle.select', { theme: themeTitle })}
              </Tooltip>
            </TooltipTrigger>
          );
        })}
        <TooltipTrigger>
          <ToggleButton
            id="auto"
            className={styles.button}
            iconEnd={<RiContrastLine />}
          >
            {t('themeToggle.names.auto')}
          </ToggleButton>
          <Tooltip>{t('themeToggle.selectAuto')}</Tooltip>
        </TooltipTrigger>
      </ToggleButtonGroup>
    </UserSettingsRow>
  );
};
