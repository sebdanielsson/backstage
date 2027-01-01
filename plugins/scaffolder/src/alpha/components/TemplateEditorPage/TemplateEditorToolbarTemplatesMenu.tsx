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

import { Entity } from '@backstage/catalog-model';
import { Button, Menu, MenuItem, MenuTrigger } from '@backstage/ui';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { RiCheckLine } from '@remixicon/react';
import { scaffolderTranslationRef } from '../../../translation';
import styles from './TemplateEditorToolbarTemplatesMenu.module.css';

export type TemplateOption = {
  label: string;
  value: Entity;
};

export function TemplateEditorToolbarTemplatesMenu(props: {
  options: TemplateOption[];
  selectedOption?: TemplateOption;
  onSelectOption: (option: TemplateOption) => void;
}) {
  const { options, selectedOption, onSelectOption } = props;
  const { t } = useTranslationRef(scaffolderTranslationRef);
  const selectedIndex = options.findIndex(
    option => option.value === selectedOption?.value,
  );

  return (
    <MenuTrigger>
      <Button variant="tertiary" size="medium">
        {t('templateEditorToolbarTemplatesMenu.button')}
      </Button>
      <Menu
        placement="bottom start"
        maxHeight="240px"
        style={{
          // Without a set width, the menu keeps moving when long titles wrap
          width: 'max-content',
          maxWidth: 'min(30rem, calc(100vw - 4rem))',
        }}
        selectionMode="single"
        selectedKeys={[String(selectedIndex)]}
      >
        {options.map((option, index) => (
          <MenuItem
            key={index}
            id={String(index)}
            textValue={option.label}
            className={styles.item}
            iconStart={
              <RiCheckLine
                className={styles.check}
                visibility={index === selectedIndex ? 'visible' : 'hidden'}
              />
            }
            onAction={() => onSelectOption(option)}
          >
            {option.label}
          </MenuItem>
        ))}
      </Menu>
    </MenuTrigger>
  );
}
