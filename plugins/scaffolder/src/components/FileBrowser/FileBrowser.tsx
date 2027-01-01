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

import { useMemo, useState } from 'react';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import { RiArrowDownSLine, RiArrowRightSLine } from '@remixicon/react';
import {
  Button,
  Key,
  Selection,
  Tree,
  TreeItem,
  TreeItemContent,
} from 'react-aria-components';
import { scaffolderTranslationRef } from '../../translation';
import styles from './FileBrowser.module.css';

export type FileEntry =
  | {
      type: 'file';
      name: string;
      path: string;
    }
  | {
      type: 'directory';
      name: string;
      path: string;
      children: FileEntry[];
    };

export function parseFileEntries(paths: string[]): FileEntry[] {
  const root: FileEntry = {
    type: 'directory',
    name: '',
    path: '',
    children: [],
  };

  for (const path of paths.slice().sort()) {
    const parts = path.split('/');

    let current = root;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (part === '') {
        throw new Error(`Invalid path part: ''`);
      }

      const entryPath = parts.slice(0, i + 1).join('/');

      const existing = current.children.find(child => child.name === part);
      if (existing?.type === 'file') {
        throw new Error(`Duplicate filename at '${entryPath}'`);
      } else if (existing) {
        current = existing;
      } else {
        if (i < parts.length - 1) {
          const newEntry: FileEntry = {
            type: 'directory',
            name: part,
            path: entryPath,
            children: [],
          };
          const firstFileIndex = current.children.findIndex(
            child => child.type === 'file',
          );
          current.children.splice(firstFileIndex, 0, newEntry);
          current = newEntry;
        } else {
          current.children.push({
            type: 'file',
            name: part,
            path: entryPath,
          });
        }
      }
    }
  }

  return root.children;
}

function renderFileEntry(entry: FileEntry) {
  return (
    <TreeItem
      key={entry.path}
      id={entry.path}
      textValue={entry.name}
      className={styles.item}
    >
      <TreeItemContent>
        {({ hasChildItems, isExpanded }) => (
          <>
            {hasChildItems ? (
              <Button slot="chevron" className={styles.chevron}>
                {isExpanded ? (
                  <RiArrowDownSLine size={16} />
                ) : (
                  <RiArrowRightSLine size={16} />
                )}
              </Button>
            ) : (
              <span className={styles.chevron} />
            )}
            {entry.name}
          </>
        )}
      </TreeItemContent>
      {entry.type === 'directory' && entry.children.map(renderFileEntry)}
    </TreeItem>
  );
}

interface FileBrowserProps {
  /** A list of all filepaths to show, directories are separated with a `/` */
  filePaths: string[];
  /** The currently selected file */
  selected?: string;
  /** Callback for when a file is selected */
  onSelect?(filePath: string): void;
}

/** A simple file browser that allows you to select individual files */
export function FileBrowser(props: FileBrowserProps) {
  const { t } = useTranslationRef(scaffolderTranslationRef);
  const [expandedKeys, setExpandedKeys] = useState<Set<Key>>(new Set());

  // The list is often a new array with the same paths, for example on every
  // change in the template editor, and large trees are slow to build
  const pathList = props.filePaths.join('\0');
  const items = useMemo(
    () =>
      parseFileEntries(pathList ? pathList.split('\0') : []).map(
        renderFileEntry,
      ),
    [pathList],
  );

  const handleSelectionChange = (selection: Selection) => {
    const [path] = selection;
    if (props.filePaths.includes(String(path))) {
      props.onSelect?.(String(path));
      return;
    }

    // Directories can't be selected, instead they are opened or closed
    const newExpandedKeys = new Set(expandedKeys);
    if (!newExpandedKeys.delete(path)) {
      newExpandedKeys.add(path);
    }
    setExpandedKeys(newExpandedKeys);
  };

  return (
    <Tree
      aria-label={t('fileBrowser.ariaLabel')}
      className={styles.root}
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={props.selected ? [props.selected] : []}
      onSelectionChange={handleSelectionChange}
      expandedKeys={expandedKeys}
      onExpandedChange={setExpandedKeys}
    >
      {items}
    </Tree>
  );
}
