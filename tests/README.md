# 单元测试 / Unit tests

应用是单文件页面（`小潘客诉处理系统升级版Y.html`），所有逻辑都写在内联 `<script>` 中。
测试用 jsdom 直接加载该 HTML 并执行内联脚本，CDN 依赖（Chart.js、SheetJS、Tailwind）用桩替换。

```bash
npm install
npm test
```

- `tests/helpers/loadApp.js`：加载应用、注入桩、暴露 `appState` / `elements` / `localStorage` 断言辅助。
- `tests/function-coverage.test.js`：包装内联脚本中所有全局函数，跑一遍完整业务流程，
  断言没有函数未被调用（`initApp` 除外，见文件内注释）。

Note: `%` coverage from `v8`/`istanbul` cannot see code executed inside jsdom's
own context, so `function-coverage.test.js` is the coverage guard for this repo.
