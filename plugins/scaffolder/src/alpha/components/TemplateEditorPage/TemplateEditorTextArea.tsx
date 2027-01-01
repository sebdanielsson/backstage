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

import { StreamLanguage } from '@codemirror/language';
import { yaml as yamlSupport } from '@codemirror/legacy-modes/mode/yaml';
import { showPanel } from '@codemirror/view';
import { Box, ButtonIcon, Text, Tooltip, TooltipTrigger } from '@backstage/ui';
import { useKeyboardEvent } from '@react-hookz/web';
import { RiRefreshLine, RiSaveLine } from '@remixicon/react';
import CodeMirror from '@uiw/react-codemirror';
import { useMemo } from 'react';
import { useDirectoryEditor } from './DirectoryEditorContext';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import { scaffolderTranslationRef } from '../../../translation';
import styles from './TemplateEditorTextArea.module.css';

/** A wrapper around CodeMirror with an error panel and extra actions available */
export function TemplateEditorTextArea(props: {
  content?: string;
  onUpdate?: (content: string) => void;
  errorText?: string;
  onSave?: () => void;
  onReload?: () => void;
}) {
  const { errorText } = props;
  const { t } = useTranslationRef(scaffolderTranslationRef);

  const panelExtension = useMemo(() => {
    if (!errorText) {
      return showPanel.of(null);
    }

    const dom = document.createElement('div');
    dom.classList.add(styles.errorPanel);
    dom.textContent = errorText;
    return showPanel.of(() => ({ dom, bottom: true }));
  }, [errorText]);

  useKeyboardEvent(
    e => e.key === 's' && (e.ctrlKey || e.metaKey),
    e => {
      e.preventDefault();
      if (props.onSave) {
        props.onSave();
      }
    },
  );

  return (
    <div className={styles.container}>
      <CodeMirror
        className={styles.codeMirror}
        theme="dark"
        height="100%"
        extensions={[StreamLanguage.define(yamlSupport), panelExtension]}
        value={props.content}
        onChange={props.onUpdate}
      />
      {(props.onSave || props.onReload) && (
        <Box bg="neutral" className={styles.floatingButtons}>
          {props.onSave && (
            <TooltipTrigger>
              <ButtonIcon
                variant="tertiary"
                size="medium"
                icon={<RiSaveLine />}
                aria-label={t(
                  'templateEditorPage.templateEditorTextArea.saveIconTooltip',
                )}
                onPress={() => props.onSave?.()}
              />
              <Tooltip>
                {t('templateEditorPage.templateEditorTextArea.saveIconTooltip')}
              </Tooltip>
            </TooltipTrigger>
          )}
          {props.onReload && (
            <TooltipTrigger>
              <ButtonIcon
                variant="tertiary"
                size="medium"
                icon={<RiRefreshLine />}
                aria-label={t(
                  'templateEditorPage.templateEditorTextArea.refreshIconTooltip',
                )}
                onPress={() => props.onReload?.()}
              />
              <Tooltip>
                {t(
                  'templateEditorPage.templateEditorTextArea.refreshIconTooltip',
                )}
              </Tooltip>
            </TooltipTrigger>
          )}
        </Box>
      )}
    </div>
  );
}

/** A version of the TemplateEditorTextArea that is connected to the DirectoryEditor context */
export function TemplateEditorDirectoryEditorTextArea(props: {
  errorText?: string;
}) {
  const directoryEditor = useDirectoryEditor();
  const { t } = useTranslationRef(scaffolderTranslationRef);

  if (!directoryEditor) {
    return (
      <Text as="p" color="secondary" className={styles.typography}>
        {t('templateEditorPage.templateEditorTextArea.emptyStateParagraph')}
      </Text>
    );
  }

  const actions = directoryEditor?.selectedFile?.dirty
    ? {
        onSave: () => directoryEditor.save(),
        onReload: () => directoryEditor.reload(),
      }
    : {
        onReload: () => directoryEditor.reload(),
      };

  return (
    <TemplateEditorTextArea
      errorText={props.errorText}
      content={directoryEditor.selectedFile?.content}
      onUpdate={content =>
        directoryEditor?.selectedFile?.updateContent(content)
      }
      {...actions}
    />
  );
}

TemplateEditorTextArea.DirectoryEditor = TemplateEditorDirectoryEditorTextArea;
