/*
 * Copyright 2022 The Backstage Authors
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

import { Card, CardBody, CardHeader, Flex, Text } from '@backstage/ui';
import { EntityRefLinks } from '@backstage/plugin-catalog-react';
import { useUserProfile } from '../useUserProfileInfo';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { userSettingsTranslationRef } from '../../translation';

const Contents = () => {
  const { backstageIdentity } = useUserProfile();
  const { t } = useTranslationRef(userSettingsTranslationRef);

  if (!backstageIdentity) {
    return (
      <Text as="p" variant="body-large">
        {t('identityCard.noIdentityTitle')}
      </Text>
    );
  }

  return (
    <Flex direction="column" gap="4">
      <Text as="p" variant="body-large">
        {t('identityCard.userEntity')}:{' '}
        <EntityRefLinks entityRefs={[backstageIdentity.userEntityRef]} />
      </Text>
      <Text as="p" variant="body-large">
        {t('identityCard.ownershipEntities')}:{' '}
        <EntityRefLinks entityRefs={backstageIdentity.ownershipEntityRefs} />
      </Text>
    </Flex>
  );
};

/** @public */
export const UserSettingsIdentityCard = () => {
  const { t } = useTranslationRef(userSettingsTranslationRef);

  return (
    <Card>
      <CardHeader>
        <Text as="h2" variant="title-small" weight="bold">
          {t('identityCard.title')}
        </Text>
      </CardHeader>
      <CardBody>
        <Contents />
      </CardBody>
    </Card>
  );
};
