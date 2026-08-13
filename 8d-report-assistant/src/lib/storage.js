// 本地持久化：Tauri 环境下使用 store 插件写入应用数据目录（关闭软件数据不丢失）
// 浏览器环境（npm run dev 直接开网页调试）自动回退到 localStorage
import { load } from '@tauri-apps/plugin-store'

const STORE_FILE = 'reports.json'
const KEY = 'reports'
const LS_KEY = 'eight-d-reports'

let storePromise = null

export function isTauri() {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

async function getStore() {
  if (!storePromise) storePromise = load(STORE_FILE, { autoSave: false })
  return storePromise
}

export async function loadReports() {
  if (!isTauri()) {
    try {
      return JSON.parse(localStorage.getItem(LS_KEY) || '[]')
    } catch {
      return []
    }
  }
  const store = await getStore()
  const data = await store.get(KEY)
  return Array.isArray(data) ? data : []
}

export async function saveReports(reports) {
  if (!isTauri()) {
    localStorage.setItem(LS_KEY, JSON.stringify(reports))
    return
  }
  const store = await getStore()
  await store.set(KEY, reports)
  await store.save()
}
