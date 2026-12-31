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

import { useEffect, useState } from 'react';
import { useLocalStorageValue } from '@react-hookz/web';
import { RiArrowDownSLine, RiArrowRightSLine } from '@remixicon/react';

import { useShadowRootElements } from '@backstage/plugin-techdocs-react';

const NESTED_LIST_TOGGLE = '.md-nav__item--nested .md-toggle';

const EXPANDABLE_NAVIGATION_LOCAL_STORAGE =
  '@backstage/techdocs-addons/nav-expanded';

// Rendered in the TechDocs shadow DOM, which the app's stylesheets don't reach
const css = `
  .expandable-navigation-toggle {
    position: absolute;
    left: 13.7rem; /* Sidebar inner width (15.1em) minus the different margins/paddings */
    top: 19px;
    z-index: 2;
    display: inline-flex;
    padding: 0;
    border: none;
    border-radius: var(--bui-radius-2);
    background: none;
    color: var(--bui-fg-primary);
    cursor: pointer;
  }
  .expandable-navigation-toggle:hover {
    background-color: var(--bui-bg-neutral-1-hover);
  }
  .expandable-navigation-toggle:focus-visible {
    outline: 2px solid var(--bui-ring);
  }
`;

type expandableNavigationLocalStorage = {
  expandAllNestedNavs: boolean;
};

/**
 * Show expand/collapse navigation button next to site name in main
 * navigation menu if documentation site has nested navigation.
 */
export const ExpandableNavigationAddon = () => {
  const defaultValue = { expandAllNestedNavs: false };
  const { value: expanded, set: setExpanded } =
    useLocalStorageValue<expandableNavigationLocalStorage>(
      EXPANDABLE_NAVIGATION_LOCAL_STORAGE,
      { defaultValue },
    );
  const [hasNavSubLevels, setHasNavSubLevels] = useState<boolean>(false);

  const [...checkboxToggles] = useShadowRootElements<HTMLInputElement>([
    NESTED_LIST_TOGGLE,
  ]);

  useEffect(() => {
    if (!checkboxToggles?.length) return;
    setHasNavSubLevels(true);
  }, [checkboxToggles]);

  useEffect(() => {
    if (!checkboxToggles?.length) return;
    function shouldToggle(item: HTMLInputElement) {
      return expanded?.expandAllNestedNavs !== item.checked;
    }
    for (const item of checkboxToggles) {
      if (shouldToggle(item)) {
        item.click();
      }
    }
  }, [expanded, checkboxToggles]);

  const handleState = () => {
    setExpanded(prevState => ({
      expandAllNestedNavs: !prevState?.expandAllNestedNavs,
    }));
  };

  if (!hasNavSubLevels) {
    return null;
  }

  return (
    <>
      <style>{css}</style>
      <button
        type="button"
        className="expandable-navigation-toggle"
        onClick={handleState}
        aria-expanded={expanded?.expandAllNestedNavs}
        aria-label={
          expanded?.expandAllNestedNavs ? 'collapse-nav' : 'expand-nav'
        }
      >
        {expanded?.expandAllNestedNavs ? (
          <RiArrowDownSLine size={20} />
        ) : (
          <RiArrowRightSLine size={20} />
        )}
      </button>
    </>
  );
};
