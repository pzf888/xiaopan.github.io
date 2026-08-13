import { describe, it, expect, afterEach } from 'vitest';
import { loadApp, loggedInApp, userFixture } from './helpers/loadApp.js';

const submitEvent = () => ({ preventDefault() {} });

let app;

afterEach(() => {
  app?.close();
  app = undefined;
});

describe('handleLogin', () => {
  it('rejects empty credentials without touching state', async () => {
    app = await loadApp({ storage: { cms_users: JSON.stringify([userFixture()]) } });

    app.elements.employeeId.value = '  ';
    app.elements.password.value = '';
    app.call('handleLogin', submitEvent());

    expect(app.appState.currentUser).toBeNull();
    expect(app.toastMessage()).toBe('请输入工号和密码');
    expect(app.toastIsError()).toBe(true);
    expect(app.elements.loginModal.classList.contains('hidden')).toBe(false);
  });

  it('rejects a wrong password', async () => {
    app = await loadApp({ storage: { cms_users: JSON.stringify([userFixture()]) } });

    app.elements.employeeId.value = '1001';
    app.elements.password.value = 'wrong';
    app.call('handleLogin', submitEvent());

    expect(app.appState.currentUser).toBeNull();
    expect(app.toastMessage()).toBe('工号或密码错误');
    expect(app.toastIsError()).toBe(true);
  });

  it('logs in a known user, reveals the app and persists the session', async () => {
    app = await loadApp({ storage: { cms_users: JSON.stringify([userFixture()]) } });

    app.elements.employeeId.value = ' 1001 ';
    app.elements.password.value = 'pw';
    app.call('handleLogin', submitEvent());

    expect(app.appState.currentUser.id).toBe('1001');
    expect(app.elements.loginModal.classList.contains('hidden')).toBe(true);
    expect(app.elements.appContainer.classList.contains('hidden')).toBe(false);
    expect(app.elements.currentUserEl.textContent).toBe('小潘');
    expect(app.storedJson('cms_currentUser').id).toBe('1001');
    expect(app.toastMessage()).toBe('登录成功');
    expect(app.toastIsError()).toBe(false);
  });
});

describe('handleRegister', () => {
  it('requires every field', async () => {
    app = await loadApp();

    app.elements.registerId.value = '1002';
    app.elements.registerName.value = '';
    app.elements.registerPassword.value = 'pw';
    app.call('handleRegister', submitEvent());

    expect(app.appState.users).toEqual([]);
    expect(app.toastMessage()).toBe('请填写所有字段');
  });

  it('rejects a duplicate employee id', async () => {
    app = await loadApp({ storage: { cms_users: JSON.stringify([userFixture()]) } });

    app.elements.registerId.value = '1001';
    app.elements.registerName.value = '另一个人';
    app.elements.registerPassword.value = 'pw2';
    app.call('handleRegister', submitEvent());

    expect(app.appState.users).toHaveLength(1);
    expect(app.toastMessage()).toBe('该工号已被注册');
    expect(app.toastIsError()).toBe(true);
  });

  it('stores the new user and prefills the login form', async () => {
    app = await loadApp();

    app.elements.registerId.value = '1002';
    app.elements.registerName.value = '小李';
    app.elements.registerPassword.value = 'secret';
    app.call('handleRegister', submitEvent());

    expect(app.appState.users).toEqual([{ id: '1002', name: '小李', password: 'secret' }]);
    expect(app.storedJson('cms_users')).toHaveLength(1);
    expect(app.elements.registerModal.classList.contains('hidden')).toBe(true);
    expect(app.elements.loginModal.classList.contains('hidden')).toBe(false);
    expect(app.elements.employeeId.value).toBe('1002');
    expect(app.elements.password.value).toBe('');
    expect(app.toastMessage()).toBe('注册成功，请登录');
  });

  it('does not persist a session for a user that never logged in', async () => {
    app = await loadApp();

    app.elements.registerId.value = '1002';
    app.elements.registerName.value = '小李';
    app.elements.registerPassword.value = 'secret';
    app.call('handleRegister', submitEvent());

    expect(app.storedJson('cms_currentUser')).toBeNull();
  });
});

