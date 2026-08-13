import { describe, it, expect, afterEach } from 'vitest';
import { loggedInApp, complaintFixture } from './helpers/loadApp.js';

const submitEvent = () => ({ preventDefault() {} });

let app;

afterEach(() => {
  app?.close();
  app = undefined;
});

function fillComplaintForm(overrides = {}) {
  const values = {
    customerName: '客户B',
    productModel: 'MODEL-9',
    complaintType: 'appearance',
    floor: '4',
    description: '外观划伤',
    causeAnalysis: '搬运磕碰',
    improvement: '增加缓冲',
    status: 'processing',
    ...overrides
  };

  for (const [key, value] of Object.entries(values)) {
    app.elements[key].value = value;
  }
  app.appState.imageData = 'data:image/png;base64,IMG';
}

describe('saveComplaint validation', () => {
  it('refuses to save when a required field is blank', async () => {
    app = await loggedInApp();
    fillComplaintForm({ customerName: '   ' });

    app.call('saveComplaint', submitEvent());

    expect(app.appState.complaints).toEqual([]);
    expect(app.toastMessage()).toBe('请填写所有必填字段并上传不良照片');
    expect(app.toastIsError()).toBe(true);
  });

  it('refuses to save without a defect photo', async () => {
    app = await loggedInApp();
    fillComplaintForm();
    app.appState.imageData = null;

    app.call('saveComplaint', submitEvent());

    expect(app.appState.complaints).toEqual([]);
    expect(app.toastMessage()).toBe('请填写所有必填字段并上传不良照片');
  });
});

describe('saveComplaint creation', () => {
  it('prepends the new complaint with trimmed values and audit fields', async () => {
    app = await loggedInApp({ complaints: [complaintFixture()] });
    fillComplaintForm({ customerName: '  客户B  ', description: '  外观划伤  ' });

    app.call('saveComplaint', submitEvent());

    const [created, existing] = app.appState.complaints;
    expect(existing.id).toBe('c1');
    expect(created).toMatchObject({
      customerName: '客户B',
      productModel: 'MODEL-9',
      type: 'appearance',
      floor: '4',
      description: '外观划伤',
      causeAnalysis: '搬运磕碰',
      improvement: '增加缓冲',
      status: 'processing',
      imageData: 'data:image/png;base64,IMG',
      createdBy: '1001'
    });
    expect(created.id).toMatch(/^[a-z0-9]+$/);
    expect(Date.parse(created.updatedAt) - Date.parse(created.createdAt)).toBeLessThan(1000);
    expect(app.storedJson('cms_complaints')).toHaveLength(2);
    expect(app.toastMessage()).toBe('客诉添加成功');
  });

  it('returns to the list page after saving', async () => {
    app = await loggedInApp();
    fillComplaintForm();

    app.call('saveComplaint', submitEvent());

    expect(app.elements.listPage.classList.contains('hidden')).toBe(false);
    expect(app.elements.formPage.classList.contains('hidden')).toBe(true);
  });
});

describe('saveComplaint editing', () => {
  it('replaces the existing complaint in place and keeps createdAt', async () => {
    app = await loggedInApp({ complaints: [complaintFixture(), complaintFixture({ id: 'c2' })] });

    app.call('editComplaint', 'c2');
    app.elements.customerName.value = '客户改名';
    app.elements.status.value = 'resolved';

    app.call('saveComplaint', submitEvent());

    expect(app.appState.complaints).toHaveLength(2);
    const edited = app.appState.complaints.find((c) => c.id === 'c2');
    expect(edited.customerName).toBe('客户改名');
    expect(edited.status).toBe('resolved');
    expect(edited.createdAt).toBe('2024-01-01T00:00:00.000Z');
    expect(edited.updatedAt).not.toBe('2024-01-01T00:00:00.000Z');
    expect(app.appState.complaints.indexOf(edited)).toBe(1);
    expect(app.toastMessage()).toBe('客诉更新成功');
  });
});

describe('showFormPage / loadComplaintData', () => {
  it('opens a blank form for a new complaint', async () => {
    app = await loggedInApp({ complaints: [complaintFixture()] });
    app.appState.imageData = 'stale';

    app.call('showFormPage');

    expect(app.elements.formPageTitle.textContent).toBe('新增客诉');
    expect(app.elements.complaintId.value).toBe('');
    expect(app.appState.imageData).toBeNull();
    expect(app.appState.editingId).toBeNull();
    expect(app.elements.previewContainer.classList.contains('hidden')).toBe(true);
    expect(app.elements.formPage.classList.contains('hidden')).toBe(false);
  });

  it('fills the form from the stored complaint when editing', async () => {
    app = await loggedInApp({ complaints: [complaintFixture()] });

    app.call('editComplaint', 'c1');

    expect(app.elements.formPageTitle.textContent).toBe('编辑客诉');
    expect(app.elements.complaintId.value).toBe('c1');
    expect(app.elements.customerName.value).toBe('客户A');
    expect(app.elements.productModel.value).toBe('MODEL-1');
    expect(app.elements.complaintType.value).toBe('performance');
    expect(app.elements.floor.value).toBe('2');
    expect(app.elements.status.value).toBe('pending');
    expect(app.appState.editingId).toBe('c1');
    expect(app.appState.imageData).toBe('data:image/png;base64,AAA');
    expect(app.elements.previewContainer.classList.contains('hidden')).toBe(false);
  });

  it('falls back to empty strings for optional fields', async () => {
    app = await loggedInApp({
      complaints: [complaintFixture({ causeAnalysis: undefined, improvement: undefined, status: undefined })]
    });

    app.call('editComplaint', 'c1');

    expect(app.elements.causeAnalysis.value).toBe('');
    expect(app.elements.improvement.value).toBe('');
    expect(app.elements.status.value).toBe('pending');
  });

  it('warns when the complaint is missing', async () => {
    app = await loggedInApp();

    app.call('editComplaint', 'missing');

    expect(app.toastMessage()).toBe('客诉数据不存在');
    expect(app.toastIsError()).toBe(true);
    expect(app.elements.complaintId.value).toBe('');
    // Current behaviour: loadComplaintData()'s showListPage() is undone by the
    // page switch at the end of showFormPage(), so an empty form stays visible.
    expect(app.elements.formPage.classList.contains('hidden')).toBe(false);
  });
});

