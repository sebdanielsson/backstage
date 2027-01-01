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

import { RELATION_OWNED_BY } from '@backstage/catalog-model';
import { IconComponent, useAnalytics } from '@backstage/core-plugin-api';
import { getEntityRelations } from '@backstage/plugin-catalog-react';
import { TemplateEntityV1beta3 } from '@backstage/plugin-scaffolder-common';
import { Card, CardFooter, Flex, Separator } from '@backstage/ui';
import { useCallback } from 'react';
import { CardHeader } from './CardHeader';
import { usePermission } from '@backstage/plugin-permission-react';
import { taskCreatePermission } from '@backstage/plugin-scaffolder-common/alpha';
import { TemplateCardContent } from './TemplateCardContent';
import { TemplateCardTags } from './TemplateCardTags';
import { TemplateCardLinks } from './TemplateCardLinks';
import { TemplateCardActions } from './TemplateCardActions';
import styles from './TemplateCard.module.css';

/**
 * The legacy Props for the `CardComponent` slot in {@link TemplateGroupsProps}.
 * @alpha
 */
export interface TemplateCardProps {
  template: TemplateEntityV1beta3;
  additionalLinks?: {
    icon: IconComponent;
    text: string;
    url: string;
  }[];
  onSelected?: (template: TemplateEntityV1beta3) => void;
}

/**
 * The Props for components used as the swappable {@link TemplateCard}. The
 * surrounding list takes care of binding the template to `onSelected`, so
 * implementations only need to invoke it without arguments.
 * @alpha
 */
export interface TemplateCardComponentProps {
  template: TemplateEntityV1beta3;
  additionalLinks?: {
    icon: IconComponent;
    text: string;
    url: string;
  }[];
  onSelected?: () => void;
}

/**
 * Default implementation of the `TemplateCard`. The exported `TemplateCard`
 * is a swappable wrapper around this component.
 */
export const TemplateCardImpl = (props: TemplateCardComponentProps) => {
  const { additionalLinks, onSelected, template } = props;
  const analytics = useAnalytics();
  const ownedByRelations = getEntityRelations(template, RELATION_OWNED_BY);
  const hasTags = !!template.metadata.tags?.length;
  const hasLinks =
    !!additionalLinks?.length || !!template.metadata.links?.length;
  const displayDefaultDivider = !hasTags && !hasLinks;

  const { allowed: canCreateTask } = usePermission({
    permission: taskCreatePermission,
  });
  const handleChoose = useCallback(() => {
    analytics.captureEvent('click', 'Template has been opened');
    onSelected?.();
  }, [analytics, onSelected]);

  return (
    // Keep the line height of the page instead of the tighter one of the BUI card
    <Card className={styles.card} style={{ lineHeight: 'inherit' }}>
      <CardHeader template={template} data-testid="template-card-header" />
      <Flex
        direction="column"
        gap="4"
        p="4"
        className={styles.content}
        data-testid="template-card-content"
      >
        <TemplateCardContent template={template} />
        {displayDefaultDivider && (
          <Separator data-testid="template-card-separator" />
        )}
        {hasTags && <TemplateCardTags template={template} />}
        {hasLinks && (
          <TemplateCardLinks
            template={template}
            additionalLinks={additionalLinks}
          />
        )}
      </Flex>
      <CardFooter
        className={styles.actions}
        data-testid="template-card-actions"
      >
        <TemplateCardActions
          canCreateTask={canCreateTask}
          handleChoose={handleChoose}
          ownedByRelations={ownedByRelations}
        />
      </CardFooter>
    </Card>
  );
};
