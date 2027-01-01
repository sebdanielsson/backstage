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
import { LogViewer } from './LogViewer';

describe('LogViewer size', () => {
  afterEach(() => jest.restoreAllMocks());

  it('shows the log where there is no layout or ResizeObserver', () => {
    expect(window.ResizeObserver).toBeUndefined();
    render(<LogViewer text={'Foo\nBar'} />);

    expect(screen.getByText('Foo')).toBeInTheDocument();
    expect(screen.getByText('Bar')).toBeInTheDocument();
  });

  it('ignores the scale of a dialog that is opening', () => {
    const size = (property: 'offsetHeight' | 'offsetWidth', value: number) =>
      jest.spyOn(HTMLElement.prototype, property, 'get').mockReturnValue(value);
    size('offsetHeight', 500);
    size('offsetWidth', 1000);
    jest
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ height: 400, width: 800 } as DOMRect);
    render(<LogViewer text="Foo" />);

    const log = screen.getByText('Foo').closest<HTMLElement>('[data-selected]')!
      .parentElement!.parentElement!;
    expect(log).toHaveStyle({ height: '500px', width: '1000px' });
  });
});
