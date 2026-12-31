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

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useGitTemplate } from './hooks';
import {
  PAGE_MAIN_CONTENT_SELECTOR,
  PAGE_FEEDBACK_LINK_SELECTOR,
  ADDON_FEEDBACK_CONTAINER_ID,
  ADDON_FEEDBACK_CONTAINER_SELECTOR,
} from './constants';
import { IssueLink } from './IssueLink';
import {
  useShadowRootElements,
  useShadowRootSelection,
} from '@backstage/plugin-techdocs-react';
import { Repository } from './types';
import { ReportIssueProps } from './ReportIssue';

// Rendered in the TechDocs shadow DOM, which the app's stylesheets don't reach
const css = `
  .report-issue {
    position: absolute;
    z-index: 1500;
    padding: var(--bui-space-2);
    transform: translate(-100%, -100%);
    border: 1px solid var(--bui-border-1);
    border-radius: var(--bui-radius-2);
    background-color: var(--bui-bg-app);
    box-shadow: var(--bui-shadow);
  }
  .report-issue .report-issue-link {
    display: flex;
    align-items: center;
    gap: var(--bui-space-2);
    color: var(--bui-fg-primary);
    font-size: var(--bui-font-size-3);
    text-decoration: none;
  }
  .report-issue .report-issue-link svg {
    flex-shrink: 0;
  }
  .report-issue .report-issue-link:hover {
    text-decoration: underline;
  }
  .report-issue .report-issue-link:focus-visible {
    outline: 2px solid var(--bui-ring);
  }
`;

type Style = {
  top: string;
  left: string;
};

// Props customizing the <ReportIssue /> Addon.
export type ReportIssueAddonContentProps = ReportIssueProps & {
  repository: Repository;
};

export const ReportIssueAddonContent = ({
  debounceTime,
  templateBuilder,
  repository,
}: ReportIssueAddonContentProps) => {
  const [style, setStyle] = useState<Style>();
  const defaultTemplate = useGitTemplate(debounceTime);
  const selection = useShadowRootSelection(debounceTime);

  const [mainContent, feedbackLink] = useShadowRootElements([
    PAGE_MAIN_CONTENT_SELECTOR,
    PAGE_FEEDBACK_LINK_SELECTOR,
  ]);

  let [feedbackContainer] = useShadowRootElements([
    ADDON_FEEDBACK_CONTAINER_SELECTOR,
  ]);

  if (feedbackLink) {
    feedbackLink.style.display = 'none';
  }

  useEffect(() => {
    if (
      !selection ||
      !selection.containsNode(mainContent, true) ||
      selection.containsNode(feedbackContainer, true)
    ) {
      return;
    }

    const mainContentPosition = mainContent.getBoundingClientRect();
    const selectionPosition = selection.getRangeAt(0).getBoundingClientRect();

    const distanceFromTop = selectionPosition.top - mainContentPosition.top;
    const minDistanceFromTop = 50;

    let top = distanceFromTop < minDistanceFromTop ? 101 : distanceFromTop - 16;

    if (mainContentPosition.top < 0) {
      const absMainContentTop = Math.abs(mainContentPosition.top);
      if (distanceFromTop - absMainContentTop < minDistanceFromTop) {
        top += 89;
      }
    }

    setStyle({
      top: `${top}px`,
      left: `${selectionPosition.left + selectionPosition.width / 2}px`,
    });
  }, [selection, mainContent, feedbackContainer]);

  if (!feedbackContainer) {
    feedbackContainer = document.createElement('div');
    feedbackContainer.setAttribute('id', ADDON_FEEDBACK_CONTAINER_ID);
    mainContent!.prepend(feedbackContainer);
  }

  if (!selection || !selection.containsNode(mainContent, true)) {
    return null;
  }

  return createPortal(
    <>
      <style>{css}</style>
      <div
        data-testid="report-issue-addon"
        className="report-issue"
        style={style}
      >
        <IssueLink
          repository={repository}
          template={
            templateBuilder ? templateBuilder({ selection }) : defaultTemplate
          }
        />
      </div>
    </>,
    feedbackContainer,
  );
};
