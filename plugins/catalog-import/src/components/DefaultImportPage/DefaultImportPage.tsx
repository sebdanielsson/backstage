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

import {
  Content,
  ContentHeader,
  Header,
  Page,
  SupportButton,
} from '@backstage/core-components';
import { configApiRef, useApi } from '@backstage/core-plugin-api';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { Grid, GridItem, useBreakpoint } from '@backstage/ui';

import { catalogImportTranslationRef } from '../../translation';
import { ImportInfoCard } from '../ImportInfoCard';
import { ImportStepper } from '../ImportStepper';
import styles from './DefaultImportPage.module.css';

export const ImportPageContent = () => {
  const { t } = useTranslationRef(catalogImportTranslationRef);
  const configApi = useApi(configApiRef);
  const isMobile = useBreakpoint().down('md');
  const appTitle = configApi.getOptionalString('app.title') || 'Backstage';

  const contentItems = [
    <GridItem key={0} className={styles.info}>
      <ImportInfoCard />
    </GridItem>,

    <GridItem key={1} className={styles.stepper}>
      <ImportStepper />
    </GridItem>,
  ];

  return (
    <Content>
      <ContentHeader
        title={t('defaultImportPage.contentHeaderTitle', { appTitle })}
      >
        <SupportButton>
          {t('defaultImportPage.supportTitle', { appTitle })}
        </SupportButton>
      </ContentHeader>

      <Grid columns="12" gap="4">
        {isMobile ? contentItems : contentItems.reverse()}
      </Grid>
    </Content>
  );
};

/**
 * The default catalog import page.
 *
 * @public
 */
export const DefaultImportPage = () => {
  const { t } = useTranslationRef(catalogImportTranslationRef);

  return (
    <Page themeId="home">
      <Header title={t('defaultImportPage.headerTitle')} />
      <ImportPageContent />
    </Page>
  );
};
