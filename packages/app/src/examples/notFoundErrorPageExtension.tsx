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

import { NotFoundErrorPage } from '@backstage/frontend-plugin-api';
import { SwappableComponentBlueprint } from '@backstage/plugin-app-react';
import { ButtonLink, Text } from '@backstage/ui';

function CustomNotFoundErrorPage() {
  return (
    <article
      style={{
        width: '100%',
        height: '100vh',
        display: 'grid',
        textAlign: 'center',
        alignContent: 'center',
        justifyContent: 'center',
        justifyItems: 'center',
      }}
    >
      <Text as="h1" variant="title-large" weight="bold">
        404
      </Text>
      <Text
        as="p"
        variant="body-large"
        color="secondary"
        style={{
          width: 300,
          margin: 'var(--bui-space-2) 0 var(--bui-space-4)',
        }}
      >
        Unable to locate this page. Please contact your support team if this
        page used to exist.
      </Text>
      <ButtonLink
        variant="secondary"
        size="medium"
        href="/"
        style={{ marginTop: '1rem', width: 200 }}
      >
        Go home
      </ButtonLink>
    </article>
  );
}

export default SwappableComponentBlueprint.make({
  name: 'not-found-error-page',
  params: define =>
    define({
      component: NotFoundErrorPage,
      loader: () => CustomNotFoundErrorPage,
    }),
});
