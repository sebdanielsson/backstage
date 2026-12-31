/*
 * Copyright 2027 The Backstage Authors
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

import { sidebarConfig } from '@backstage/core-components';
import { Avatar } from '@backstage/ui';
import { RiUserFill } from '@remixicon/react';
import styles from './UserAvatar.module.css';

type Props = {
  size?: number;
  picture: string | undefined;
  name: string | undefined;
  label?: string;
};

export const UserAvatar = ({ size, picture, name = '', label }: Props) => {
  const pixels = size || sidebarConfig.iconSize;
  const style = { width: pixels, height: pixels };

  if (!picture) {
    return (
      <div className={`${styles.avatar} ${styles.placeholder}`} style={style}>
        <RiUserFill aria-hidden="true" />
      </div>
    );
  }

  return (
    <Avatar
      src={picture}
      name={name}
      size={pixels < 32 ? 'small' : 'medium'}
      className={styles.avatar}
      style={style}
      aria-label={label}
      purpose={label ? 'informative' : 'decoration'}
    />
  );
};
