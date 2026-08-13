import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { vi } from 'vitest';

const APP_HTML = path.resolve(
  import.meta.dirname,
  '../../小潘客诉处理系统升级版Y.html'
);

function createChartStub() {
  return class Chart {
    constructor(ctx, config) {
      this.ctx = ctx;
      this.config = config;
      this.data = config.data;
      this.options = config.options;
      this.updateCount = 0;
    }

    update() {
      this.updateCount++;
    }
  };
}

function createXlsxStub() {
  const calls = {
    jsonToSheet: [],
    appendSheet: [],
    writeFile: []
  };

  const XLSX = {
    utils: {
      json_to_sheet(data) {
        calls.jsonToSheet.push(data);
        return { __sheet: data };
      },
      book_new() {
        return { sheets: [] };
      },
      book_append_sheet(workbook, worksheet, name) {
        calls.appendSheet.push({ workbook, worksheet, name });
        workbook.sheets.push({ worksheet, name });
      }
    },
    writeFile(workbook, fileName) {
      calls.writeFile.push({ workbook, fileName });
    }
  };

  return { XLSX, calls };
}

/**
 * Loads the single-file application into a fresh jsdom instance.
 *
 * The CDN dependencies (Chart.js, SheetJS, Tailwind) are never fetched; they are
 * replaced with stubs so the inline application script can run headlessly.
 */
export async function loadApp({ storage = {}, onScriptsEvaluated } = {}) {
  const html = fs.readFileSync(APP_HTML, 'utf8');
  const { XLSX, calls: xlsxCalls } = createXlsxStub();

  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    url: 'http://localhost/',
    pretendToBeVisual: true,
    beforeParse(window) {
      for (const [key, value] of Object.entries(storage)) {
        window.localStorage.setItem(key, value);
      }

      window.Chart = createChartStub();
      window.XLSX = XLSX;
      window.tailwind = { config: {} };
      window.alert = vi.fn();
      window.confirm = vi.fn(() => true);

      window.HTMLCanvasElement.prototype.getContext = () => ({
        canvas: {},
        fillRect: () => {},
        clearRect: () => {}
      });

      if (onScriptsEvaluated) {
        // `readystatechange` to "interactive" fires after the inline script has
        // been evaluated but before its DOMContentLoaded handler runs.
        window.document.addEventListener('readystatechange', () => {
          if (window.document.readyState === 'interactive') onScriptsEvaluated(window);
        });
      }
    }
  });

  const { window } = dom;

  // `appState` and `elements` are top-level `const` bindings of a classic
  // script, so they live in the global lexical scope rather than on `window`.
  const api = {
    dom,
    window,
    document: window.document,
    xlsxCalls,
    get appState() {
      return window.eval('appState');
    },
    get elements() {
      return window.eval('elements');
    },
    call(name, ...args) {
      return window[name](...args);
    },
    storedJson(key) {
      const raw = window.localStorage.getItem(key);
      return raw === null ? null : JSON.parse(raw);
    },
    toastMessage() {
      return window.document.getElementById('toast-message').textContent;
    },
    toastIsError() {
      return window.document
        .getElementById('toast-icon')
        .className.includes('exclamation-circle');
    },
    close() {
      window.close();
    }
  };

  await waitForInit(window);

  return api;
}

function waitForInit(window) {
  if (window.document.readyState === 'complete') return Promise.resolve();
  return new Promise((resolve) => {
    window.addEventListener('load', () => resolve(), { once: true });
  });
}

export function complaintFixture(overrides = {}) {
  return {
    id: 'c1',
    customerName: '客户A',
    productModel: 'MODEL-1',
    type: 'performance',
    floor: '2',
    description: '描述',
    causeAnalysis: '原因',
    improvement: '对策',
    status: 'pending',
    imageData: 'data:image/png;base64,AAA',
    createdBy: '1001',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides
  };
}

export function userFixture(overrides = {}) {
  return { id: '1001', name: '小潘', password: 'pw', ...overrides };
}

export function loggedInApp({ complaints = [], users = [userFixture()] } = {}) {
  return loadApp({
    storage: {
      cms_users: JSON.stringify(users),
      cms_complaints: JSON.stringify(complaints),
      cms_currentUser: JSON.stringify(users[0])
    }
  });
}
