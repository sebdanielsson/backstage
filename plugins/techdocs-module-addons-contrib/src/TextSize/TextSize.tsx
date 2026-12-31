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

import { useEffect, useState } from 'react';
import { ButtonIcon, Flex, Slider } from '@backstage/ui';
import { RiAddLine, RiSubtractLine } from '@remixicon/react';

import { useShadowRootElements } from '@backstage/plugin-techdocs-react';

import styles from './TextSize.module.css';

const settings = {
  key: 'techdocs.addons.settings.textsize',
  defaultValue: 100,
};

// The sizes that the buttons step between
const sizes = [90, 100, 115, 130, 150];
const min = sizes[0];
const max = sizes[sizes.length - 1];

export const TextSizeAddon = () => {
  const [body] = useShadowRootElements(['body']);

  const [value, setValue] = useState<number>(() => {
    const initialValue = localStorage?.getItem(settings.key);
    return initialValue ? parseInt(initialValue, 10) : settings.defaultValue;
  });

  const handleChange = (newValue: number) => {
    setValue(newValue);
    localStorage?.setItem(settings.key, String(newValue));
  };

  useEffect(() => {
    if (!body) return;
    body.style.setProperty('--md-typeset-font-size', `${value / 100}rem`);
  }, [body, value]);

  return (
    <Flex align="end" gap="2" className={styles.root}>
      <ButtonIcon
        variant="tertiary"
        icon={<RiSubtractLine />}
        isDisabled={value <= min}
        onPress={() =>
          handleChange(sizes.findLast(size => size < value) ?? min)
        }
        aria-label="Decrease text size"
      />
      <Slider
        className={styles.slider}
        label="Text size"
        value={value}
        minValue={min}
        maxValue={max}
        step={5}
        formatOptions={{ style: 'unit', unit: 'percent' }}
        onChange={handleChange}
      />
      <ButtonIcon
        variant="tertiary"
        icon={<RiAddLine />}
        isDisabled={value >= max}
        onPress={() => handleChange(sizes.find(size => size > value) ?? max)}
        aria-label="Increase text size"
      />
    </Flex>
  );
};
