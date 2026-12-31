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

import { JsonValue } from '@backstage/types';
import { Badge, Box, Flex, Separator, Text } from '@backstage/ui';
import { Schema } from 'jsonschema';
import { useEffect, useRef } from 'react';
import { useScrollTargets } from '../ScrollTargetsContext/ScrollTargetsContext';
import { SchemaViewProps } from './types';
import styles from './SchemaView.module.css';

export function SchemaView(props: SchemaViewProps) {
  const { schema } = props;
  if (schema.anyOf) {
    return (
      <MatchView
        {...props}
        schema={schema.anyOf}
        label="Any of the following"
      />
    );
  }
  if (schema.oneOf) {
    return (
      <MatchView
        {...props}
        schema={schema.oneOf}
        label="One of the following"
      />
    );
  }
  if (schema.allOf) {
    return (
      <MatchView
        {...props}
        schema={schema.allOf}
        label="All of the following"
      />
    );
  }
  switch (schema.type) {
    case 'array':
      return <ArrayView {...props} />;
    case 'object':
    case undefined:
      return <ObjectView {...props} />;
    default:
      return <ScalarView {...props} />;
  }
}

function ArrayView({ path, depth, schema }: SchemaViewProps) {
  const itemDepth = depth + 1;
  const itemPath = path ? `${path}[]` : '[]';
  const itemSchema = schema.items;

  return (
    <>
      <Box mb="8">
        {schema.description && (
          <Box mb="8">
            <Text as="p" variant="body-large">
              {schema.description}
            </Text>
          </Box>
        )}
        <MetadataView schema={schema} />
      </Box>
      <SectionLabel>Items</SectionLabel>
      <ChildView
        lastChild
        path={itemPath}
        depth={itemDepth}
        schema={itemSchema as Schema | undefined}
      />
      {schema.additionalItems && schema.additionalItems !== true && (
        <>
          <SectionLabel>Additional Items</SectionLabel>
          <ChildView
            path={itemPath}
            depth={itemDepth}
            schema={schema.additionalItems}
            lastChild
          />
        </>
      )}
    </>
  );
}

function isRequired(name: string, required?: boolean | string[]) {
  if (required === true) {
    return true;
  }
  if (Array.isArray(required)) {
    return required.includes(name);
  }
  return false;
}

function ObjectView({ path, depth, schema }: SchemaViewProps) {
  const properties = Object.entries(schema.properties ?? {});
  const patternProperties = Object.entries(schema.patternProperties ?? {});

  return (
    <>
      {depth > 0 && (
        <Box mb="8">
          {schema.description && (
            <Box mb="8">
              <Text as="p" variant="body-large">
                {schema.description}
              </Text>
            </Box>
          )}
          <MetadataView schema={schema} />
        </Box>
      )}
      {properties.length > 0 && (
        <>
          {depth > 0 && <SectionLabel>Properties</SectionLabel>}
          {properties.map(([name, propSchema], index) => (
            <ChildView
              key={name}
              path={path ? `${path}.${name}` : name}
              depth={depth + 1}
              schema={propSchema}
              lastChild={index === properties.length - 1}
              required={isRequired(name, schema.required)}
            />
          ))}
        </>
      )}
      {patternProperties.length > 0 && (
        <>
          {depth > 0 && <SectionLabel>Pattern Properties</SectionLabel>}
          {patternProperties.map(([name, propSchema], index) => (
            <ChildView
              key={name}
              path={path ? `${path}.<${name}>` : `<${name}>`}
              depth={depth + 1}
              schema={propSchema}
              lastChild={index === patternProperties.length - 1}
              required={isRequired(name, schema.required)}
            />
          ))}
        </>
      )}
      {schema.additionalProperties && schema.additionalProperties !== true && (
        <>
          <SectionLabel>Additional Properties</SectionLabel>
          <ChildView
            path={`${path}.*`}
            depth={depth + 1}
            schema={schema.additionalProperties}
            lastChild
          />
        </>
      )}
    </>
  );
}

function titleProps(depth: number) {
  if (depth <= 1) {
    return { as: 'h2', variant: 'title-medium' } as const;
  } else if (depth === 2) {
    return { as: 'h3', variant: 'title-small' } as const;
  } else if (depth === 3) {
    return { as: 'h4', variant: 'title-x-small' } as const;
  } else if (depth === 4) {
    return { as: 'h5', variant: 'body-large' } as const;
  }
  return { as: 'h6', variant: 'body-large' } as const;
}

