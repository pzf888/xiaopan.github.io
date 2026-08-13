// 8D 报告数据结构定义：D1 - D8 各步骤字段
// type: 'text' 单行文本 | 'textarea' 多行文本 | 'date' 日期选择

export const META_FIELDS = [
  { key: 'reportNo', label: '报告编号', type: 'text', placeholder: '如 8D-2025-001' },
  { key: 'customer', label: '客户名称', type: 'text', placeholder: '如 XX 汽车股份有限公司' },
  { key: 'productName', label: '产品名称 / 型号', type: 'text', placeholder: '如 XX 控制器 / A100' },
  { key: 'partNo', label: '零件号', type: 'text', placeholder: '如 P-123456' },
  { key: 'issueDate', label: '问题发生日期', type: 'date' },
  { key: 'reportDate', label: '报告日期', type: 'date' }
]

export const STEPS = [
  {
    id: 'D1',
    title: 'D1 成立改善小组',
    desc: '确定跨部门小组成员、职责与组长。',
    fields: [
      { key: 'leader', label: '小组组长', type: 'text', placeholder: '姓名 / 部门' },
      { key: 'members', label: '小组成员', type: 'textarea', placeholder: '姓名 / 部门 / 职责，每行一位成员' },
      { key: 'startDate', label: '小组成立日期', type: 'date' },
      { key: 'remark', label: '备注', type: 'textarea', placeholder: '小组分工、沟通机制等' }
    ]
  },
  {
    id: 'D2',
    title: 'D2 描述问题',
    desc: '使用 5W2H 客观描述问题现象、范围与影响。',
    fields: [
      { key: 'description', label: '问题描述（5W2H）', type: 'textarea', placeholder: '何时、何地、何人、何物、为何、如何、多少' },
      { key: 'quantity', label: '不良数量 / 比例', type: 'text', placeholder: '如 12 件 / 3.5%' },
      { key: 'foundDate', label: '问题发现日期', type: 'date' },
      { key: 'impact', label: '影响范围', type: 'textarea', placeholder: '受影响批次、库存、在途、客户端' }
    ]
  },
  {
    id: 'D3',
    title: 'D3 实施临时对策',
    desc: '围堵措施，防止问题继续流出到客户端。',
    fields: [
      { key: 'actions', label: '临时对策内容', type: 'textarea', placeholder: '全检、隔离、返工、更换等' },
      { key: 'owner', label: '责任人', type: 'text' },
      { key: 'startDate', label: '实施日期', type: 'date' },
      { key: 'effect', label: '效果确认', type: 'textarea', placeholder: '围堵有效性验证结果' }
    ]
  },
  {
    id: 'D4',
    title: 'D4 原因分析',
    desc: '分析产生原因与流出原因，确认根本原因。',
    fields: [
      { key: 'occurCause', label: '产生原因分析', type: 'textarea', placeholder: '人机料法环测 / 5Why 分析' },
      { key: 'escapeCause', label: '流出原因分析', type: 'textarea', placeholder: '为什么没有被检出' },
      { key: 'rootCause', label: '根本原因（确认结论）', type: 'textarea' },
      { key: 'verifyDate', label: '原因验证日期', type: 'date' }
    ]
  },
  {
    id: 'D5',
    title: 'D5 制定永久对策',
    desc: '针对根本原因制定永久纠正措施并评估风险。',
    fields: [
      { key: 'actions', label: '永久对策方案', type: 'textarea' },
      { key: 'owner', label: '责任人', type: 'text' },
      { key: 'planDate', label: '计划完成日期', type: 'date' },
      { key: 'risk', label: '风险评估 / 副作用', type: 'textarea' }
    ]
  },
  {
    id: 'D6',
    title: 'D6 实施与验证永久对策',
    desc: '落地执行永久对策并验证有效性。',
    fields: [
      { key: 'implement', label: '实施情况', type: 'textarea' },
      { key: 'finishDate', label: '实际完成日期', type: 'date' },
      { key: 'verifyMethod', label: '验证方法', type: 'textarea', placeholder: '试产、抽检、数据对比等' },
      { key: 'verifyResult', label: '验证结果', type: 'textarea' }
    ]
  },
  {
    id: 'D7',
    title: 'D7 预防再发生',
    desc: '标准化，横向展开到同类产品与流程。',
    fields: [
      { key: 'standardize', label: '文件 / 标准更新', type: 'textarea', placeholder: 'FMEA、控制计划、作业指导书、检验标准' },
      { key: 'horizontal', label: '横向展开', type: 'textarea', placeholder: '同类产品、同类工序' },
      { key: 'training', label: '培训与宣导', type: 'textarea' },
      { key: 'finishDate', label: '完成日期', type: 'date' }
    ]
  },
  {
    id: 'D8',
    title: 'D8 小组总结与表彰',
    desc: '总结经验教训，关闭 8D 报告。',
    fields: [
      { key: 'summary', label: '总结与经验教训', type: 'textarea' },
      { key: 'reward', label: '表彰 / 致谢', type: 'textarea' },
      { key: 'closeDate', label: '报告关闭日期', type: 'date' },
      { key: 'approver', label: '批准人', type: 'text' }
    ]
  }
]

function todayISO() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function createEmptyReport(title = '未命名 8D 报告') {
  const meta = {}
  for (const f of META_FIELDS) meta[f.key] = ''
  meta.reportDate = todayISO()

  const steps = {}
  for (const s of STEPS) {
    steps[s.id] = {}
    for (const f of s.fields) steps[s.id][f.key] = ''
  }

  return {
    id: `r_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    title,
    meta,
    steps,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
}

// 计算报告完成度（已填写字段占比）
export function completion(report) {
  let total = 0
  let filled = 0
  for (const f of META_FIELDS) {
    total++
    if ((report.meta?.[f.key] || '').trim()) filled++
  }
  for (const s of STEPS) {
    for (const f of s.fields) {
      total++
      if ((report.steps?.[s.id]?.[f.key] || '').trim()) filled++
    }
  }
  return total === 0 ? 0 : Math.round((filled / total) * 100)
}
