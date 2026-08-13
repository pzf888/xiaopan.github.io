// 导出：Word(docx) / PDF / PowerPoint(pptx)
import {
  Document,
  Packer,
  Paragraph,
  HeadingLevel,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  BorderStyle
} from 'docx'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'
import PptxGenJS from 'pptxgenjs'
import { STEPS, META_FIELDS } from './schema'
import { isTauri } from './storage'

function sanitize(name) {
  return (name || '8D报告').replace(/[\\/:*?"<>|]/g, '_').slice(0, 80)
}

// 统一保存：Tauri 下弹出保存对话框写入磁盘，浏览器下触发下载
async function saveBinary(bytes, fileName, extName, extensions) {
  if (isTauri()) {
    const { save } = await import('@tauri-apps/plugin-dialog')
    const { writeFile } = await import('@tauri-apps/plugin-fs')
    const path = await save({
      defaultPath: fileName,
      filters: [{ name: extName, extensions }]
    })
    if (!path) return null
    await writeFile(path, bytes)
    return path
  }
  const blob = new Blob([bytes])
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  URL.revokeObjectURL(url)
  return fileName
}

async function toUint8(input) {
  if (input instanceof Uint8Array) return input
  if (input instanceof ArrayBuffer) return new Uint8Array(input)
  if (input instanceof Blob) return new Uint8Array(await input.arrayBuffer())
  throw new Error('不支持的数据类型')
}

const val = (v) => (v && String(v).trim() ? String(v) : '—')

/* ---------------------------- Word (docx) ---------------------------- */

function cell(text, opts = {}) {
  return new TableCell({
    width: { size: opts.width || 50, type: WidthType.PERCENTAGE },
    shading: opts.shading ? { fill: opts.shading } : undefined,
    children: String(text)
      .split('\n')
      .map(
        (line) =>
          new Paragraph({
            children: [new TextRun({ text: line, bold: !!opts.bold, size: 22, font: '微软雅黑' })]
          })
      )
  })
}

export async function exportDocx(report) {
  const children = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      heading: HeadingLevel.TITLE,
      children: [new TextRun({ text: report.title || '8D 报告', bold: true, size: 40, font: '微软雅黑' })]
    }),
    new Paragraph({ text: '' })
  ]

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: META_FIELDS.map(
        (f) =>
          new TableRow({
            children: [cell(f.label, { bold: true, width: 25, shading: 'EFEFEF' }), cell(val(report.meta?.[f.key]), { width: 75 })]
          })
      )
    })
  )

  for (const step of STEPS) {
    children.push(new Paragraph({ text: '' }))
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [new TextRun({ text: step.title, bold: true, size: 28, font: '微软雅黑' })]
      })
    )
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: {
          top: { style: BorderStyle.SINGLE, size: 1 },
          bottom: { style: BorderStyle.SINGLE, size: 1 },
          left: { style: BorderStyle.SINGLE, size: 1 },
          right: { style: BorderStyle.SINGLE, size: 1 }
        },
        rows: step.fields.map(
          (f) =>
            new TableRow({
              children: [
                cell(f.label, { bold: true, width: 25, shading: 'EFEFEF' }),
                cell(val(report.steps?.[step.id]?.[f.key]), { width: 75 })
              ]
            })
        )
      })
    )
  }

  const doc = new Document({
    creator: '8D报告助手',
    title: report.title || '8D 报告',
    sections: [{ properties: {}, children }]
  })

  const blob = await Packer.toBlob(doc)
  return saveBinary(await toUint8(blob), `${sanitize(report.title)}.docx`, 'Word 文档', ['docx'])
}

/* ------------------------------- PDF ------------------------------- */
// 通过 html2canvas 截取预览区域生成 PDF，避免中文字体缺失导致乱码

// 在理想分页位置附近向上寻找一条“空白扫描线”，避免把表格行从中间切断
function findBreak(canvas, ctx, idealY, maxLift) {
  const minY = Math.max(1, Math.floor(idealY - maxLift))
  const { width } = canvas
  const step = Math.max(1, Math.floor(width / 240))
  for (let y = Math.floor(idealY); y >= minY; y--) {
    const row = ctx.getImageData(0, y, width, 1).data
    let blank = true
    for (let x = 0; x < width; x += step) {
      const i = x * 4
      // 亮度低于阈值视为文字内容；浅灰表格线不算
      const lum = 0.299 * row[i] + 0.587 * row[i + 1] + 0.114 * row[i + 2]
      if (lum < 200) {
        blank = false
        break
      }
    }
    if (blank) return y
  }
  return Math.floor(idealY)
}

