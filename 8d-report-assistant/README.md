# 8D报告助手

基于 **Tauri 2 + Vue 3 + TailwindCSS** 的 Windows 桌面端 8D 报告编写工具。中文深色界面，窗口标题为「8D报告助手」。

## 功能

1. **完整 D1–D8 表单**：基本信息（报告编号、客户、产品、零件号、日期）+ D1 成立小组、D2 描述问题、D3 临时对策、D4 原因分析、D5 永久对策、D6 实施验证、D7 预防再发生、D8 总结表彰，支持单行文本、多行文本、日期选择。
2. **本地持久化**：所有报告通过 Tauri Store 插件保存到 Windows 应用数据目录（`%APPDATA%\com.eightd.report.assistant\reports.json`），关闭软件后数据不丢失；支持多条报告新建、切换、搜索、删除。
3. **导出**：一键导出 **Word (.docx)**、**PDF (.pdf)**、**PowerPoint (.pptx)**，导出时弹出 Windows 保存对话框自行选择路径。
4. **中文深色界面**：全中文 UI，深色主题，A4 版式预览。
5. 仅面向 Windows 桌面，不含 iOS / Android 代码。

## 环境要求

- [Node.js](https://nodejs.org/) 18 或以上
- [Rust](https://www.rust-lang.org/tools/install) 1.88 或以上（`rustup` 安装 stable 最新版，工具链 `stable-x86_64-pc-windows-msvc`）
- Visual Studio Build Tools（含「使用 C++ 的桌面开发」工作负载）
- WebView2 运行时（Windows 10/11 一般已自带，未安装时打包程序会自动下载）

## 快速开始

```bash
# 1. 安装依赖
npm install

# 2. 启动桌面开发模式（热重载）
npm run tauri dev

# 3. 打包生成 Windows 安装包（.msi / .exe）
npm run tauri build
```

打包产物位置：

```
src-tauri/target/release/bundle/msi/*.msi
src-tauri/target/release/bundle/nsis/*-setup.exe
```

其他命令：

```bash
npm run dev      # 仅启动前端（浏览器调试，数据回退到 localStorage）
npm run build    # 仅构建前端静态文件到 dist/
```

## 项目结构

```
.
├─ index.html                     # 页面入口
├─ package.json                   # 依赖与脚本
├─ vite.config.js                 # Vite 配置（固定 1420 端口供 Tauri 使用）
├─ tailwind.config.js             # Tailwind 深色主题配置
├─ postcss.config.js
├─ src/
│  ├─ main.js                     # Vue 应用入口
│  ├─ App.vue                     # 主界面：列表 + 编辑 + 预览 + 导出
│  ├─ assets/main.css             # Tailwind 与深色主题样式
│  ├─ components/
│  │  ├─ FieldInput.vue           # 文本 / 多行文本 / 日期输入控件
│  │  ├─ StepSection.vue          # 单个 D 步骤折叠卡片
│  │  ├─ ReportList.vue           # 报告列表：新建 / 搜索 / 删除
│  │  └─ ReportPreview.vue        # A4 白底预览（同时作为 PDF 渲染源）
│  ├─ views/ReportEditor.vue      # D1–D8 表单编辑页
│  └─ lib/
│     ├─ schema.js                # D1–D8 字段定义与空报告生成
│     ├─ storage.js               # 本地持久化（Tauri Store / localStorage 回退）
│     └─ export.js                # docx / PDF / pptx 导出实现
└─ src-tauri/
   ├─ tauri.conf.json             # 窗口标题、打包目标（msi / nsis）
   ├─ Cargo.toml
   ├─ build.rs
   ├─ capabilities/default.json   # store / fs / dialog 权限
   ├─ icons/                      # 应用图标
   └─ src/{main.rs,lib.rs}        # Rust 入口，注册插件
```

## 使用说明

1. 左侧点击 **+ 新建报告** 创建一条报告，可在列表中搜索、切换、删除（删除有二次确认）。
2. 在右侧填写基本信息与 D1–D8 各步骤，内容改动后自动保存（也可点顶部「保存」立即写盘）；进度条显示报告完成度。
3. 点击顶部 **预览** 查看 A4 版式效果。
4. 点击 **导出 Word / 导出 PDF / 导出 PPT**，在弹出的对话框中选择保存位置即可。

> PDF 导出采用预览版式截图渲染，可完整保留中文字体，无需额外安装字体文件。

## 数据存放位置

| 场景 | 位置 |
| --- | --- |
| 桌面应用 | `%APPDATA%\com.eightd.report.assistant\reports.json` |
| 浏览器调试 (`npm run dev`) | 浏览器 `localStorage` 的 `eight-d-reports` 键 |
