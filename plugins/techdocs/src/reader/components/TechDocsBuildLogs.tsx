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

import { Button, ButtonIcon, Dialog, DialogBody } from '@backstage/ui';
import { LogViewer } from '@backstage/ui-log-viewer';
import { RiCloseLine } from '@remixicon/react';
import { useState } from 'react';
import { Heading } from 'react-aria-components';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import { techdocsTranslationRef } from '../../translation';
import styles from './TechDocsBuildLogs.module.css';

export const TechDocsBuildLogs = ({ buildLog }: { buildLog: string[] }) => {
  const [open, setOpen] = useState(false);
  const { t } = useTranslationRef(techdocsTranslationRef);

  return (
    <>
      <Button variant="secondary" onPress={() => setOpen(true)}>
        {t('buildLogs.showBuildLogs')}
      </Button>
      <Dialog width={1200} height="100%" isOpen={open} onOpenChange={setOpen}>
        {/* BUI's DialogHeader has a close button with a fixed English label */}
        <div className={styles.header}>
          <Heading slot="title" className={styles.title}>
            {t('buildLogs.title')}
          </Heading>
          <ButtonIcon
            variant="tertiary"
            size="medium"
            aria-label={t('buildLogs.closeDrawer')}
            onPress={() => setOpen(false)}
            icon={<RiCloseLine />}
          />
        </div>
        <DialogBody>
          <LogViewer
            text={buildLog.join('\n') || t('buildLogs.waitingForLogs')}
          />
        </DialogBody>
      </Dialog>
    </>
  );
};
