import { describe, it, expect, afterEach } from 'vitest';
import { loggedInApp, complaintFixture } from './helpers/loadApp.js';

let app;

afterEach(() => {
  app?.close();
  app = undefined;
});

describe('exportToExcel', () => {
  it('refuses to export an empty dataset', async () => {
    app = await loggedInApp();

    app.call('exportToExcel');

    expect(app.xlsxCalls.writeFile).toHaveLength(0);
    expect(app.toastMessage()).toBe('没有数据可导出');
    expect(app.toastIsError()).toBe(true);
  });

  it('maps every complaint to Chinese column headers', async () => {
    app = await loggedInApp({
      complaints: [
        complaintFixture({
          type: 'appearance',
          status: 'processing',
          floor: '4',
          causeAnalysis: '',
          improvement: ''
        })
      ]
    });

    app.call('exportToExcel');

    const [row] = app.xlsxCalls.jsonToSheet[0];
    expect(row['客户名称']).toBe('客户A');
    expect(row['机种型号']).toBe('MODEL-1');
    expect(row['客诉类型']).toBe('外观不良');
    expect(row['所属楼层']).toBe('4楼');
    expect(row['创建人']).toBe('小潘');
    expect(row['问题描述']).toBe('描述');
    expect(row['原因分析']).toBe('');
    expect(row['改善对策']).toBe('');
    expect(row['处理状态']).toBe('处理中');
    expect(row['创建时间']).toBe(new Date('2024-01-01T00:00:00.000Z').toLocaleString());
  });

  it('translates each complaint type and status', async () => {
    app = await loggedInApp({
      complaints: [
        complaintFixture({ id: 'a', type: 'performance', status: 'pending' }),
        complaintFixture({ id: 'b', type: 'appearance', status: 'processing' }),
        complaintFixture({ id: 'c', type: 'supplier', status: 'resolved' }),
        complaintFixture({ id: 'd', type: 'other', status: 'other' })
      ]
    });

    app.call('exportToExcel');

    const sheet = app.xlsxCalls.jsonToSheet[0];
    expect(sheet.map((r) => r['客诉类型'])).toEqual(['性能不良', '外观不良', '供应商来料不良', '']);
    expect(sheet.map((r) => r['处理状态'])).toEqual(['未处理', '处理中', '已解决', '']);
  });

  it('exports unknown creators as 未知', async () => {
    app = await loggedInApp({ complaints: [complaintFixture({ createdBy: 'ghost' })] });

    app.call('exportToExcel');

    expect(app.xlsxCalls.jsonToSheet[0][0]['创建人']).toBe('未知');
  });

  it('writes a single named worksheet to a dated file', async () => {
    app = await loggedInApp({ complaints: [complaintFixture()] });

    app.call('exportToExcel');

    expect(app.xlsxCalls.appendSheet).toHaveLength(1);
    expect(app.xlsxCalls.appendSheet[0].name).toBe('客诉记录');
    expect(app.xlsxCalls.writeFile).toHaveLength(1);
    expect(app.xlsxCalls.writeFile[0].fileName).toMatch(/^客诉记录_[\d-]+\.xlsx$/);
    expect(app.toastMessage()).toBe('Excel导出成功');
  });

  it('exports from the full dataset, ignoring the active search filter', async () => {
    app = await loggedInApp({
      complaints: [complaintFixture({ id: 'a' }), complaintFixture({ id: 'b', customerName: '别的客户' })]
    });
    app.appState.searchTerm = '别的';
    app.call('renderComplaints');

    app.call('exportToExcel');

    expect(app.xlsxCalls.jsonToSheet[0]).toHaveLength(2);
  });
});
