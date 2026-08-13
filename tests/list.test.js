import { describe, it, expect, afterEach } from 'vitest';
import { loggedInApp, complaintFixture, userFixture } from './helpers/loadApp.js';

let app;

afterEach(() => {
  app?.close();
  app = undefined;
});

const manyComplaints = (count) =>
  Array.from({ length: count }, (_, i) =>
    complaintFixture({ id: `c${i}`, customerName: `客户${i}`, productModel: `M${i}` })
  );

const rows = () => Array.from(app.elements.complaintList.querySelectorAll('tr'));

describe('renderComplaints', () => {
  it('renders an empty-state row when there is no data', async () => {
    app = await loggedInApp();

    app.call('renderComplaints');

    expect(rows()).toHaveLength(1);
    expect(app.elements.complaintList.textContent).toContain('没有找到匹配的客诉数据');
  });

  it('renders one row per complaint with translated labels and creator name', async () => {
    app = await loggedInApp({
      complaints: [
        complaintFixture({ id: 'a', type: 'performance', status: 'pending', floor: '2' }),
        complaintFixture({ id: 'b', type: 'appearance', status: 'processing', floor: '4' }),
        complaintFixture({ id: 'c', type: 'supplier', status: 'resolved', createdBy: 'ghost' })
      ]
    });

    app.call('renderComplaints');

    const text = rows().map((tr) => tr.textContent);
    expect(text).toHaveLength(3);
    expect(text[0]).toContain('性能不良');
    expect(text[0]).toContain('未处理');
    expect(text[0]).toContain('2楼');
    expect(text[0]).toContain('小潘');
    expect(text[1]).toContain('外观不良');
    expect(text[1]).toContain('处理中');
    expect(text[2]).toContain('供应商来料不良');
    expect(text[2]).toContain('已解决');
    expect(text[2]).toContain('未知');
  });

  it('shows a thumbnail when a photo exists and a placeholder otherwise', async () => {
    app = await loggedInApp({
      complaints: [complaintFixture({ id: 'a' }), complaintFixture({ id: 'b', imageData: null })]
    });

    app.call('renderComplaints');

    const [withPhoto, withoutPhoto] = rows();
    expect(withPhoto.querySelector('img').getAttribute('src')).toBe('data:image/png;base64,AAA');
    expect(withoutPhoto.querySelector('img')).toBeNull();
    expect(withoutPhoto.textContent).toContain('无照片');
  });

  it('filters case-insensitively on customer name and product model', async () => {
    app = await loggedInApp({
      complaints: [
        complaintFixture({ id: 'a', customerName: 'Acme', productModel: 'X-1' }),
        complaintFixture({ id: 'b', customerName: 'Other', productModel: 'ACME-2' }),
        complaintFixture({ id: 'c', customerName: 'Nope', productModel: 'Y-3' })
      ]
    });

    app.appState.searchTerm = 'acme';
    app.call('renderComplaints');

    expect(rows()).toHaveLength(2);
  });

  it('renders the empty state when the search matches nothing', async () => {
    app = await loggedInApp({ complaints: [complaintFixture()] });

    app.appState.searchTerm = 'zzz';
    app.call('renderComplaints');

    expect(app.elements.complaintList.textContent).toContain('没有找到匹配的客诉数据');
  });

  it('paginates to itemsPerPage rows and renders the remainder on the last page', async () => {
    app = await loggedInApp({ complaints: manyComplaints(12) });

    app.call('renderComplaints');
    expect(rows()).toHaveLength(10);
    expect(rows()[0].textContent).toContain('客户0');

    app.appState.currentPage = 2;
    app.call('renderComplaints');
    expect(rows()).toHaveLength(2);
    expect(rows()[0].textContent).toContain('客户10');
  });

  it('wires row buttons to view, edit and delete the matching record', async () => {
    app = await loggedInApp({ complaints: [complaintFixture({ id: 'a' }), complaintFixture({ id: 'b' })] });
    app.call('renderComplaints');

    rows()[1].querySelector('.view-btn').click();
    expect(app.appState.detailId).toBe('b');

    app.call('closeDetailModal');
    rows()[0].querySelector('.edit-btn').click();
    expect(app.elements.complaintId.value).toBe('a');

    app.call('renderComplaints');
    rows()[0].querySelector('.delete-btn').click();
    expect(app.appState.complaints.map((c) => c.id)).toEqual(['b']);
  });
});

