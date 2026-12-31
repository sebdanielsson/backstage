/*
 * Copyright 2023 The Backstage Authors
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

import { ApiEntity } from '@backstage/catalog-model';
import { useApi } from '@backstage/core-plugin-api';
import { EntityDisplayName } from '@backstage/plugin-catalog-react';
import {
  Button,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Text,
} from '@backstage/ui';
import { apiDocsConfigRef } from '../../config';
import { PlainApiDefinitionWidget } from '../PlainApiDefinitionWidget';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { apiDocsTranslationRef } from '../../translation';
import styles from './ApiDefinitionDialog.module.css';

/**
 * A dialog that lets users inspect the API definition.
 *
 * @public
 */
export function ApiDefinitionDialog(props: {
  open: boolean;
  entity: ApiEntity;
  onClose: () => void;
}) {
  const { open, entity, onClose } = props;
  const { t } = useTranslationRef(apiDocsTranslationRef);

  const config = useApi(apiDocsConfigRef);
  const definitionWidget = config.getApiDefinitionWidget(entity);

  return (
    <Dialog
      isOpen={open}
      onOpenChange={isOpen => !isOpen && onClose()}
      width="1920px"
      height="100vh"
    >
      <DialogHeader>
        <Text as="span" variant="body-x-small" className={styles.type}>
          API -{' '}
          {definitionWidget?.title ?? t('apiDefinitionDialog.rawButtonTitle')}
        </Text>
        <Text
          as="span"
          variant="title-medium"
          weight="bold"
          className={styles.title}
        >
          <EntityDisplayName entityRef={entity} />
        </Text>
      </DialogHeader>
      <DialogBody>
        <Tabs className={styles.tabs}>
          <TabList aria-label={t('apiDefinitionDialog.tabsAriaLabel')}>
            {definitionWidget ? (
              <Tab id="definition">{definitionWidget.title}</Tab>
            ) : null}
            <Tab id="raw">{t('apiDefinitionDialog.rawButtonTitle')}</Tab>
          </TabList>
          {definitionWidget ? (
            <TabPanel id="definition" className={styles.tabPanel}>
              {definitionWidget.component(entity.spec.definition)}
            </TabPanel>
          ) : null}
          <TabPanel id="raw" className={styles.tabPanel}>
            <PlainApiDefinitionWidget
              definition={entity.spec.definition}
              language={definitionWidget?.rawLanguage ?? entity.spec.type}
            />
          </TabPanel>
        </Tabs>
      </DialogBody>
      <DialogFooter>
        <Button variant="secondary" slot="close">
          {t('apiDefinitionDialog.closeButtonTitle')}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
