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
  const imgH = (canvas.height * imgW) / canvas.width
  const imgData = canvas.toDataURL('image/jpeg', 0.92)

  let remaining = imgH
  let position = margin

  pdf.addImage(imgData, 'JPEG', margin, position, imgW, imgH)
  remaining -= pageH - margin * 2

  while (remaining > 0) {
    pdf.addPage()
    position = margin - (imgH - remaining) - margin
    pdf.addImage(imgData, 'JPEG', margin, position, imgW, imgH)
    remaining -= pageH - margin * 2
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
