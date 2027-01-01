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

import { render, screen } from '@testing-library/react';
import { validator } from '@internal/rjsf-validator';
import { Form } from './Form';

describe('DescriptionFieldTemplate', () => {
  it('should render string descriptions as markdown and elements as they are', async () => {
    render(
      <Form
        validator={validator}
        schema={{
          type: 'object',
          description: 'Read the [docs](https://backstage.io)',
          properties: {
            owner: {
              type: 'object',
              properties: { name: { type: 'string' } },
            },
          },
        }}
        uiSchema={{
          owner: { 'ui:description': <em>Pick an owner</em> },
        }}
      />,
    );

    expect(await screen.findByRole('link', { name: /^docs/ })).toHaveAttribute(
      'target',
      '_blank',
    );
    expect(
      screen.getByRole('heading', { name: 'Pick an owner' }),
    ).toHaveAttribute('id', 'root_owner__description');
  });
});
