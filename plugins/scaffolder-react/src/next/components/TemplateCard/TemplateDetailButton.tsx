/*
 * Copyright 2025 The Backstage Authors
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
import { Link, Tooltip, TooltipTrigger } from '@backstage/ui';
import classnames from 'classnames';
import { RiFileTextLine } from '@remixicon/react';
import {
  entityRouteParams,
  entityRouteRef,
} from '@backstage/plugin-catalog-react';
import { useApp, useRouteRef } from '@backstage/core-plugin-api';
import { Entity, stringifyEntityRef } from '@backstage/catalog-model';
import { scaffolderReactTranslationRef } from '../../../translation';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import styles from './TemplateCard.module.css';

export interface TemplateDetailButtonProps {
  template: Entity;
  className?: string;
}

export const TemplateDetailButton = ({
  template,
  className,
}: TemplateDetailButtonProps) => {
  const catalogEntityRoute = useRouteRef(entityRouteRef);
  const { t } = useTranslationRef(scaffolderReactTranslationRef);
  const entityRef = stringifyEntityRef(template);

  const app = useApp();
  const TemplateIcon = app.getSystemIcon('kind:template') || RiFileTextLine;

  return (
    <TooltipTrigger>
      <Link
        aria-label={t('cardHeader.detailBtnTitle')}
        id={`viewDetail-${entityRef}`}
        href={catalogEntityRoute(entityRouteParams(template))}
        className={classnames(styles.detailLink, className)}
      >
        <TemplateIcon />
      </Link>
      <Tooltip>{t('cardHeader.detailBtnTitle')}</Tooltip>
    </TooltipTrigger>
  );
};