describe('updateStatistics', () => {
  it('counts totals, resolved and pending complaints', async () => {
    app = await loggedInApp({
      complaints: [
        complaintFixture({ id: 'a', status: 'pending' }),
        complaintFixture({ id: 'b', status: 'pending' }),
        complaintFixture({ id: 'c', status: 'resolved' }),
        complaintFixture({ id: 'd', status: 'processing' })
      ]
    });

    app.call('updateStatistics');

    expect(app.elements.totalComplaints.textContent).toBe('4');
    expect(app.elements.resolvedComplaints.textContent).toBe('1');
    expect(app.elements.pendingComplaints.textContent).toBe('2');
    expect(app.elements.totalCount.textContent).toBe('4');
  });

  it('reports a 0-0 range and disables both pagination buttons when empty', async () => {
    app = await loggedInApp();

    app.call('updateStatistics');

    expect(app.elements.showingRange.textContent).toBe('0-0');
    expect(app.elements.prevPage.disabled).toBe(true);
    expect(app.elements.nextPage.disabled).toBe(true);
  });

  it('reports the visible range and pagination state per page', async () => {
    app = await loggedInApp({ complaints: manyComplaints(23) });

    app.call('updateStatistics');
    expect(app.elements.showingRange.textContent).toBe('1-10');
    expect(app.elements.prevPage.disabled).toBe(true);
    expect(app.elements.nextPage.disabled).toBe(false);

    app.appState.currentPage = 3;
    app.call('updateStatistics');
    expect(app.elements.showingRange.textContent).toBe('21-23');
    expect(app.elements.prevPage.disabled).toBe(false);
    expect(app.elements.nextPage.disabled).toBe(true);
  });
});

describe('updateCharts', () => {
  it('feeds type, floor and status counts into the three charts', async () => {
    app = await loggedInApp({
      complaints: [
        complaintFixture({ id: 'a', type: 'performance', floor: '2', status: 'pending' }),
        complaintFixture({ id: 'b', type: 'performance', floor: '4', status: 'processing' }),
        complaintFixture({ id: 'c', type: 'supplier', floor: '4', status: 'resolved' }),
        complaintFixture({ id: 'd', type: 'unknown', floor: '9', status: 'unknown' })
      ]
    });

    app.call('updateCharts');

    const { typeChart, floorChart, statusChart } = app.appState;
    expect(typeChart.data.datasets[0].data).toEqual([2, 0, 1]);
    expect(floorChart.data.datasets[0].data).toEqual([1, 2]);
    expect(statusChart.data.datasets[0].data).toEqual([1, 1, 1]);
    expect(typeChart.updateCount).toBeGreaterThan(0);
    expect(floorChart.updateCount).toBeGreaterThan(0);
    expect(statusChart.updateCount).toBeGreaterThan(0);
  });
});

describe('search and pagination controls', () => {
  it('resets to the first page when the search term changes', async () => {
    app = await loggedInApp({ complaints: manyComplaints(15) });
    app.appState.currentPage = 2;

    app.elements.searchInput.value = ' 客户1 ';
    app.elements.searchInput.dispatchEvent(new app.window.Event('input'));

    expect(app.appState.searchTerm).toBe('客户1');
    expect(app.appState.currentPage).toBe(1);
    expect(rows().length).toBeGreaterThan(0);
  });

  it('steps through pages and stops at the boundaries', async () => {
    app = await loggedInApp({ complaints: manyComplaints(15) });

    app.elements.prevPage.click();
    expect(app.appState.currentPage).toBe(1);

    app.elements.nextPage.click();
    expect(app.appState.currentPage).toBe(2);

    app.elements.nextPage.click();
    expect(app.appState.currentPage).toBe(2);

    app.elements.prevPage.click();
    expect(app.appState.currentPage).toBe(1);
  });
});

describe('page navigation', () => {
  it('highlights the active tab when switching pages', async () => {
    app = await loggedInApp();

    app.call('showFormPage');
    expect(app.elements.navAdd.classList.contains('text-primary')).toBe(true);
    expect(app.elements.navList.classList.contains('text-primary')).toBe(false);

    app.call('showListPage');
    expect(app.elements.navList.classList.contains('text-primary')).toBe(true);
    expect(app.elements.navAdd.classList.contains('text-primary')).toBe(false);
  });

  it('toggles the user dropdown and closes it on an outside click', async () => {
    app = await loggedInApp({ users: [userFixture()] });

    app.elements.userMenuButton.click();
    expect(app.elements.userDropdown.classList.contains('hidden')).toBe(false);

    app.document.body.click();
    expect(app.elements.userDropdown.classList.contains('hidden')).toBe(true);
  });

  it('toggles password visibility', async () => {
    app = await loggedInApp();

    app.elements.togglePassword.click();
    expect(app.elements.password.getAttribute('type')).toBe('text');

    app.elements.togglePassword.click();
    expect(app.elements.password.getAttribute('type')).toBe('password');
  });
});
