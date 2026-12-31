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

import { RiArrowDownSLine, RiArrowRightSLine } from '@remixicon/react';
import { Schema } from 'jsonschema';
import { useMemo, useState } from 'react';
import {
  Button,
  Key,
  Tree,
  TreeItem,
  TreeItemContent,
} from 'react-aria-components';
import { useScrollTargets } from '../ScrollTargetsContext';
import styles from './SchemaBrowser.module.css';

interface SchemaNode {
  path: string;
  label: string;
  children: SchemaNode[];
}

function createSchemaNodes(schema: Schema, path: string = ''): SchemaNode[] {
  const createNode = (
    childPath: string,
    label: string,
    childSchema?: Schema,
  ): SchemaNode => ({
    path: childPath,
    label,
    children: childSchema ? createSchemaNodes(childSchema, childPath) : [],
  });

  const options = schema.anyOf ?? schema.oneOf ?? schema.allOf;
  if (options) {
    return options.map((option, index) =>
      createNode(`${path}/${index + 1}`, `<Option ${index + 1}>`, option),
    );
  }

  switch (schema.type) {
    case 'array':
      return [
        createNode(`${path}[]`, '[]', schema.items as Schema | undefined),
      ];
    case 'object':
    case undefined: {
      const nodes = [
        ...Object.entries(schema.properties ?? {}).map(([name, childSchema]) =>
          createNode(path ? `${path}.${name}` : name, name, childSchema),
        ),
        ...Object.entries(schema.patternProperties ?? {}).map(
          ([name, childSchema]) =>
            createNode(
              path ? `${path}.<${name}>` : `<${name}>`,
              `<${name}>`,
              childSchema,
            ),
        ),
      ];
      if (schema.additionalProperties && schema.additionalProperties !== true) {
        nodes.push(createNode(`${path}.*`, '*', schema.additionalProperties));
      }
      return nodes;
    }
    default:
      return [];
  }
}

// Only the top level starts out collapsed, so that opening a section shows all of it
function getNestedPaths(nodes: SchemaNode[]): string[] {
  return nodes.flatMap(node =>
    node.children.flatMap(child => [child.path, ...getNestedPaths([child])]),
  );
}

export function SchemaBrowser({ schema }: { schema: Schema }) {
  const scroll = useScrollTargets();
  const nodes = useMemo(() => createSchemaNodes(schema), [schema]);
  const [expandedKeys, setExpandedKeys] = useState<Set<Key>>(
    () => new Set(getNestedPaths(nodes)),
  );
  const [currentPath, setCurrentPath] = useState<string>();

  if (!scroll) {
    throw new Error('No scroll handler available');
  }

  const handleAction = ({ path, children }: SchemaNode) => {
    setCurrentPath(path);

    // The tree toggles the section itself, after this handler has run
    const isCollapsing = children.length > 0 && expandedKeys.has(path);
    if (!isCollapsing) {
      scroll.scrollTo(path);
    }
  };

  const renderNode = (node: SchemaNode) => (
    <TreeItem
      key={node.path}
      id={node.path}
      textValue={node.label}
      className={styles.item}
      render={props => (
        <div
          {...props}
          role="row"
          tabIndex={props.tabIndex}
          onKeyDown={event => {
            // Space goes to the section without opening or closing it
            if (event.key === ' ' && event.target === event.currentTarget) {
              event.preventDefault();
              setCurrentPath(node.path);
              scroll.scrollTo(node.path);
            } else {
              props.onKeyDown?.(event);
            }
          }}
          aria-current={node.path === currentPath ? 'true' : undefined}
        />
      )}
      onAction={() => handleAction(node)}
    >
      <TreeItemContent>
        {({ hasChildItems, isExpanded }) => (
          <>
            {hasChildItems ? (
              <Button
                slot="chevron"
                className={styles.chevron}
                onPress={() => handleAction(node)}
              >
                {isExpanded ? (
                  <RiArrowDownSLine size={16} />
                ) : (
                  <RiArrowRightSLine size={16} />
                )}
              </Button>
            ) : (
              <span className={styles.chevron} />
            )}
            {node.label}
          </>
        )}
      </TreeItemContent>
      {node.children.map(renderNode)}
    </TreeItem>
  );

  return (
    <Tree
      aria-label="Configuration schema"
      className={styles.tree}
      expandedKeys={expandedKeys}
      onExpandedChange={setExpandedKeys}
    >
      {nodes.map(renderNode)}
    </Tree>
  );
}
