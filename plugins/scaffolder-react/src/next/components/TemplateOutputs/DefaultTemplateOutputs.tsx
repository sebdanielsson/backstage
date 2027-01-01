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
import { InfoCard, MarkdownContent } from '@backstage/core-components';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import {
  ScaffolderOutputText,
  ScaffolderTaskOutput,
} from '@backstage/plugin-scaffolder-react';
import { Box, Flex } from '@backstage/ui';
import { useEffect, useMemo, useState } from 'react';

import { scaffolderReactTranslationRef } from '../../../translation';
import { LinkOutputs } from './LinkOutputs';
import { TextOutputs } from './TextOutputs';
import styles from './DefaultTemplateOutputs.module.css';

/**
 * The DefaultOutputs renderer for the scaffolder task output
 *
 * @alpha
 */
export const DefaultTemplateOutputs = (props: {
  output?: ScaffolderTaskOutput;
}) => {
  const { t } = useTranslationRef(scaffolderReactTranslationRef);
  const { output } = props;
  const [textOutputIndex, setTextOutputIndex] = useState<number | undefined>(
    undefined,
  );

  useEffect(() => {
    if (textOutputIndex === undefined && output?.text) {
      const defaultIndex = output.text.findIndex(
        (text: ScaffolderOutputText) => text.default,
      );
      setTextOutputIndex(defaultIndex >= 0 ? defaultIndex : 0);
    }
  }, [textOutputIndex, output]);

  const textOutput = useMemo(
    () =>
      textOutputIndex !== undefined ? output?.text?.[textOutputIndex] : null,
    [output, textOutputIndex],
  );

  if (!output) {
    return null;
  }

  const displayTextButtons = (output.text || []).length > 1;
  const emptyOutput = (output.links || []).length === 0 && !displayTextButtons;

  return (
    <>
      {!emptyOutput ? (
        <Box pb="4" data-testid="output-box">
          <Flex
            bg="neutral"
            p="4"
            justify="center"
            gap="4"
            className={styles.buttons}
          >
            {displayTextButtons && (
              <TextOutputs
                data-testid="text-outputs"
                output={output}
                index={textOutputIndex}
                setIndex={setTextOutputIndex}
              />
            )}
            <LinkOutputs output={output} />
          </Flex>
        </Box>
      ) : null}
      {textOutput ? (
        <Box pb="4" data-testid="text-output-box">
          <InfoCard
            title={textOutput.title ?? t('templateOutputs.title')}
            noPadding
            titleTypographyProps={{ component: 'h2' }}
          >
            <Box p="4" className={styles.text}>
              <MarkdownContent content={textOutput.content ?? ''} />
            </Box>
          </InfoCard>
        </Box>
      ) : null}
    </>
  );
};