export async function exportPdf(report, element) {
  if (!element) throw new Error('缺少用于生成 PDF 的预览节点')

  const canvas = await html2canvas(element, {
    scale: 2,
    backgroundColor: '#ffffff',
    useCORS: true,
    windowWidth: element.scrollWidth,
    windowHeight: element.scrollHeight
  })

  const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' })
  const pageW = pdf.internal.pageSize.getWidth()
  const pageH = pdf.internal.pageSize.getHeight()
  const margin = 10
  const imgW = pageW - margin * 2
  const usableH = pageH - margin * 2

  // 每页可容纳的画布像素高度
  const pageCanvasH = (canvas.width * usableH) / imgW
  const ctx = canvas.getContext('2d', { willReadFrequently: true })

  const slice = document.createElement('canvas')
  const sliceCtx = slice.getContext('2d')

  let y = 0
  let first = true
  while (y < canvas.height) {
    let end = Math.min(canvas.height, y + pageCanvasH)
    if (end < canvas.height) {
      end = findBreak(canvas, ctx, end, pageCanvasH * 0.2)
      if (end <= y) end = Math.min(canvas.height, y + pageCanvasH)
    }

    const h = end - y
    slice.width = canvas.width
    slice.height = h
    sliceCtx.fillStyle = '#ffffff'
    sliceCtx.fillRect(0, 0, slice.width, slice.height)
    sliceCtx.drawImage(canvas, 0, y, canvas.width, h, 0, 0, canvas.width, h)

    if (!first) pdf.addPage()
    pdf.addImage(slice.toDataURL('image/jpeg', 0.92), 'JPEG', margin, margin, imgW, (h * imgW) / canvas.width)
    first = false
    y = end
  }

  const bytes = new Uint8Array(pdf.output('arraybuffer'))
  return saveBinary(bytes, `${sanitize(report.title)}.pdf`, 'PDF 文档', ['pdf'])
}

/* ------------------------------- PPTX ------------------------------- */

export async function exportPptx(report) {
  const pptx = new PptxGenJS()
  pptx.layout = 'LAYOUT_16x9'
  pptx.author = '8D报告助手'
  pptx.title = report.title || '8D 报告'

  const BG = '111827'
  const FG = 'F1F5F9'
  const ACCENT = '4F8CFF'

  const cover = pptx.addSlide()
  cover.background = { color: BG }
  cover.addText(report.title || '8D 报告', {
    x: 0.6,
    y: 1.8,
    w: 8.8,
    h: 1.2,
    fontSize: 40,
    bold: true,
    color: FG,
    fontFace: '微软雅黑'
  })
  cover.addText(
    META_FIELDS.map((f) => `${f.label}：${val(report.meta?.[f.key])}`).join('    |    '),
    { x: 0.6, y: 3.1, w: 8.8, h: 1.4, fontSize: 12, color: ACCENT, fontFace: '微软雅黑' }
  )

  for (const step of STEPS) {
    const slide = pptx.addSlide()
    slide.background = { color: BG }
    slide.addText(step.title, {
      x: 0.5,
      y: 0.35,
      w: 9,
      h: 0.6,
      fontSize: 26,
      bold: true,
      color: ACCENT,
      fontFace: '微软雅黑'
    })
    const rows = step.fields.map((f) => [
      { text: f.label, options: { bold: true, color: FG, fill: { color: '1F2937' }, fontFace: '微软雅黑' } },
      { text: val(report.steps?.[step.id]?.[f.key]), options: { color: FG, fontFace: '微软雅黑' } }
    ])
    slide.addTable(rows, {
      x: 0.5,
      y: 1.1,
      w: 9,
      colW: [2.2, 6.8],
      fontSize: 12,
      border: { pt: 1, color: '374151' },
      valign: 'top'
    })
  }

  const data = await pptx.write({ outputType: 'arraybuffer' })
  return saveBinary(await toUint8(data), `${sanitize(report.title)}.pptx`, 'PowerPoint 演示文稿', ['pptx'])
}
