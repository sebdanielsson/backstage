/*
 * Copyright 2021 The Backstage Authors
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

import { InfoCard } from '@backstage/core-components';
import { configApiRef, useApi } from '@backstage/core-plugin-api';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { Badge, Flex, Text } from '@backstage/ui';

import { catalogImportApiRef } from '../../api';
import { useCatalogFilename } from '../../hooks';
import { catalogImportTranslationRef } from '../../translation';
import styles from './ImportInfoCard.module.css';

/**
 * Props for {@link ImportInfoCard}.
 *
 * @public
 */
export interface ImportInfoCardProps {
  exampleLocationUrl?: string;
  exampleRepositoryUrl?: string;
}

/**
 * Shows information about the import process.
 *
 * @public
 */
export const ImportInfoCard = (props: ImportInfoCardProps) => {
  const {
    exampleLocationUrl = 'https://github.com/backstage/backstage/blob/master/catalog-info.yaml',
    exampleRepositoryUrl = 'https://github.com/backstage/backstage',
  } = props;

  const { t } = useTranslationRef(catalogImportTranslationRef);
  const configApi = useApi(configApiRef);
  const appTitle = configApi.getOptionalString('app.title') || 'Backstage';
  const catalogImportApi = useApi(catalogImportApiRef);

  const hasGithubIntegration = configApi.has('integrations.github');

  const catalogFilename = useCatalogFilename();

  return (
    <InfoCard
      title={t('importInfoCard.title')}
      titleTypographyProps={{ component: 'h3' }}
      deepLink={{
        title: t('importInfoCard.deepLinkTitle'),
        link: 'https://backstage.io/docs/features/software-catalog/',
      }}
    >
      <Flex direction="column" gap="4">
        <Text as="p">{t('importInfoCard.linkDescription', { appTitle })}</Text>
        <div className={styles.section}>
          <Text as="h4" variant="title-x-small" weight="bold">
            {t('importInfoCard.fileLinkTitle')}
          </Text>
          <Text as="p" color="secondary">
            {t('importInfoCard.examplePrefix')}
            <code>{exampleLocationUrl}</code>
          </Text>
        </div>
        <Text as="p">
          {t('importInfoCard.fileLinkDescription', { appTitle })}
        </Text>
        {hasGithubIntegration && (
          <>
            <div className={styles.section}>
              <Text as="h4" variant="title-x-small" weight="bold">
                {t('importInfoCard.githubIntegration.title')}{' '}
                <Badge className={styles.badge}>
                  {t('importInfoCard.githubIntegration.label')}
                </Badge>
              </Text>
              <Text as="p" color="secondary">
                {t('importInfoCard.examplePrefix')}
                <code>{exampleRepositoryUrl}</code>
              </Text>
            </div>
            <Text as="p">
              {t('importInfoCard.exampleDescription', {
                catalogFilename: <code>{catalogFilename}</code>,
                appTitle,
              })}
            </Text>
            {catalogImportApi.preparePullRequest && (
              <Text as="p">
                {t('importInfoCard.preparePullRequestDescription', {
                  catalogFilename: <code>{catalogFilename}</code>,
                  appTitle,
                })}
              </Text>
            )}
          </>
        )}
      </Flex>
    </InfoCard>
  );
};