describe('handleLogout', () => {
  it('keeps the session when the confirmation is declined', async () => {
    app = await loggedInApp();
    app.window.confirm = () => false;

    app.call('handleLogout');

    expect(app.appState.currentUser).not.toBeNull();
    expect(app.elements.appContainer.classList.contains('hidden')).toBe(false);
  });

  it('clears the in-memory session and shows the login modal', async () => {
    app = await loggedInApp();

    app.call('handleLogout');

    expect(app.appState.currentUser).toBeNull();
    expect(app.elements.appContainer.classList.contains('hidden')).toBe(true);
    expect(app.elements.loginModal.classList.contains('hidden')).toBe(false);
    expect(app.toastMessage()).toBe('已退出登录');
  });
});

describe('profile editing', () => {
  it('prefills the profile modal from the current user', async () => {
    app = await loggedInApp();

    app.call('openProfileEdit');

    expect(app.elements.profileId.value).toBe('1001');
    expect(app.elements.profileName.value).toBe('小潘');
    expect(app.elements.profileModal.classList.contains('hidden')).toBe(false);
  });

  it('rejects an empty name', async () => {
    app = await loggedInApp();
    app.elements.profileName.value = '   ';

    app.call('saveProfile', submitEvent());

    expect(app.appState.currentUser.name).toBe('小潘');
    expect(app.toastMessage()).toBe('请输入姓名');
  });

  it('renames the user in state, storage and header', async () => {
    app = await loggedInApp();
    app.elements.profileName.value = ' 小潘二号 ';

    app.call('saveProfile', submitEvent());

    expect(app.appState.currentUser.name).toBe('小潘二号');
    expect(app.appState.users[0].name).toBe('小潘二号');
    expect(app.storedJson('cms_users')[0].name).toBe('小潘二号');
    expect(app.elements.currentUserEl.textContent).toBe('小潘二号');
    expect(app.elements.profileModal.classList.contains('hidden')).toBe(true);
  });
});

describe('saveNewPassword', () => {
  const fillPasswordForm = (current, next, confirm) => {
    app.elements.currentPassword.value = current;
    app.elements.newPassword.value = next;
    app.elements.confirmPassword.value = confirm;
  };

  it('requires all three fields', async () => {
    app = await loggedInApp();
    fillPasswordForm('pw', 'new', '');

    app.call('saveNewPassword', submitEvent());

    expect(app.appState.currentUser.password).toBe('pw');
    expect(app.toastMessage()).toBe('请填写所有字段');
  });

  it('rejects mismatched confirmation', async () => {
    app = await loggedInApp();
    fillPasswordForm('pw', 'new1', 'new2');

    app.call('saveNewPassword', submitEvent());

    expect(app.appState.currentUser.password).toBe('pw');
    expect(app.toastMessage()).toBe('两次输入的新密码不一致');
  });

  it('rejects a wrong current password', async () => {
    app = await loggedInApp();
    fillPasswordForm('nope', 'new', 'new');

    app.call('saveNewPassword', submitEvent());

    expect(app.appState.currentUser.password).toBe('pw');
    expect(app.toastMessage()).toBe('当前密码不正确');
  });

  it('updates the password for the current user and the user list', async () => {
    app = await loggedInApp({ users: [userFixture(), userFixture({ id: '1002', name: '小李' })] });
    fillPasswordForm('pw', 'new-pw', 'new-pw');

    app.call('saveNewPassword', submitEvent());

    expect(app.appState.currentUser.password).toBe('new-pw');
    expect(app.appState.users[0].password).toBe('new-pw');
    expect(app.appState.users[1].password).toBe('pw');
    expect(app.storedJson('cms_users')[0].password).toBe('new-pw');
    expect(app.elements.passwordModal.classList.contains('hidden')).toBe(true);
    expect(app.toastMessage()).toBe('密码修改成功，请重新登录');
  });
});
