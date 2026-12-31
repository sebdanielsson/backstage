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

import { useState } from 'react';
import { Switch, Tooltip, TooltipTrigger } from '@backstage/ui';
import { useSidebarPinState } from '@backstage/core-components';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { userSettingsTranslationRef } from '../../translation';
import { UserSettingsRow } from './UserSettingsRow';

/** @public */
export const UserSettingsPinToggle = () => {
  const { isPinned, toggleSidebarPinState } = useSidebarPinState();
  const { t } = useTranslationRef(userSettingsTranslationRef);
  const [isTooltipOpen, setTooltipOpen] = useState(false);

  return (
    <UserSettingsRow
      title={t('pinToggle.title')}
      description={t('pinToggle.description')}
    >
      {/* The trigger only reacts to focus on the input, so hover is added from the switch */}
      <TooltipTrigger isOpen={isTooltipOpen} onOpenChange={setTooltipOpen}>
        <Switch
          name="pin"
          aria-label={t('pinToggle.ariaLabelTitle')}
          isSelected={isPinned}
          onHoverChange={setTooltipOpen}
          onChange={() => toggleSidebarPinState()}
        />
        <Tooltip>
          {isPinned
            ? t('pinToggle.switchTitles.unpin')
            : t('pinToggle.switchTitles.pin')}
        </Tooltip>
      </TooltipTrigger>
    </UserSettingsRow>
  );
};
