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

import { JSX } from 'react';
import { Alert, Button } from '@backstage/ui';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';

import { TechDocsBuildLogs } from './TechDocsBuildLogs';
import { TechDocsNotFound } from './TechDocsNotFound';
import { useTechDocsReader } from './TechDocsReaderProvider';
import { techdocsTranslationRef } from '../../translation';

export const TechDocsStateIndicator = () => {
  let StateAlert: JSX.Element | null = null;
  const { t } = useTranslationRef(techdocsTranslationRef);

  const { state, contentReload, syncErrorMessage, buildLog } =
    useTechDocsReader();

  if (state === 'INITIAL_BUILD') {
    StateAlert = (
      <Alert
        role="alert"
        mb="4"
        status="info"
        isPending
        customActions={<TechDocsBuildLogs buildLog={buildLog} />}
        title={t('stateIndicator.initialBuild.message')}
      />
    );
  }

  if (state === 'CONTENT_STALE_REFRESHING') {
    StateAlert = (
      <Alert
        role="alert"
        mb="4"
        status="info"
        isPending
        customActions={<TechDocsBuildLogs buildLog={buildLog} />}
        title={t('stateIndicator.contentStaleRefreshing.message')}
      />
    );
  }

  if (state === 'CONTENT_STALE_READY') {
    StateAlert = (
      <Alert
        role="alert"
        mb="4"
        status="success"
        icon
        customActions={
          <Button variant="secondary" onPress={() => contentReload()}>
            {t('stateIndicator.contentStaleReady.refreshButton')}
          </Button>
        }
        title={t('stateIndicator.contentStaleReady.message')}
      />
    );
  }

  if (state === 'CONTENT_STALE_ERROR') {
    StateAlert = (
      <Alert
        role="alert"
        mb="4"
        status="danger"
        icon
        customActions={<TechDocsBuildLogs buildLog={buildLog} />}
        title={t('stateIndicator.contentStaleError.message')}
        description={syncErrorMessage}
      />
    );
  }

  if (state === 'CONTENT_NOT_FOUND') {
    StateAlert = (
      <>
        {syncErrorMessage && (
          <Alert
            role="alert"
            mb="4"
            status="danger"
            icon
            customActions={<TechDocsBuildLogs buildLog={buildLog} />}
            title={t('stateIndicator.contentStaleError.message')}
            description={syncErrorMessage}
          />
        )}
        <TechDocsNotFound />
      </>
    );
  }

  return StateAlert;
};
