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

import { errorApiRef, useApi } from '@backstage/core-plugin-api';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { Text, TextField } from '@backstage/ui';
import { useCallback, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { AnalyzeResult, catalogImportApiRef } from '../../api';
import { catalogImportTranslationRef } from '../../translation';
import { ButtonRow, NextButton } from '../Buttons';
import { ImportFlows, PrepareResult } from '../useImportState';
import styles from './StepInitAnalyzeUrl.module.css';

type FormData = {
  url: string;
};

/**
 * Props for {@link StepInitAnalyzeUrl}.
 *
 * @public
 */
export interface StepInitAnalyzeUrlProps {
  onAnalysis: (
    flow: ImportFlows,
    url: string,
    result: AnalyzeResult,
    opts?: { prepareResult?: PrepareResult },
  ) => void;
  disablePullRequest?: boolean;
  analysisUrl?: string;
  exampleLocationUrl?: string;
}

/**
 * A form that lets the user input a url and analyze it for existing locations or potential entities.
 *
 * @param onAnalysis - is called when the analysis was successful
 * @param analysisUrl - a url that can be used as a default value
 * @param disablePullRequest - if true, repositories without entities will abort the wizard
 * @public
 */
export const StepInitAnalyzeUrl = (props: StepInitAnalyzeUrlProps) => {
  const { t } = useTranslationRef(catalogImportTranslationRef);
  const {
    onAnalysis,
    analysisUrl = '',
    disablePullRequest = false,
    exampleLocationUrl = 'https://github.com/backstage/backstage/blob/master/catalog-info.yaml',
  } = props;

  const errorApi = useApi(errorApiRef);
  const catalogImportApi = useApi(catalogImportApiRef);

  const {
    control,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<FormData>({
    mode: 'onTouched',
    defaultValues: {
      url: analysisUrl,
    },
  });

  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const handleResult = useCallback(
    async ({ url }: FormData) => {
      // A pending button is not a submit button, so Enter would submit again
      if (submitted) {
        return;
      }
      setSubmitted(true);

      try {
        const analysisResult = await catalogImportApi.analyzeUrl(url);

        switch (analysisResult.type) {
          case 'repository':
            if (
              !disablePullRequest &&
              analysisResult.generatedEntities.length > 0
            ) {
              onAnalysis('no-location', url, analysisResult);
            } else {
              setError(t('stepInitAnalyzeUrl.error.repository'));
              setSubmitted(false);
            }
            break;

          case 'locations': {
            if (analysisResult.locations.length === 1) {
              onAnalysis('single-location', url, analysisResult, {
                prepareResult: analysisResult,
              });
            } else if (analysisResult.locations.length > 1) {
              onAnalysis('multiple-locations', url, analysisResult);
            } else {
              setError(t('stepInitAnalyzeUrl.error.locations'));
              setSubmitted(false);
            }
            break;
          }

          default: {
            const err = t('stepInitAnalyzeUrl.error.default', {
              type: (analysisResult as any).type,
            });
            setError(err);
            setSubmitted(false);

            errorApi.post(new Error(err));
            break;
          }
        }
      } catch (e: any) {
        setError(e?.body?.error?.message ?? e.message);
        setSubmitted(false);
      }
    },
    [catalogImportApi, disablePullRequest, errorApi, onAnalysis, submitted, t],
  );

  return (
    <form onSubmit={handleSubmit(handleResult)}>
      <Controller
        name="url"
        control={control}
        rules={{
          required: true,
          validate: {
            httpsValidator: (value: any) =>
              (typeof value === 'string' &&
                value.match(/^http[s]?:\/\//) !== null) ||
              t('stepInitAnalyzeUrl.error.url'),
          },
        }}
        render={({ field: { ref, ...field } }) => (
          <TextField
            {...field}
            // The form moves the focus to the input when the URL is invalid
            ref={element => ref(element?.querySelector('input'))}
            id="url"
            className={styles.url}
            label="URL"
            placeholder={exampleLocationUrl}
            description={t('stepInitAnalyzeUrl.urlHelperText')}
            isInvalid={Boolean(errors.url)}
            aria-describedby={errors.url ? 'url-error' : undefined}
            isRequired
            validationBehavior="aria"
          />
        )}
      />
      {errors.url && (
        <Text as="p" id="url-error" variant="body-small" color="danger">
          {errors.url.message}
        </Text>
      )}
      {error && (
        <Text as="p" variant="body-small" color="danger">
          {error}
        </Text>
      )}
      <ButtonRow>
        <NextButton
          disabled={Boolean(errors.url) || !watch('url')}
          loading={submitted}
          type="submit"
        >
          {t('stepInitAnalyzeUrl.nextButtonText')}
        </NextButton>
      </ButtonRow>
    </form>
  );
};
