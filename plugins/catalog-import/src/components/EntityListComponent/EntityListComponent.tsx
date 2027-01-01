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

// The rows use native elements, so that they can contain any icon. The
// react/forbid-elements rule predates Backstage UI.
/* eslint-disable react/forbid-elements */

import {
  Entity,
  CompoundEntityRef,
  stringifyEntityRef,
} from '@backstage/catalog-model';
import { useApi } from '@backstage/core-plugin-api';
import {
  EntityDisplayName,
  EntityRefLink,
  entityPresentationApiRef,
} from '@backstage/plugin-catalog-react';
import { ButtonIcon, Text } from '@backstage/ui';
import { RiArrowDownSLine, RiArrowUpSLine } from '@remixicon/react';
import { ReactElement, useState } from 'react';

import styles from './EntityListComponent.module.css';

/**
 * Props for {@link EntityListComponent}.
 *
 * @public
 */
export interface EntityListComponentProps {
  locations: Array<{
    target: string;
    entities: (Entity | CompoundEntityRef)[];
  }>;
  locationListItemIcon: (target: string) => ReactElement;
  collapsed?: boolean;
  firstListItem?: ReactElement;
  onItemClick?: (target: string) => void;
  withLinks?: boolean;
}

/**
 * Shows a result list of entities.
 *
 * @public
 */
export const EntityListComponent = (props: EntityListComponentProps) => {
  const {
    locations,
    collapsed = false,
    locationListItemIcon,
    onItemClick,
    firstListItem,
    withLinks = false,
  } = props;

  const entityPresentationApi = useApi(entityPresentationApiRef);
  const [expandedUrls, setExpandedUrls] = useState<string[]>([]);

  const handleClick = (url: string) => {
    setExpandedUrls(urls =>
      urls.includes(url) ? urls.filter(u => u !== url) : urls.concat(url),
    );
  };

  function sortEntities(entities: Array<CompoundEntityRef | Entity>) {
    return entities.sort((a, b) =>
      entityPresentationApi
        .forEntity(stringifyEntityRef(a))
        .snapshot.entityRef.localeCompare(
          entityPresentationApi.forEntity(stringifyEntityRef(b)).snapshot
            .entityRef,
        ),
    );
  }

  return (
    <ul className={styles.list}>
      {firstListItem}
      {locations.map(r => {
        const expanded = !collapsed || expandedUrls.includes(r.target);
        const content = (
          <>
            <span className={styles.icon}>
              {locationListItemIcon(r.target)}
            </span>
            <span className={styles.text}>
              <Text>{r.target}</Text>
              <Text color="secondary">{`Entities: ${r.entities.length}`}</Text>
            </span>
          </>
        );

        return (
          <li key={r.target}>
            <div className={styles.location}>
              {onItemClick ? (
                <button
                  type="button"
                  className={`${styles.content} ${styles.clickable}`}
                  onClick={() => onItemClick(r.target)}
                >
                  {content}
                </button>
              ) : (
                <div className={styles.content}>{content}</div>
              )}

              {collapsed && (
                <ButtonIcon
                  variant="tertiary"
                  className={styles.expand}
                  aria-label={r.target}
                  aria-expanded={expanded}
                  icon={expanded ? <RiArrowUpSLine /> : <RiArrowDownSLine />}
                  onPress={() => handleClick(r.target)}
                />
              )}
            </div>

            {expanded && (
              <ul className={styles.entities}>
                {sortEntities(r.entities).map(entity => (
                  <li key={stringifyEntityRef(entity)}>
                    {withLinks ? (
                      <EntityRefLink
                        entityRef={entity}
                        underline="none"
                        className={`${styles.entity} ${styles.link}`}
                      >
                        <EntityDisplayName entityRef={entity} />
                      </EntityRefLink>
                    ) : (
                      <Text as="div" className={styles.entity}>
                        <EntityDisplayName entityRef={entity} />
                      </Text>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
};
