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
import { Box, List, ListRow, Text } from '@backstage/ui';
import { RiInputMethodFill, RiSettings3Fill } from '@remixicon/react';
import { Fragment, ReactElement } from 'react';
import {
  TranslationFunction,
  useTranslationRef,
} from '@backstage/core-plugin-api/alpha';
import { scaffolderTranslationRef } from '../../translation';

import styles from './OwnerListPicker.module.css';

export type ButtonGroup = {
  name: string;
  items: {
    id: 'owned' | 'starred' | 'all';
    label: string;
    icon?: ReactElement;
  }[];
};

function getFilterGroups(
  t: TranslationFunction<typeof scaffolderTranslationRef.T>,
): ButtonGroup[] {
  return [
    {
      name: t('ownerListPicker.title'),
      items: [
        {
          id: 'owned',
          label: t('ownerListPicker.options.owned'),
          icon: <RiSettings3Fill />,
        },
        {
          id: 'all',
          label: t('ownerListPicker.options.all'),
          icon: <RiInputMethodFill />,
        },
      ],
    },
  ];
}

export const OwnerListPicker = (props: {
  filter: string;
  onSelectOwner: (id: 'owned' | 'all') => void;
}) => {
  const { filter, onSelectOwner } = props;
  const { t } = useTranslationRef(scaffolderTranslationRef);

  const filterGroups = getFilterGroups(t);
  return (
    <div className={styles.root}>
      {filterGroups.map(group => (
        <Fragment key={group.name}>
          <Text variant="body-small" weight="bold" className={styles.title}>
            {group.name}
          </Text>
          <Box bg="neutral" className={styles.group}>
            <List
              aria-label={group.name}
              selectionMode="single"
              selectionBehavior="toggle"
              disallowEmptySelection
              selectedKeys={[filter]}
              onSelectionChange={selection => {
                const [id] = selection;
                onSelectOwner(id as 'owned' | 'all');
              }}
            >
              {group.items.map(item => (
                <ListRow
                  key={item.id}
                  id={item.id}
                  icon={item.icon}
                  className={styles.item}
                  data-testid={`owner-picker-${item.id}`}
                >
                  {item.label}
                </ListRow>
              ))}
            </List>
          </Box>
        </Fragment>
      ))}
    </div>
  );
};
