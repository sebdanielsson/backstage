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

import { UserSettingsSignInAvatar } from './UserSettingsSignInAvatar';
import { UserSettingsMenu } from './UserSettingsMenu';
import { useUserProfile } from '../useUserProfileInfo';
import { Card, CardBody, CardHeader, Flex, Text } from '@backstage/ui';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { userSettingsTranslationRef } from '../../translation';
import styles from './UserSettingsProfileCard.module.css';

/** @public */
export const UserSettingsProfileCard = () => {
  const { profile, displayName } = useUserProfile();
  const { t } = useTranslationRef(userSettingsTranslationRef);

  return (
    <Card style={{ height: '100%' }}>
      <CardHeader>
        <Text as="h2" variant="title-small" weight="bold">
          {t('profileCard.title')}
        </Text>
      </CardHeader>
      <CardBody>
        <Flex gap="6">
          <UserSettingsSignInAvatar size={96} />
          <div className={styles.details}>
            <Text as="p" variant="body-large">
              {displayName}
            </Text>
            {profile.email && (
              <Text as="p" color="secondary">
                {profile.email}
              </Text>
            )}
          </div>
          <UserSettingsMenu />
        </Flex>
      </CardBody>
    </Card>
  );
};
