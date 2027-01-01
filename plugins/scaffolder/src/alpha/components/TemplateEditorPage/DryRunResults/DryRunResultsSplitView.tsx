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

import { Separator } from '@backstage/ui';
import { Children, ReactNode } from 'react';
import classNames from 'classnames';
import styles from './DryRunResultsSplitView.module.css';

export function DryRunResultsSplitView(props: { children: ReactNode }) {
  const childArray = Children.toArray(props.children);

  if (childArray.length !== 2) {
    throw new Error('must have exactly 2 children');
  }

  return (
    <div className={styles.root}>
      <div className={classNames(styles.child, styles.firstChild)}>
        {childArray[0]}
      </div>
      <Separator orientation="vertical" />
      <div className={styles.child}>{childArray[1]}</div>
    </div>
  );
}