describe('deleteComplaint', () => {
  it('keeps the record when the confirmation is declined', async () => {
    app = await loggedInApp({ complaints: [complaintFixture()] });
    app.window.confirm = () => false;

    app.call('deleteComplaint', 'c1');

    expect(app.appState.complaints).toHaveLength(1);
  });

  it('removes only the requested record and persists the result', async () => {
    app = await loggedInApp({ complaints: [complaintFixture(), complaintFixture({ id: 'c2' })] });

    app.call('deleteComplaint', 'c1');

    expect(app.appState.complaints.map((c) => c.id)).toEqual(['c2']);
    expect(app.storedJson('cms_complaints').map((c) => c.id)).toEqual(['c2']);
    expect(app.toastMessage()).toBe('客诉已删除');
  });
});

describe('viewComplaint', () => {
  it('ignores unknown ids', async () => {
    app = await loggedInApp();

    app.call('viewComplaint', 'missing');

    expect(app.appState.detailId).toBeNull();
    expect(app.elements.detailModal.classList.contains('hidden')).toBe(true);
  });

  it('renders the detail modal with translated type, status and creator', async () => {
    app = await loggedInApp({ complaints: [complaintFixture({ type: 'supplier', status: 'resolved' })] });

    app.call('viewComplaint', 'c1');

    const text = app.elements.detailContent.textContent;
    expect(app.appState.detailId).toBe('c1');
    expect(app.elements.detailModal.classList.contains('hidden')).toBe(false);
    expect(text).toContain('供应商来料不良');
    expect(text).toContain('已解决');
    expect(text).toContain('小潘');
    expect(app.document.getElementById('detail-image').getAttribute('src')).toBe(
      'data:image/png;base64,AAA'
    );
  });

  it('shows a placeholder for a complaint created by an unknown user', async () => {
    app = await loggedInApp({ complaints: [complaintFixture({ createdBy: '9999' })] });

    app.call('viewComplaint', 'c1');

    expect(app.elements.detailContent.textContent).toContain('未知');
  });

  it('falls back to 未填写 for empty analysis fields', async () => {
    app = await loggedInApp({ complaints: [complaintFixture({ causeAnalysis: '', improvement: '' })] });

    app.call('viewComplaint', 'c1');

    expect(app.elements.detailContent.textContent.match(/未填写/g)).toHaveLength(2);
  });

  it('opens and closes a fullscreen overlay when the photo is clicked', async () => {
    app = await loggedInApp({ complaints: [complaintFixture()] });
    app.call('viewComplaint', 'c1');

    app.document.getElementById('detail-image').click();

    const overlay = app.document.querySelector('body > div.fixed.inset-0.bg-black\\/90');
    expect(overlay).not.toBeNull();
    expect(app.document.body.style.overflow).toBe('hidden');

    overlay.querySelector('button').click();

    expect(app.document.body.contains(overlay)).toBe(false);
    expect(app.document.body.style.overflow).toBe('');
  });

  it('closes the detail modal and restores scrolling', async () => {
    app = await loggedInApp({ complaints: [complaintFixture()] });
    app.call('viewComplaint', 'c1');

    app.call('closeDetailModal');

    expect(app.elements.detailModal.classList.contains('hidden')).toBe(true);
    expect(app.document.body.style.overflow).toBe('');
  });

  it('switches from the detail modal into the edit form', async () => {
    app = await loggedInApp({ complaints: [complaintFixture()] });
    app.call('viewComplaint', 'c1');

    app.call('editFromDetail');

    expect(app.elements.detailModal.classList.contains('hidden')).toBe(true);
    expect(app.elements.formPageTitle.textContent).toBe('编辑客诉');
    expect(app.elements.complaintId.value).toBe('c1');
  });
});

describe('generateId', () => {
  it('produces unique lowercase base36 ids', async () => {
    app = await loggedInApp();

    const ids = new Set(Array.from({ length: 50 }, () => app.call('generateId')));

    expect(ids.size).toBe(50);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+$/);
  });
});
