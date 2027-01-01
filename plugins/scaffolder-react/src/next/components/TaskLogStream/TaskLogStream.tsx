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
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import { ButtonIcon, Tooltip, TooltipTrigger } from '@backstage/ui';
import { LogViewer } from '@backstage/ui-log-viewer';
import { RiDownloadLine } from '@remixicon/react';
import { useDownloadLogs } from '../../hooks/useDownloadLogs';
import { scaffolderReactTranslationRef } from '../../../translation';
import styles from './TaskLogStream.module.css';

/**
 * The text of the event stream
 *
 * @alpha
 */
export const TaskLogStream = (props: { logs: { [k: string]: string[] } }) => {
  const { t } = useTranslationRef(scaffolderReactTranslationRef);
  const onDownloadLogs = useDownloadLogs(props.logs);

  return (
    <div className={styles.root}>
      <LogViewer
        lineLinks
        customActions={
          <TooltipTrigger>
            <ButtonIcon
              size="small"
              variant="tertiary"
              aria-label={t('taskLogStream.downloadButtonTitle')}
              icon={<RiDownloadLine />}
              onPress={onDownloadLogs}
            />
            <Tooltip>{t('taskLogStream.downloadButtonTitle')}</Tooltip>
          </TooltipTrigger>
        }
        text={Object.values(props.logs)
          .map(l => l.join('\n'))
          .filter(Boolean)
          .join('\n')}
      />
    </div>
  );
};
