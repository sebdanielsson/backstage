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

import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { Checkbox, Text } from '@backstage/ui';
import { RiMapPin2Fill } from '@remixicon/react';
import partition from 'lodash/partition';
import { useCallback, useState } from 'react';

import { AnalyzeResult } from '../../api';
import { catalogImportTranslationRef } from '../../translation';
import { BackButton, ButtonRow, NextButton } from '../Buttons';
import { EntityListComponent } from '../EntityListComponent';
import { PrepareResult } from '../useImportState';
import styles from './StepPrepareSelectLocations.module.css';

type Props = {
  analyzeResult: Extract<AnalyzeResult, { type: 'locations' }>;
  prepareResult?: PrepareResult;
  onPrepare: (result: PrepareResult) => void;
  onGoBack?: () => void;
};

/**
 * A form that lets a user select one of a list of locations to import
 *
 * @param analyzeResult - the result of the analysis
 * @param prepareResult - the selectected locations from a previous step
 * @param onPrepare - called after the selection
 * @param onGoBack - called to go back to the previous step
 */
export const StepPrepareSelectLocations = ({
  analyzeResult,
  prepareResult,
  onPrepare,
  onGoBack,
}: Props) => {
  const { t } = useTranslationRef(catalogImportTranslationRef);

  const [selectedUrls, setSelectedUrls] = useState<string[]>(
    prepareResult?.locations.map(l => l.target) || [],
  );

  const [existingLocations, locations] = partition(
    analyzeResult?.locations,
    l => l.exists,
  );

  const handleResult = useCallback(async () => {
    onPrepare({
      type: 'locations',
      locations: locations.filter((l: any) => selectedUrls.includes(l.target)),
    });
  }, [locations, onPrepare, selectedUrls]);

  const toggleLocation = (url: string) => {
    setSelectedUrls(urls =>
      urls.includes(url) ? urls.filter(u => u !== url) : urls.concat(url),
    );
  };

  const onSelectAll = () => {
    setSelectedUrls(urls =>
      urls.length < locations.length ? locations.map(l => l.target) : [],
    );
  };

  return (
    <>
      {locations.length > 0 && (
        <>
          <Text as="p" variant="body-large">
            {t('stepPrepareSelectLocations.locations.description')}
          </Text>
          <EntityListComponent
            firstListItem={
              <li className={styles.selectAll}>
                <Checkbox
                  className={styles.checkbox}
                  isSelected={selectedUrls.length === locations.length}
                  isIndeterminate={
                    selectedUrls.length > 0 &&
                    selectedUrls.length < locations.length
                  }
                  onChange={onSelectAll}
                >
                  {t('stepPrepareSelectLocations.locations.selectAll')}
                </Checkbox>
              </li>
            }
            locations={locations}
            locationListItemIcon={target => (
              <Checkbox
                className={styles.checkbox}
                aria-label={target}
                isSelected={selectedUrls.includes(target)}
                onChange={() => toggleLocation(target)}
              />
            )}
            collapsed
          />
        </>
      )}

      {existingLocations.length > 0 && (
        <>
          <Text as="p" variant="body-large">
            {t('stepPrepareSelectLocations.existingLocations.description')}
          </Text>
          <EntityListComponent
            locations={existingLocations}
            locationListItemIcon={() => <RiMapPin2Fill />}
            withLinks
            collapsed
          />
        </>
      )}

      <ButtonRow>
        {onGoBack && <BackButton onClick={onGoBack} />}
        <NextButton disabled={selectedUrls.length === 0} onClick={handleResult}>
          {t('stepPrepareSelectLocations.nextButtonText')}
        </NextButton>
      </ButtonRow>
    </>
  );
};
