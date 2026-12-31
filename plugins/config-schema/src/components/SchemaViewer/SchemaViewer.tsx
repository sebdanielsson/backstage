/*
 * Copyright 2021 The Backstage Authors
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

import { Box } from '@backstage/ui';
import { Schema } from 'jsonschema';
import { SchemaView } from '../SchemaView';
import { SchemaBrowser } from '../SchemaBrowser';
import { ScrollTargetsProvider } from '../ScrollTargetsContext/ScrollTargetsContext';
import styles from './SchemaViewer.module.css';

export interface SchemaViewerProps {
  schema: Schema;
}

export const SchemaViewer = ({ schema }: SchemaViewerProps) => {
  return (
    <div className={styles.root}>
      <Box bg="neutral" className={styles.panel}>
        <ScrollTargetsProvider>
          <div className={styles.browser}>
            <SchemaBrowser schema={schema} />
          </div>
          <div className={styles.view}>
            <SchemaView schema={schema} path="" depth={0} />
          </div>
        </ScrollTargetsProvider>
      </Box>
    </div>
  );
};
