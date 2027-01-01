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

import { JSX } from 'react';
import {
  ButtonIcon,
  Card,
  CardBody,
  Text,
  Tooltip,
  TooltipTrigger,
} from '@backstage/ui';
import {
  RemixiconComponentType,
  RiFileListLine,
  RiFolderAddLine,
  RiInformationLine,
  RiListUnordered,
  RiUploadLine,
} from '@remixicon/react';
import { WebFileSystemAccess } from '../../../lib/filesystem';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import { scaffolderTranslationRef } from '../../../translation';
import styles from './TemplateEditorIntro.module.css';

interface EditorIntroProps {
  style?: JSX.IntrinsicElements['div']['style'];
  onSelect?: (
    option: 'create-template' | 'local' | 'form' | 'field-explorer',
  ) => void;
}

function ActionCard(props: {
  title: string;
  description: string;
  Icon: RemixiconComponentType;
  action?: () => void;
  requireLoad?: boolean;
}) {
  const supportsLoad = props.requireLoad
    ? WebFileSystemAccess.isSupported()
    : true;
  const { t } = useTranslationRef(scaffolderTranslationRef);

  const { Icon, title, description, action } = props;
  return (
    <Card className={styles.card} label={title} onPress={() => action?.()}>
      <CardBody className={styles.cardBody}>
        {!supportsLoad && (
          <TooltipTrigger>
            <ButtonIcon
              variant="tertiary"
              size="medium"
              icon={<RiInformationLine />}
              aria-label={t(
                'templateEditorPage.templateEditorIntro.loadLocal.unsupportedTooltip',
              )}
            />
            <Tooltip placement="top">
              {t(
                'templateEditorPage.templateEditorIntro.loadLocal.unsupportedTooltip',
              )}
            </Tooltip>
          </TooltipTrigger>
        )}
        <div>
          <Icon
            size={48}
            className={supportsLoad ? undefined : styles.disabledIcon}
          />
          <Text
            as="h2"
            variant="title-small"
            weight="bold"
            color={supportsLoad ? undefined : 'secondary'}
          >
            {title}
          </Text>
          <Text as="p" color="secondary">
            {description}
          </Text>
        </div>
      </CardBody>
    </Card>
  );
}
export function TemplateEditorIntro(props: EditorIntroProps) {
  const { t } = useTranslationRef(scaffolderTranslationRef);

  return (
    <div style={props.style}>
      <Text
        as="h2"
        variant="title-medium"
        weight="bold"
        className={styles.introText}
      >
        {t('templateEditorPage.templateEditorIntro.title')}
      </Text>
      <div className={styles.gridRoot}>
        <div className={styles.cardGrid}>
          <ActionCard
            title={t('templateEditorPage.templateEditorIntro.loadLocal.title')}
            description={t(
              'templateEditorPage.templateEditorIntro.loadLocal.description',
            )}
            requireLoad
            Icon={RiUploadLine}
            action={() => props.onSelect?.('local')}
          />
          <ActionCard
            title={t(
              'templateEditorPage.templateEditorIntro.createLocal.title',
            )}
            description={t(
              'templateEditorPage.templateEditorIntro.createLocal.description',
            )}
            requireLoad
            action={() => props.onSelect?.('create-template')}
            Icon={RiFolderAddLine}
          />

          <ActionCard
            title={t('templateEditorPage.templateEditorIntro.formEditor.title')}
            description={t(
              'templateEditorPage.templateEditorIntro.formEditor.description',
            )}
            Icon={RiFileListLine}
            action={() => props.onSelect?.('form')}
          />

          <ActionCard
            title={t(
              'templateEditorPage.templateEditorIntro.fieldExplorer.title',
            )}
            description={t(
              'templateEditorPage.templateEditorIntro.fieldExplorer.description',
            )}
            Icon={RiListUnordered}
            action={() => props.onSelect?.('field-explorer')}
          />
        </div>
      </div>
    </div>
  );
}
