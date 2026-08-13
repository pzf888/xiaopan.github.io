import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { loadApp } from './helpers/loadApp.js';

const APP_HTML = path.resolve(import.meta.dirname, '../小潘客诉处理系统升级版Y.html');

// `initApp` is passed to addEventListener('DOMContentLoaded', initApp) while the
// script is evaluated, so that listener keeps the unwrapped reference. Its work
// is asserted in persistence.test.js instead.
const NOT_INSTRUMENTABLE = ['initApp'];

function declaredFunctions() {
  const source = fs.readFileSync(APP_HTML, 'utf8');
  return [...source.matchAll(/^\s{8}function\s+([A-Za-z0-9_$]+)\s*\(/gm)].map((m) => m[1]);
}

/**
 * Replaces every global function with a recording wrapper. Function
 * declarations in a classic script become `window` properties and internal call
 * sites read that same property, so the wrappers also observe nested calls.
 * Wrapping runs before the app's DOMContentLoaded handler, so the listeners that
 * bindEvents() registers point at the wrappers as well.
 */
function instrument(window, names, calls) {
  for (const name of names) {
    const original = window[name];
    window[name] = function wrapped(...args) {
      calls.add(name);
      return original.apply(this, args);
    };
  }
}

let app;

afterEach(() => {
  app?.close();
  app = undefined;
});

describe('function coverage', () => {
  it('exercises every function declared in the inline application script', async () => {
    const names = declaredFunctions();
    expect(names.length).toBeGreaterThan(20);

    const called = new Set();
    app = await loadApp({
      onScriptsEvaluated: (window) =>
        instrument(
          window,
          names.filter((name) => !NOT_INSTRUMENTABLE.includes(name)),
          called
        )
    });

    // Register, then log in.
    app.elements.registerId.value = '2001';
    app.elements.registerName.value = '测试员';
    app.elements.registerPassword.value = 'pw';
    app.elements.registerForm.dispatchEvent(new app.window.Event('submit'));
    app.elements.password.value = 'pw';
    app.elements.loginForm.dispatchEvent(new app.window.Event('submit'));
    expect(app.appState.currentUser.id).toBe('2001');

    // Create a complaint, including a pasted photo.
    app.elements.navAdd.click();
    app.elements.customerName.value = '客户C';
    app.elements.productModel.value = 'MODEL-C';
    app.elements.complaintType.value = 'performance';
    app.elements.floor.value = '2';
    app.elements.description.value = '异响';
    const file = new app.window.File(['x'], 'p.png', { type: 'image/png' });
    app.call('handlePaste', {
      target: app.elements.imageUploadArea,
      clipboardData: { items: [{ kind: 'file', getAsFile: () => file }] },
      preventDefault() {}
    });
    await vi.waitFor(() => expect(app.appState.imageData).toBeTruthy());
    app.elements.complaintForm.dispatchEvent(new app.window.Event('submit'));
    expect(app.appState.complaints).toHaveLength(1);

    // Photo removal on a fresh form.
    app.elements.addComplaintBtn.click();
    app.call('handleImageData', 'data:image/png;base64,BBB');
    app.elements.removeImage.click();
    app.elements.cancelForm.click();

    // View, edit from the detail modal and save again.
    app.document.querySelector('.view-btn').click();
    app.elements.editFromDetail.click();
    app.elements.description.value = '异响（复测）';
    app.elements.complaintForm.dispatchEvent(new app.window.Event('submit'));
    app.document.querySelector('.view-btn').click();
    app.elements.closeDetail.click();

    // Export, profile update and password change.
    app.elements.exportExcel.click();
    app.elements.editProfile.click();
    app.elements.profileName.value = '测试员二';
    app.elements.profileForm.dispatchEvent(new app.window.Event('submit'));
    app.elements.changePassword.click();
    app.elements.currentPassword.value = 'pw';
    app.elements.newPassword.value = 'pw2';
    app.elements.confirmPassword.value = 'pw2';
    app.elements.passwordForm.dispatchEvent(new app.window.Event('submit'));

    // Edit from the list row, upload via the file input, then delete and log out.
    app.document.querySelector('.edit-btn').click();
    app.elements.cancelForm.click();
    app.call('handleImageUpload', { target: { files: [file] } });
    app.document.querySelector('.delete-btn').click();
    app.elements.logout.click();

    const uncalled = names.filter(
      (name) => !NOT_INSTRUMENTABLE.includes(name) && !called.has(name)
    );
    expect(uncalled).toEqual([]);
    expect(app.appState.complaints).toEqual([]);
    expect(app.appState.currentUser).toBeNull();
  });
});
