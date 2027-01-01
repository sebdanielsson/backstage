/*
 * Copyright 2020 The Backstage Authors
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

import { Link } from '@backstage/core-components';
import { IconComponent } from '@backstage/core-plugin-api';
import { RiGlobalLine } from '@remixicon/react';
import styles from './IconLink.module.css';

export function IconLink(props: {
  href: string;
  text?: string;
  Icon?: IconComponent;
}) {
  const { href, text, Icon } = props;

  return (
    <div className={styles.root}>
      <div className={styles.icon}>
        {Icon ? <Icon /> : <RiGlobalLine size="1em" />}
      </div>
      <div className={styles.link}>
        <Link to={href} target="_blank" rel="noopener">
          {text || href}
        </Link>
      </div>
    </div>
  );
}
