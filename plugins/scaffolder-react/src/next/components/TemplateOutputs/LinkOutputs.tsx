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
import { IconComponent, useApp, useRouteRef } from '@backstage/core-plugin-api';
import { entityRouteRef } from '@backstage/plugin-catalog-react';
import { ButtonLink, Text, VisuallyHidden } from '@backstage/ui';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { RiLink } from '@remixicon/react';
import { parseEntityRef } from '@backstage/catalog-model';
import { ScaffolderTaskOutput } from '../../../api';
import { scaffolderReactTranslationRef } from '../../../translation';
import styles from './DefaultTemplateOutputs.module.css';

const DefaultIcon: IconComponent = () => <RiLink />;

const NewWindowHint = () => {
  const { t } = useTranslationRef(scaffolderReactTranslationRef);
  return (
    <VisuallyHidden>, {t('templateOutputs.newWindowHint')}</VisuallyHidden>
  );
};

export const LinkOutputs = (props: { output: ScaffolderTaskOutput }) => {
  const { links = [] } = props.output;
  const app = useApp();
  const entityRoute = useRouteRef(entityRouteRef);

  const iconResolver = (key?: string): IconComponent =>
    app.getSystemIcon(key!) ?? DefaultIcon;

  return (
    <>
      {links
        .filter(({ url, entityRef }) => url || entityRef)
        .map(({ url, entityRef, title, icon }) => {
          if (entityRef) {
            const entityName = parseEntityRef(entityRef);
            const target = entityRoute(entityName);
            return { title, icon, url: target };
          }
          return { title, icon, url: url! };
        })
        .map(({ url, title, icon }, i) => {
          const Icon = iconResolver(icon);
          const newWindow = /^https?:/i.test(url);
          return (
            <ButtonLink
              key={i}
              className={styles.button}
              href={url}
              variant="tertiary"
              iconStart={<Icon fontSize="small" />}
              {...(newWindow ? { target: '_blank', rel: 'noopener' } : {})}
            >
              <Text
                as="span"
                variant="body-medium"
                weight="bold"
                title={title}
                truncate
              >
                {title}
              </Text>
              {newWindow && <NewWindowHint />}
            </ButtonLink>
          );
        })}
    </>
  );
};
