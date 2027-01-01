/*
 * Copyright 2024 The Backstage Authors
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

import { ReactNode, useState } from 'react';

import { makeStyles } from '@material-ui/core/styles';
import Drawer from '@material-ui/core/Drawer';
import {
  Box,
  Button,
  ButtonIcon,
  ButtonLink,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  Flex,
  Text,
  Tooltip,
  TooltipTrigger,
} from '@backstage/ui';
import { RiFileTextLine, RiFunctions, RiPuzzle2Line } from '@remixicon/react';

import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { FieldExtensionOptions } from '@backstage/plugin-scaffolder-react';

import { ActionPageContent } from '../../../components/ActionsPage/ActionsPage';
import { scaffolderTranslationRef } from '../../../translation';
import { CustomFieldPlayground } from './CustomFieldPlayground';
import { TemplatingExtensionsPageContent } from '../../../components/TemplatingExtensionsPage/TemplatingExtensionsPage';
import styles from './TemplateEditorToolbar.module.css';

const useStyles = makeStyles(
  theme => ({
    paper: {
      width: '90%',
      padding: theme.spacing(2),
      backgroundColor: theme.palette.background.default,
      [theme.breakpoints.up('sm')]: {
        width: '70%',
      },
      [theme.breakpoints.up('md')]: {
        width: '50%',
      },
    },
  }),
  { name: 'ScaffolderTemplateEditorToolbar' },
);

export function TemplateEditorToolbar(props: {
  children?: ReactNode;
  fieldExtensions?: FieldExtensionOptions<any, any>[];
}) {
  const { children, fieldExtensions } = props;
  const classes = useStyles();
  const { t } = useTranslationRef(scaffolderTranslationRef);
  const [showFieldsDrawer, setShowFieldsDrawer] = useState(false);
  const [showActionsDrawer, setShowActionsDrawer] = useState(false);
  const [showExtensionsDrawer, setShowExtensionsDrawer] = useState(false);
  const [showPublishModal, setShowPublishModal] = useState(false);

  return (
    <>
      <Box as="header" bg="neutral" className={styles.toolbar}>
        <div className={styles.toolbarCustomActions}>{children}</div>
        <Flex align="center" gap="1">
          <TooltipTrigger>
            <ButtonIcon
              variant="tertiary"
              size="medium"
              icon={<RiPuzzle2Line />}
              aria-label={t('templateEditorToolbar.customFieldExplorerTooltip')}
              onPress={() => setShowFieldsDrawer(true)}
            />
            <Tooltip>
              {t('templateEditorToolbar.customFieldExplorerTooltip')}
            </Tooltip>
          </TooltipTrigger>
          <TooltipTrigger>
            <ButtonIcon
              variant="tertiary"
              size="medium"
              icon={<RiFileTextLine />}
              aria-label={t(
                'templateEditorToolbar.installedActionsDocumentationTooltip',
              )}
              onPress={() => setShowActionsDrawer(true)}
            />
            <Tooltip>
              {t('templateEditorToolbar.installedActionsDocumentationTooltip')}
            </Tooltip>
          </TooltipTrigger>
          <TooltipTrigger>
            <ButtonIcon
              variant="tertiary"
              size="medium"
              icon={<RiFunctions />}
              aria-label={t(
                'templateEditorToolbar.templatingExtensionsDocumentationTooltip',
              )}
              onPress={() => setShowExtensionsDrawer(true)}
            />
            <Tooltip>
              {t(
                'templateEditorToolbar.templatingExtensionsDocumentationTooltip',
              )}
            </Tooltip>
          </TooltipTrigger>
          <Button
            variant="tertiary"
            size="medium"
            onPress={() => setShowPublishModal(true)}
          >
            {t('templateEditorToolbar.addToCatalogButton')}
          </Button>
        </Flex>
      </Box>
      <Drawer
        classes={{ paper: classes.paper }}
        anchor="right"
        open={showFieldsDrawer}
        onClose={() => setShowFieldsDrawer(false)}
      >
        <CustomFieldPlayground fieldExtensions={fieldExtensions} />
      </Drawer>
      <Drawer
        classes={{ paper: classes.paper }}
        anchor="right"
        open={showActionsDrawer}
        onClose={() => setShowActionsDrawer(false)}
      >
        <ActionPageContent />
      </Drawer>
      <Drawer
        classes={{ paper: classes.paper }}
        anchor="right"
        open={showExtensionsDrawer}
        onClose={() => setShowExtensionsDrawer(false)}
      >
        <TemplatingExtensionsPageContent />
      </Drawer>
      <Dialog
        isOpen={showPublishModal}
        onOpenChange={setShowPublishModal}
        width={600}
      >
        <DialogHeader>
          {t('templateEditorToolbar.addToCatalogDialogTitle')}
        </DialogHeader>
        <DialogBody>
          <Text as="p">
            {t(
              'templateEditorToolbar.addToCatalogDialogContent.stepsIntroduction',
            )}
          </Text>
          <ul className={styles.steps}>
            {t('templateEditorToolbar.addToCatalogDialogContent.stepsListItems')
              .split('\n')
              .map((step, index) => (
                <li key={index}>
                  <Text>{step}</Text>
                </li>
              ))}
          </ul>
        </DialogBody>
        <DialogFooter>
          <ButtonLink
            href={t(
              'templateEditorToolbar.addToCatalogDialogActions.documentationUrl',
            )}
            target="_blank"
          >
            {t(
              'templateEditorToolbar.addToCatalogDialogActions.documentationButton',
            )}
          </ButtonLink>
        </DialogFooter>
      </Dialog>
    </>
  );
}
