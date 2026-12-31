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
import { RiLogoutBoxRLine, RiMore2Line } from '@remixicon/react';
import {
  identityApiRef,
  errorApiRef,
  useApi,
  useAnalytics,
} from '@backstage/core-plugin-api';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { userSettingsTranslationRef } from '../../translation';

/** @public */
export const UserSettingsMenu = () => {
  const errorApi = useApi(errorApiRef);
  const identityApi = useApi(identityApiRef);
  const { t } = useTranslationRef(userSettingsTranslationRef);
  const analytics = useAnalytics();

  return (
    <MenuTrigger>
      <ButtonIcon
        data-testid="user-settings-menu"
        aria-label={t('signOutMenu.moreIconTitle')}
        variant="tertiary"
        icon={<RiMore2Line />}
      />
      <Menu placement="bottom end">
        <MenuItem
          data-testid="sign-out"
          iconStart={<RiLogoutBoxRLine />}
          onAction={() => {
            identityApi.signOut().catch(error => errorApi.post(error));
            analytics.captureEvent('signOut', 'success');
          }}
        >
          {t('signOutMenu.title')}
        </MenuItem>
      </Menu>
    </MenuTrigger>
  );
};
