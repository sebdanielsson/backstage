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

import { useState, useCallback, useRef } from 'react';
import { Tooltip, TooltipTrigger } from '@backstage/ui';
import { RiFileCopyLine } from '@remixicon/react';
import { renderReactElement } from './renderReactElement';
import type { Transformer } from './transformer';
import useCopyToClipboard from 'react-use/esm/useCopyToClipboard';

const TOOLTIP_LEAVE_DELAY_MS = 1000;

type CopyToClipboardButtonProps = {
  text: string;
};

const CopyToClipboardButton = ({ text }: CopyToClipboardButtonProps) => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const pointerTypeRef = useRef<string>();
  const [open, setOpen] = useState(false);
  const [, copyToClipboard] = useCopyToClipboard();

  const cancelClose = useCallback(() => {
    clearTimeout(closeTimeoutRef.current);
  }, []);

  const handleLeave = useCallback(() => {
    cancelClose();
    closeTimeoutRef.current = setTimeout(
      () => setOpen(false),
      TOOLTIP_LEAVE_DELAY_MS,
    );
  }, [cancelClose]);

  const handleClick = useCallback(() => {
    cancelClose();
    copyToClipboard(text);
    setOpen(true);
    // There is no reliable leave event after a tap
    if (pointerTypeRef.current === 'touch') {
      handleLeave();
    }
  }, [text, copyToClipboard, cancelClose, handleLeave]);

  // The button is inside the TechDocs shadow DOM, where the styles of Backstage
  // UI components don't apply. The tooltip is rendered in the document body.
  return (
    <TooltipTrigger isOpen={open} onOpenChange={setOpen}>
      {/* eslint-disable-next-line react/forbid-elements */}
      <button
        ref={buttonRef}
        type="button"
        style={{
          position: 'absolute',
          // top & right was removed from upstream .md-clipboard in mkdocs-material 9.7.0
          top: '0.5rem',
          right: '0.5rem',
        }}
        className="md-clipboard md-icon"
        onPointerDown={event => {
          pointerTypeRef.current = event.pointerType;
        }}
        onClick={handleClick}
        onMouseEnter={cancelClose}
        onMouseLeave={handleLeave}
        onBlur={handleLeave}
        aria-label="Copy to clipboard"
        title="Copy to clipboard"
      >
        <RiFileCopyLine aria-hidden />
      </button>
      <Tooltip triggerRef={buttonRef} placement="left">
        Copied to clipboard
      </Tooltip>
    </TooltipTrigger>
  );
};

/**
 * Recreates copy-to-clipboard functionality attached to <code> snippets that
 * is native to mkdocs-material theme.
 *
 * Unlike native mkdocs-material theme, this is always enabled and does not respect the mkdocs's config `theme.features` `content.code.copy` setting.
 */
export const copyToClipboard = (): Transformer => {
  return dom => {
    const codes = dom.querySelectorAll('pre > code');
    for (const code of codes) {
      const text = code.textContent || '';
      const container = document.createElement('div');
      code?.parentElement?.prepend(container);
      renderReactElement(<CopyToClipboardButton text={text} />, container);
    }
    return dom;
  };
};
