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

import { createElement, isValidElement, useEffect, useState } from 'react';
import { Button, Text, Tooltip, TooltipTrigger } from '@backstage/ui';
import {
  ApiRef,
  SessionApi,
  SessionState,
  ProfileInfoApi,
  ProfileInfo,
  useApi,
  errorApiRef,
  IconComponent,
} from '@backstage/core-plugin-api';
import { IconElement } from '@backstage/frontend-plugin-api';
import { UserAvatar } from '../UserAvatar';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { userSettingsTranslationRef } from '../../translation';
import styles from './ProviderSettingsItem.module.css';

const emptyProfile: ProfileInfo = {};

/** @public */
export const ProviderSettingsItem = (props: {
  title: string;
  description: string;
  icon: IconComponent | IconElement;
  apiRef: ApiRef<ProfileInfoApi & SessionApi>;
}) => {
  const { title, description, icon, apiRef } = props;

  const api = useApi(apiRef);
  const errorApi = useApi(errorApiRef);
  const [signedIn, setSignedIn] = useState(false);
  const [profile, setProfile] = useState<ProfileInfo>(emptyProfile);
  const { t } = useTranslationRef(userSettingsTranslationRef);

  useEffect(() => {
    let didCancel = false;

    const subscription = api
      .sessionState$()
      .subscribe((sessionState: SessionState) => {
        if (sessionState !== SessionState.SignedIn) {
          setProfile(emptyProfile);
          setSignedIn(false);
        }
        if (!didCancel) {
          api
            .getProfile({ optional: true })
            .then((profileResponse: ProfileInfo | undefined) => {
              if (!didCancel) {
                if (sessionState === SessionState.SignedIn) {
                  setSignedIn(true);
                }
                if (profileResponse) {
                  setProfile(profileResponse);
                }
              }
            });
        }
      });

    return () => {
      didCancel = true;
      subscription.unsubscribe();
    };
  }, [api]);

  const iconElement =
    icon === null || isValidElement(icon)
      ? icon
      : createElement(icon as IconComponent);

  const buttonTitle = signedIn
    ? t('providerSettingsItem.title.signOut', { title })
    : t('providerSettingsItem.title.signIn', { title });

  return (
    <li className={styles.item}>
      <div className={styles.icon}>{iconElement}</div>
      <div className={styles.content}>
        <Text as="div">{title}</Text>
        <div className={styles.profile} title={description}>
          <UserAvatar
            size={48}
            picture={profile.picture}
            name={profile.displayName || profile.email || title}
          />
          <div className={styles.details}>
            {profile.displayName && (
              <Text as="div" variant="body-large" truncate>
                {profile.displayName}
              </Text>
            )}
            {profile.email && (
              <Text as="div" color="secondary" truncate>
                {profile.email}
              </Text>
            )}
            <Text as="div" color="secondary" truncate>
              {description}
            </Text>
          </div>
        </div>
      </div>
      <TooltipTrigger>
        <Button
          variant="secondary"
          className={styles.button}
          aria-label={buttonTitle}
          onPress={() => {
            const action = signedIn ? api.signOut() : api.signIn();
            action.catch(error => errorApi.post(error));
          }}
        >
          {signedIn
            ? t('providerSettingsItem.buttonTitle.signOut')
            : t('providerSettingsItem.buttonTitle.signIn')}
        </Button>
        <Tooltip>{buttonTitle}</Tooltip>
      </TooltipTrigger>
    </li>
  );
};
