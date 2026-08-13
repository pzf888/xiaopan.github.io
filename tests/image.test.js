import { describe, it, expect, afterEach, vi } from 'vitest';
import { loggedInApp } from './helpers/loadApp.js';

let app;

afterEach(() => {
  app?.close();
  app = undefined;
});

function makeFile({ type = 'image/png', size = 1024, name = 'defect.png' } = {}) {
  const file = new app.window.File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

const changeEvent = (file) => ({ target: { files: file ? [file] : [] } });

const waitForImageData = () =>
  vi.waitFor(() => {
    expect(app.appState.imageData).toBeTruthy();
  });

describe('handleImageUpload', () => {
  it('does nothing when no file is selected', async () => {
    app = await loggedInApp();

    app.call('handleImageUpload', changeEvent(null));

    expect(app.appState.imageData).toBeNull();
    expect(app.elements.previewContainer.classList.contains('hidden')).toBe(true);
  });

  it('rejects non-image files', async () => {
    app = await loggedInApp();

    app.call('handleImageUpload', changeEvent(makeFile({ type: 'application/pdf', name: 'a.pdf' })));

    expect(app.appState.imageData).toBeNull();
    expect(app.toastMessage()).toBe('请上传图片文件');
    expect(app.toastIsError()).toBe(true);
  });

  it('rejects images larger than 5MB', async () => {
    app = await loggedInApp();

    app.call('handleImageUpload', changeEvent(makeFile({ size: 5 * 1024 * 1024 + 1 })));

    expect(app.appState.imageData).toBeNull();
    expect(app.toastMessage()).toBe('图片大小不能超过5MB');
  });

  it('accepts an image at exactly the 5MB limit', async () => {
    app = await loggedInApp();

    app.call('handleImageUpload', changeEvent(makeFile({ size: 5 * 1024 * 1024 })));
    await waitForImageData();

    expect(app.appState.imageData.startsWith('data:image/png;base64,')).toBe(true);
    expect(app.toastMessage()).toBe('图片上传成功');
  });

  it('stores the data URL and shows the preview', async () => {
    app = await loggedInApp();

    app.call('handleImageUpload', changeEvent(makeFile()));
    await waitForImageData();

    expect(app.elements.imagePreview.getAttribute('src')).toBe(app.appState.imageData);
    expect(app.elements.previewContainer.classList.contains('hidden')).toBe(false);
  });
});

describe('handlePaste', () => {
  const pasteEvent = (items, target) => ({
    target,
    clipboardData: { items },
    preventDefault: vi.fn()
  });

  it('ignores pastes outside the upload area', async () => {
    app = await loggedInApp();
    const event = pasteEvent([], app.document.body);

    app.call('handlePaste', event);

    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(app.appState.imageData).toBeNull();
  });

  it('ignores clipboard payloads without files', async () => {
    app = await loggedInApp();
    const event = pasteEvent([{ kind: 'string', getAsFile: () => null }], app.elements.imageUploadArea);

    app.call('handlePaste', event);

    expect(app.appState.imageData).toBeNull();
  });

  it('rejects a pasted image above the size limit', async () => {
    app = await loggedInApp();
    const file = makeFile({ size: 6 * 1024 * 1024 });
    const event = pasteEvent([{ kind: 'file', getAsFile: () => file }], app.elements.imageUploadArea);

    app.call('handlePaste', event);

    expect(app.appState.imageData).toBeNull();
    expect(app.toastMessage()).toBe('粘贴的图片大小不能超过5MB');
  });

  it('reads a pasted image and prevents the default paste', async () => {
    app = await loggedInApp();
    const file = makeFile();
    const event = pasteEvent(
      [
        { kind: 'string', getAsFile: () => null },
        { kind: 'file', getAsFile: () => file }
      ],
      app.elements.imageUploadArea
    );

    app.call('handlePaste', event);
    await waitForImageData();

    expect(event.preventDefault).toHaveBeenCalled();
    expect(app.elements.previewContainer.classList.contains('hidden')).toBe(false);
  });
});

describe('removeImage', () => {
  it('clears the stored image and hides the preview', async () => {
    app = await loggedInApp();
    app.call('handleImageData', 'data:image/png;base64,AAA');

    app.call('removeImage');

    expect(app.appState.imageData).toBeNull();
    expect(app.elements.imagePreview.getAttribute('src')).toBe('');
    expect(app.elements.previewContainer.classList.contains('hidden')).toBe(true);
  });
});

describe('drag and drop', () => {
  it('highlights the drop zone on dragover and clears it on dragleave', async () => {
    app = await loggedInApp();
    const area = app.elements.imageUploadArea;

    const dragover = new app.window.Event('dragover', { bubbles: true, cancelable: true });
    area.dispatchEvent(dragover);
    expect(area.classList.contains('image-drop-highlight')).toBe(true);
    expect(dragover.defaultPrevented).toBe(true);

    area.dispatchEvent(new app.window.Event('dragleave'));
    expect(area.classList.contains('image-drop-highlight')).toBe(false);
  });

  it('reads a dropped image file', async () => {
    app = await loggedInApp();
    const area = app.elements.imageUploadArea;
    // jsdom exposes no DataTransfer/FileList constructors, so the file input has
    // to accept the plain array that the drop handler assigns to `files`.
    let assignedFiles = null;
    Object.defineProperty(app.elements.imageUpload, 'files', {
      configurable: true,
      get: () => assignedFiles,
      set: (value) => {
        assignedFiles = value;
      }
    });
    const drop = new app.window.Event('drop', { bubbles: true, cancelable: true });
    drop.dataTransfer = { files: [makeFile()] };

    area.dispatchEvent(drop);
    await waitForImageData();

    expect(area.classList.contains('image-drop-highlight')).toBe(false);
    expect(app.elements.previewContainer.classList.contains('hidden')).toBe(false);
  });
});
