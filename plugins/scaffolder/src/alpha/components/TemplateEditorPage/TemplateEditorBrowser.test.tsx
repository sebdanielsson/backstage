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
import { renderInTestApp } from '@backstage/test-utils';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MockFileSystemAccess } from '../../../lib/filesystem/MockFileSystemAccess';
import {
  DirectoryEditorProvider,
  useDirectoryEditor,
} from './DirectoryEditorContext';
import { TemplateEditorBrowser } from './TemplateEditorBrowser';

describe('TemplateEditorBrowser', () => {
  it('should render files and expand dirs without exploding', async () => {
    await renderInTestApp(
      <DirectoryEditorProvider
        directory={MockFileSystemAccess.createMockDirectory({
          'foo.txt': 'le foo',
          'dir/bar.txt': 'le bar',
          'dir/baz.txt': 'le baz',
        })}
      >
        <TemplateEditorBrowser />
      </DirectoryEditorProvider>,
    );

    await expect(screen.findByText('foo.txt')).resolves.toBeInTheDocument();
    expect(screen.getByText('dir')).toBeInTheDocument();
    expect(screen.queryByText('bar.txt')).not.toBeInTheDocument();
    expect(screen.queryByText('baz.txt')).not.toBeInTheDocument();

    await userEvent.click(screen.getByText('dir'));
    expect(screen.getByText('bar.txt')).toBeInTheDocument();
    expect(screen.getByText('baz.txt')).toBeInTheDocument();
  });

  it('should save, reload and close, and ask before unsaved changes are lost', async () => {
    const onClose = jest.fn();
    const confirm = jest.spyOn(window, 'confirm').mockReturnValue(false);

    function EditFile() {
      const file = useDirectoryEditor()?.files[0];
      return (
        <button onClick={() => file?.updateContent('changed')}>
          {`Edit ${file?.content}`}
        </button>
      );
    }

    await renderInTestApp(
      <DirectoryEditorProvider
        directory={MockFileSystemAccess.createMockDirectory({
          'foo.txt': 'le foo',
        })}
      >
        <TemplateEditorBrowser onClose={onClose} />
        <EditFile />
      </DirectoryEditorProvider>,
    );

    const save = await screen.findByRole('button', { name: 'Save all files' });
    const reload = screen.getByRole('button', { name: 'Reload directory' });
    const close = screen.getByRole('button', { name: 'Close directory' });
    expect(save).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Edit le foo' }));
    expect(save).toBeEnabled();

    await userEvent.click(close);
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();

    await userEvent.click(reload);
    await userEvent.click(
      await screen.findByRole('button', { name: 'Edit le foo' }),
    );
    await userEvent.click(save);
    await waitFor(() => expect(save).toBeDisabled());
    expect(
      screen.getByRole('button', { name: 'Edit changed' }),
    ).toBeInTheDocument();

    await userEvent.click(close);
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    confirm.mockRestore();
  });
});
