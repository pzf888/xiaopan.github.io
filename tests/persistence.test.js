import { describe, it, expect, afterEach } from 'vitest';
import { loadApp, loggedInApp, complaintFixture, userFixture } from './helpers/loadApp.js';

let app;

afterEach(() => {
  app?.close();
  app = undefined;
});

describe('loadData', () => {
  it('starts from an empty state when local storage is empty', async () => {
    app = await loadApp();

    expect(app.appState.users).toEqual([]);
    expect(app.appState.complaints).toEqual([]);
    expect(app.appState.currentUser).toBeNull();
    expect(app.appState.currentPage).toBe(1);
    expect(app.appState.itemsPerPage).toBe(10);
  });

  it('hydrates users, complaints and the session from local storage', async () => {
    app = await loadApp({
      storage: {
        cms_users: JSON.stringify([userFixture()]),
        cms_complaints: JSON.stringify([complaintFixture()]),
        cms_currentUser: JSON.stringify(userFixture())
      }
    });

    expect(app.appState.users).toHaveLength(1);
    expect(app.appState.complaints[0].id).toBe('c1');
    expect(app.appState.currentUser.id).toBe('1001');
  });

  it('keeps the login modal up when there is no stored session', async () => {
    app = await loadApp({ storage: { cms_users: JSON.stringify([userFixture()]) } });

    expect(app.elements.loginModal.classList.contains('hidden')).toBe(false);
    expect(app.elements.appContainer.classList.contains('hidden')).toBe(true);
  });

  it('restores a stored session on boot and renders the dashboard', async () => {
    app = await loggedInApp({ complaints: [complaintFixture()] });

    expect(app.elements.loginModal.classList.contains('hidden')).toBe(true);
    expect(app.elements.appContainer.classList.contains('hidden')).toBe(false);
    expect(app.elements.currentUserEl.textContent).toBe('小潘');
    expect(app.elements.complaintList.querySelectorAll('tr')).toHaveLength(1);
    expect(app.elements.totalComplaints.textContent).toBe('1');
  });
});

describe('saveData', () => {
  it('writes users and complaints, and skips the session when logged out', async () => {
    app = await loadApp();

    app.appState.users.push(userFixture());
    app.appState.complaints.push(complaintFixture());
    app.call('saveData');

    expect(app.storedJson('cms_users')).toHaveLength(1);
    expect(app.storedJson('cms_complaints')[0].id).toBe('c1');
    expect(app.storedJson('cms_currentUser')).toBeNull();
  });

  it('persists the current user when one is logged in', async () => {
    app = await loggedInApp();

    app.appState.currentUser.name = '改名';
    app.call('saveData');

    expect(app.storedJson('cms_currentUser').name).toBe('改名');
  });

  it('leaves a stale stored session behind after logout (known limitation)', async () => {
    app = await loggedInApp();

    app.call('handleLogout');

    expect(app.appState.currentUser).toBeNull();
    expect(app.storedJson('cms_currentUser')).not.toBeNull();
  });
});

describe('showToast', () => {
  it('marks success and error styles and slides the toast in', async () => {
    app = await loggedInApp();

    app.call('showToast', '成功了');
    expect(app.toastMessage()).toBe('成功了');
    expect(app.elements.toast.classList.contains('translate-x-full')).toBe(false);
    expect(app.toastIsError()).toBe(false);

    app.call('showToast', '失败了', true);
    expect(app.toastMessage()).toBe('失败了');
    expect(app.toastIsError()).toBe(true);
  });
});
