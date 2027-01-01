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
  ButtonIcon,
  Flex,
  Separator,
  Tooltip,
  TooltipTrigger,
} from '@backstage/ui';
import { RiCloseLine, RiRefreshLine, RiSaveLine } from '@remixicon/react';
import { useDirectoryEditor } from './DirectoryEditorContext';
import { FileBrowser } from '../../../components/FileBrowser';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import { scaffolderTranslationRef } from '../../../translation';
import styles from './TemplateEditorBrowser.module.css';

/** The local file browser for the template editor */
export function TemplateEditorBrowser(props: { onClose?: () => void }) {
  const directoryEditor = useDirectoryEditor();
  const changedFiles = directoryEditor?.files.filter(file => file.dirty);
  const { t } = useTranslationRef(scaffolderTranslationRef);

  const handleClose = () => {
    if (!props.onClose) {
      return;
    }
    if (changedFiles?.length) {
      // eslint-disable-next-line no-alert
      const accepted = window.confirm(
        t('templateEditorPage.templateEditorBrowser.closeConfirmMessage'),
      );
      if (!accepted) {
        return;
      }
    }
    props.onClose();
  };

  if (!directoryEditor) {
    return null;
  }

  return (
    <>
      <Flex align="center" gap="1" p="1">
        <TooltipTrigger>
          <ButtonIcon
            variant="tertiary"
            size="medium"
            icon={<RiSaveLine />}
            aria-label={t(
              'templateEditorPage.templateEditorBrowser.saveIconTooltip',
            )}
            isDisabled={directoryEditor.files.every(file => !file.dirty)}
            onPress={() => directoryEditor.save()}
          />
          <Tooltip>
            {t('templateEditorPage.templateEditorBrowser.saveIconTooltip')}
          </Tooltip>
        </TooltipTrigger>
        <TooltipTrigger>
          <ButtonIcon
            variant="tertiary"
            size="medium"
            icon={<RiRefreshLine />}
            aria-label={t(
              'templateEditorPage.templateEditorBrowser.reloadIconTooltip',
            )}
            onPress={() => directoryEditor.reload()}
          />
          <Tooltip>
            {t('templateEditorPage.templateEditorBrowser.reloadIconTooltip')}
          </Tooltip>
        </TooltipTrigger>
        <TooltipTrigger>
          <ButtonIcon
            className={styles.closeButton}
            variant="tertiary"
            size="medium"
            icon={<RiCloseLine />}
            aria-label={t(
              'templateEditorPage.templateEditorBrowser.closeIconTooltip',
            )}
            onPress={handleClose}
          />
          <Tooltip>
            {t('templateEditorPage.templateEditorBrowser.closeIconTooltip')}
          </Tooltip>
        </TooltipTrigger>
      </Flex>
      <Separator />
      <FileBrowser
        selected={directoryEditor.selectedFile?.path ?? ''}
        onSelect={directoryEditor.setSelectedFile}
        filePaths={directoryEditor.files.map(file => file.path) ?? []}
      />
    </>
  );
}
