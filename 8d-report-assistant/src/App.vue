<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import ReportList from './components/ReportList.vue'
import ReportEditor from './views/ReportEditor.vue'
import ReportPreview from './components/ReportPreview.vue'
import { createEmptyReport } from './lib/schema'
import { loadReports, saveReports } from './lib/storage'
import { exportDocx, exportPdf, exportPptx } from './lib/export'

const reports = ref([])
const currentId = ref('')
const ready = ref(false)
const busy = ref(false)
const toast = ref(null)
const pendingDeleteId = ref('')
const previewMode = ref(false)
const previewEl = ref(null)

const current = computed(() => reports.value.find((r) => r.id === currentId.value) || null)
const pendingDelete = computed(() => reports.value.find((r) => r.id === pendingDeleteId.value) || null)

let saveTimer = null

function notify(message, type = 'info') {
  toast.value = { message, type }
  setTimeout(() => (toast.value = null), 2600)
}

onMounted(async () => {
  try {
    reports.value = await loadReports()
  } catch (e) {
    notify(`读取本地数据失败：${e}`, 'error')
  }
  if (reports.value.length === 0) {
    const r = createEmptyReport('示例 8D 报告')
    reports.value = [r]
  }
  currentId.value = reports.value[0].id
  ready.value = true
})

// 任何修改都自动持久化（防抖 400ms）
watch(
  reports,
  (val) => {
    if (!ready.value) return
    clearTimeout(saveTimer)
    saveTimer = setTimeout(async () => {
      try {
        await saveReports(JSON.parse(JSON.stringify(val)))
      } catch (e) {
        notify(`保存失败：${e}`, 'error')
      }
    }, 400)
  },
  { deep: true }
)

function createReport() {
  const r = createEmptyReport(`新建 8D 报告 ${reports.value.length + 1}`)
  reports.value.unshift(r)
  currentId.value = r.id
  previewMode.value = false
  notify('已新建报告')
}

function removeReport(id) {
  pendingDeleteId.value = id
}

function confirmDelete() {
  const id = pendingDeleteId.value
  reports.value = reports.value.filter((r) => r.id !== id)
  if (currentId.value === id) currentId.value = reports.value[0]?.id || ''
  pendingDeleteId.value = ''
  notify('报告已删除')
}

function touch() {
  if (current.value) current.value.updatedAt = new Date().toISOString()
}

async function saveNow() {
  try {
    await saveReports(JSON.parse(JSON.stringify(reports.value)))
    notify('已保存到本地')
  } catch (e) {
    notify(`保存失败：${e}`, 'error')
  }
}

async function runExport(kind) {
  if (!current.value || busy.value) return
  busy.value = true
  try {
    let path = null
    if (kind === 'docx') path = await exportDocx(current.value)
    else if (kind === 'pptx') path = await exportPptx(current.value)
    else path = await exportPdf(current.value, previewEl.value)
    notify(path ? `导出成功：${path}` : '已取消导出')
  } catch (e) {
    notify(`导出失败：${e?.message || e}`, 'error')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="flex h-screen w-screen overflow-hidden bg-base-900 text-slate-100">
    <ReportList
      :reports="reports"
      :current-id="currentId"
      @select="(id) => ((currentId = id), (previewMode = false))"
      @create="createReport"
      @remove="removeReport"
    />

    <main class="flex min-w-0 flex-1 flex-col">
      <header class="flex items-center justify-between gap-4 border-b border-base-700 bg-base-800 px-5 py-3">
        <div class="min-w-0">
          <h1 class="truncate text-base font-semibold">8D报告助手</h1>
          <p class="truncate text-xs text-slate-500">
            {{ current ? current.title : '未选择报告' }} · 数据自动保存在本地
          </p>
        </div>

        <div class="flex shrink-0 items-center gap-2">
          <button class="btn-ghost" :disabled="!current" @click="previewMode = !previewMode">
            {{ previewMode ? '返回编辑' : '预览' }}
          </button>
          <button class="btn-ghost" :disabled="!current" @click="saveNow">保存</button>
          <button class="btn-ghost" :disabled="!current || busy" @click="runExport('docx')">导出 Word</button>
          <button class="btn-ghost" :disabled="!current || busy" @click="runExport('pdf')">导出 PDF</button>
          <button class="btn-primary" :disabled="!current || busy" @click="runExport('pptx')">导出 PPT</button>
        </div>
      </header>

      <div class="min-h-0 flex-1 overflow-y-auto">
        <div v-if="!current" class="flex h-full items-center justify-center text-sm text-slate-500">
          请在左侧新建或选择一份 8D 报告
        </div>

        <div v-else-if="previewMode" class="p-6">
          <ReportPreview :report="current" />
        </div>

        <ReportEditor v-else :report="current" @change="touch" />
      </div>
    </main>

    <!-- PDF 导出用的白底渲染节点：置于界面下方（z-index 为负），不影响交互 -->
    <div
      ref="previewEl"
      aria-hidden="true"
      class="pointer-events-none fixed left-0 top-0 -z-10 w-[794px] bg-white"
    >
      <ReportPreview v-if="current" :report="current" />
    </div>

    <!-- 删除确认 -->
    <div
      v-if="pendingDelete"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
      @click.self="pendingDeleteId = ''"
    >
      <div class="card w-96 p-5">
        <h3 class="text-sm font-semibold">删除报告</h3>
        <p class="mt-2 text-sm text-slate-400">
          确定删除「{{ pendingDelete.title }}」吗？该操作不可恢复。
        </p>
        <div class="mt-5 flex justify-end gap-2">
          <button class="btn-ghost" @click="pendingDeleteId = ''">取消</button>
          <button class="btn-danger" @click="confirmDelete">确认删除</button>
        </div>
      </div>
    </div>

    <!-- 提示 -->
    <div
      v-if="toast"
      class="fixed bottom-5 left-1/2 z-50 max-w-[70vw] -translate-x-1/2 rounded-md px-4 py-2 text-sm shadow-lg"
      :class="toast.type === 'error' ? 'bg-red-900/90 text-red-100' : 'bg-base-600 text-slate-100'"
    >
      {{ toast.message }}
    </div>
  </div>
</template>
