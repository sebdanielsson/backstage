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

import {
  Accordion,
  AccordionPanel,
  AccordionTrigger,
  Separator,
} from '@backstage/ui';
import { usePrevious } from '@react-hookz/web';
import { useEffect, useState } from 'react';
import { useDryRun } from '../DryRunContext';
import { DryRunResultsList } from './DryRunResultsList';
import { DryRunResultsView } from './DryRunResultsView';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import { scaffolderTranslationRef } from '../../../../translation';
import styles from './DryRunResults.module.css';

export function DryRunResults() {
  const dryRun = useDryRun();
  const [expanded, setExpanded] = useState(false);
  const { t } = useTranslationRef(scaffolderTranslationRef);

  const resultsLength = dryRun.results.length;
  const prevResultsLength = usePrevious(resultsLength);
  useEffect(() => {
    if (prevResultsLength === 0 && resultsLength === 1) {
      setExpanded(true);
    } else if (prevResultsLength === 1 && resultsLength === 0) {
      setExpanded(false);
    }
  }, [prevResultsLength, resultsLength]);

  return (
    <Accordion
      className={styles.root}
      isExpanded={expanded}
      onExpandedChange={setExpanded}
      hidden={resultsLength === 0}
    >
      <AccordionTrigger
        className={styles.header}
        title={t('templateEditorPage.dryRunResults.title')}
      />
      <AccordionPanel style={{ paddingTop: 0 }}>
        <Separator />
        <div className={styles.content}>
          <DryRunResultsList />
          <Separator orientation="vertical" />
          <DryRunResultsView />
        </div>
      </AccordionPanel>
    </Accordion>
  );
}
