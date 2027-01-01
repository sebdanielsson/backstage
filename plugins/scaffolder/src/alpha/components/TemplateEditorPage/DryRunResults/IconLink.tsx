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
import { Flex } from '@backstage/ui';
import { RiGlobalLine } from '@remixicon/react';

import { IconComponent } from '@backstage/core-plugin-api';
import { Link, LinkProps } from '@backstage/core-components';
import styles from './IconLink.module.css';

export const IconLink = (
  props: {
    href: string;
    text?: string;
    Icon?: IconComponent;
  } & Omit<LinkProps, 'to'>,
) => {
  const { href, text, Icon, ...linkProps } = props;

  return (
    <Flex align="center" gap="2">
      <span className={styles.icon}>
        {Icon ? <Icon fontSize="inherit" /> : <RiGlobalLine />}
      </span>
      <Link to={href} {...linkProps}>
        {text || href}
      </Link>
    </Flex>
  );
};
