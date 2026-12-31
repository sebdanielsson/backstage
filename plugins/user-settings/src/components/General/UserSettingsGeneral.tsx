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

import { Grid, GridItem } from '@backstage/ui';
import { UserSettingsProfileCard } from './UserSettingsProfileCard';
import { UserSettingsAppearanceCard } from './UserSettingsAppearanceCard';
import { UserSettingsIdentityCard } from './UserSettingsIdentityCard';
import styles from './UserSettingsGeneral.module.css';

/** @public */
export const UserSettingsGeneral = () => {
  return (
    <Grid columns="12" gap="6">
      <GridItem className={styles.column}>
        <UserSettingsProfileCard />
      </GridItem>
      <GridItem className={styles.column}>
        <UserSettingsAppearanceCard />
      </GridItem>
      <GridItem className={styles.column}>
        <UserSettingsIdentityCard />
      </GridItem>
    </Grid>
  );
};
