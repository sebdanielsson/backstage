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
import { IconComponent, useApp } from '@backstage/core-plugin-api';
import { Button, Text } from '@backstage/ui';
import classnames from 'classnames';
import { RiFileTextLine } from '@remixicon/react';
import { ScaffolderTaskOutput } from '../../../api';
import styles from './DefaultTemplateOutputs.module.css';

const DefaultIcon: IconComponent = () => <RiFileTextLine />;

export const TextOutputs = (props: {
  output: ScaffolderTaskOutput;
  index?: number;
  setIndex?: (index: number | undefined) => void;
}) => {
  const {
    output: { text = [] },
    index,
    setIndex,
  } = props;

  const app = useApp();

  const iconResolver = (key?: string): IconComponent =>
    app.getSystemIcon(key!) ?? DefaultIcon;

  return (
    <>
      {text
        .filter(({ content }) => content !== undefined)
        .map(({ title, icon }, i) => {
          const Icon = iconResolver(icon);
          return (
            <Button
              key={i}
              className={classnames(styles.button, {
                [styles.selected]: index === i,
              })}
              aria-pressed={index === i}
              iconStart={<Icon fontSize="small" />}
              onPress={() => {
                if (index !== i) {
                  setIndex?.(i);
                }
              }}
              variant={index === i ? 'secondary' : 'tertiary'}
            >
              <Text
                as="span"
                variant="body-medium"
                weight="bold"
                title={title}
                truncate
              >
                {title}
              </Text>
            </Button>
          );
        })}
    </>
  );
};