function SectionLabel({ children }: { children: string }) {
  return (
    <Text as="p" variant="body-small" className={styles.sectionLabel}>
      {children}
    </Text>
  );
}

function ChildView({
  path,
  depth,
  schema,
  required,
  lastChild,
}: {
  path: string;
  depth: number;
  schema?: Schema;
  required?: boolean;
  lastChild?: boolean;
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const scroll = useScrollTargets();

  useEffect(() => {
    return scroll?.setScrollListener(path, () => {
      titleRef.current?.scrollIntoView({ behavior: 'smooth' });
    });
  }, [scroll, path]);

  const visibility = (schema as { visibility?: string })?.visibility;

  return (
    <Flex gap="0" pb={lastChild ? '8' : '10'}>
      <Separator orientation="vertical" />
      <Box pl="4" className={styles.child}>
        <Flex align="center" gap="2" mb="4">
          <Text ref={titleRef} weight="bold" {...titleProps(depth)}>
            {path}
          </Text>
          {required && <Badge size="small">required</Badge>}
          {(visibility === 'frontend' || visibility === 'secret') && (
            <Badge size="small" className={styles[visibility]}>
              {visibility}
            </Badge>
          )}
        </Flex>
        {schema && <SchemaView path={path} depth={depth} schema={schema} />}
      </Box>
    </Flex>
  );
}

function MatchView({
  path,
  depth,
  schema,
  label,
}: {
  path: string;
  depth: number;
  schema: Schema[];
  label: string;
}) {
  return (
    <>
      <SectionLabel>{label}</SectionLabel>
      {schema.map((optionSchema, index) => (
        <ChildView
          key={index}
          path={`${path}/${index + 1}`}
          depth={depth + 1}
          schema={optionSchema}
          lastChild={index === schema.length - 1}
        />
      ))}
    </>
  );
}

function ScalarView({ schema }: SchemaViewProps) {
  return (
    <>
      {schema.description && (
        <Box mb="8">
          <Text as="p" variant="body-large">
            {schema.description}
          </Text>
        </Box>
      )}
      <MetadataView schema={schema} />
    </>
  );
}

interface MetadataViewRowProps {
  label: string;
  text?: string;
  data?: JsonValue;
}

function MetadataViewRow({ label, text, data }: MetadataViewRowProps) {
  if (text === undefined && data === undefined) {
    return null;
  }
  return (
    <tr>
      <th scope="row">{label}</th>
      <td>{data === undefined ? text : JSON.stringify(data)}</td>
    </tr>
  );
}

function MetadataView({ schema }: { schema: Schema }) {
  return (
    <table className={styles.metadata}>
      <tbody>
        <MetadataViewRow label="Type" data={schema.type} />
        <MetadataViewRow label="Allowed values" data={schema.enum} />
        {schema.additionalProperties === true && (
          <MetadataViewRow label="Additional Properties" text="true" />
        )}
        {schema.additionalItems === true && (
          <MetadataViewRow label="Additional Items" text="true" />
        )}
        <MetadataViewRow label="Format" text={schema.format} />
        <MetadataViewRow
          label="Pattern"
          text={schema.pattern && String(schema.pattern)}
        />
        <MetadataViewRow label="Minimum" data={schema.minimum} />
        <MetadataViewRow label="Maximum" data={schema.maximum} />
        <MetadataViewRow
          label="Exclusive minimum"
          data={schema.exclusiveMinimum}
        />
        <MetadataViewRow
          label="Exclusive maximum"
          data={schema.exclusiveMaximum}
        />
        <MetadataViewRow label="Multiple of" data={schema.multipleOf} />
        <MetadataViewRow
          label="Maximum number of items"
          data={schema.maxItems}
        />
        <MetadataViewRow
          label="Minimum number of items"
          data={schema.minItems}
        />
        <MetadataViewRow
          label="Maximum number of properties"
          data={schema.maxProperties}
        />
        <MetadataViewRow
          label="Minimum number of properties"
          data={schema.minProperties}
        />
        <MetadataViewRow label="Maximum Length" data={schema.maxLength} />
        <MetadataViewRow label="Minimum Length" data={schema.minLength} />
        <MetadataViewRow
          label="Items must be unique"
          data={schema.uniqueItems}
        />
      </tbody>
    </table>
  );
}
