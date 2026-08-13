// 客诉管理系统 - 共享脚本

// ===== 常量配置 =====
const STORAGE_KEYS = {
    users: 'cms_users',
    complaints: 'cms_complaints',
    currentUser: 'cms_currentUser'
};

// 客诉类型：文本、徽章样式与图表颜色集中定义
const COMPLAINT_TYPES = {
    performance: { label: '性能不良', badgeClass: 'bg-performance/10 text-performance', color: '#FF4D4F' },
    appearance: { label: '外观不良', badgeClass: 'bg-appearance/10 text-appearance', color: '#87CEEB' },
    supplier: { label: '供应商来料不良', shortLabel: '供应商不良', badgeClass: 'bg-supplier/10 text-supplier', color: '#32CD32' }
};

// 处理状态：文本、徽章样式与图表颜色集中定义
const COMPLAINT_STATUSES = {
    pending: { label: '未处理', badgeClass: 'bg-warning/10 text-warning', color: '#FAAD14' },
    processing: { label: '处理中', badgeClass: 'bg-primary/10 text-primary', color: '#165DFF' },
    resolved: { label: '已解决', badgeClass: 'bg-success/10 text-success', color: '#52C41A' }
};

// 楼层：文本与图表标签集中定义
const FLOORS = {
    '2': { label: '2楼' },
    '4': { label: '4楼' }
};

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const NAV_ACTIVE_CLASSES = ['text-primary', 'font-medium', 'border-b-2', 'border-primary'];
const NAV_INACTIVE_CLASSES = ['text-neutral-600', 'hover:text-primary'];

const EMPTY_META = { label: '', badgeClass: '', color: '#A3A3A3' };

// ===== 通用工具函数 =====
// 从配置字典中取出某个键的展示信息，缺失时返回安全默认值
const metaOf = (dict, key) => dict[key] || EMPTY_META;
const typeMeta = (type) => metaOf(COMPLAINT_TYPES, type);
const statusMeta = (status) => metaOf(COMPLAINT_STATUSES, status);

const labelsOf = (dict) => Object.values(dict).map(item => item.label);
const colorsOf = (dict) => Object.values(dict).map(item => item.color);

// 按配置字典的键顺序统计数量
function countByKey(items, field, dict) {
    return Object.keys(dict).map(key => items.filter(item => String(item[field]) === key).length);
}

// 生成徽章 HTML
const badge = (meta) => `<span class="type-badge ${meta.badgeClass}">${meta.label}</span>`;

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

function formatDateTime(dateString) {
    return new Date(dateString).toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// 显示/隐藏元素
const setHidden = (element, hidden) => element.classList.toggle('hidden', hidden);

// 打开模态框（同时锁定页面滚动）
function openModal(modal) {
    setHidden(modal, false);
    document.body.style.overflow = 'hidden';
}

// 关闭模态框（同时恢复页面滚动）
function closeModal(modal) {
    setHidden(modal, true);
    document.body.style.overflow = '';
}

// 读取表单元素的值并去除首尾空格
const trimmedValue = (element) => element.value.trim();

// 用配置字典填充下拉选项，避免在 HTML 中重复维护同一组文本
function populateSelect(select, dict, placeholder) {
    const options = placeholder ? [`<option value="">${placeholder}</option>`] : [];
    Object.entries(dict).forEach(([value, meta]) => {
        options.push(`<option value="${value}">${meta.label}</option>`);
    });
    select.innerHTML = options.join('');
}

// 根据 kebab-case 的 id 列表批量获取 DOM 元素，键名为 camelCase
function collectElements(ids, aliases = {}) {
    return ids.reduce((acc, id) => {
        const key = aliases[id] || id.replace(/-(\w)/g, (_, char) => char.toUpperCase());
        acc[key] = document.getElementById(id);
        return acc;
    }, {});
}

// ===== 全局状态 =====
const appState = {
    complaints: [],
    currentUser: null,
    users: [],
    currentPage: 1,
    itemsPerPage: 10,
    searchTerm: '',
    imageData: null,
    editingId: null,
    detailId: null
};

// ===== DOM 元素 =====
const elements = collectElements([
    // 页面容器
    'login-modal', 'register-modal', 'app-container', 'list-page', 'form-page',
    // 导航
    'nav-list', 'nav-add',
    // 详情和模态框
    'detail-modal', 'profile-modal', 'password-modal', 'toast', 'toast-message', 'toast-icon',
    // 登录相关
    'login-form', 'register-form', 'register-btn', 'back-to-login', 'toggle-password',
    'toggle-register-password', 'employee-id', 'password', 'register-id', 'register-name',
    'register-password', 'current-user',
    // 用户菜单
    'user-menu-button', 'user-dropdown', 'edit-profile', 'change-password', 'logout',
    // 客诉表单
    'complaint-form', 'complaint-id', 'customer-name', 'product-model', 'complaint-type', 'floor',
    'description', 'cause-analysis', 'improvement', 'status', 'image-upload', 'image-upload-area',
    'image-preview', 'preview-container', 'remove-image', 'form-page-title',
    // 按钮
    'add-complaint-btn', 'cancel-form', 'close-detail', 'close-detail-btn', 'edit-from-detail',
    'close-profile', 'cancel-profile', 'close-password', 'cancel-password', 'export-excel',
    'prev-page', 'next-page',
    // 列表和统计
    'complaint-list', 'total-complaints', 'resolved-complaints', 'pending-complaints',
    'showing-range', 'total-count', 'search-input', 'detail-content', 'type-chart-legend',
    // 个人资料表单
    'profile-form', 'profile-id', 'profile-name',
    // 密码修改表单
    'password-form', 'current-password', 'new-password', 'confirm-password'
], { 'current-user': 'currentUserEl' });

// ===== 初始化 =====
function initApp() {
    loadData();
    renderOptions();
    initCharts();
    bindEvents();

    if (appState.currentUser) {
        enterApp(appState.currentUser);
    }
}

// 用配置字典渲染下拉选项与图表图例
function renderOptions() {
    populateSelect(elements.complaintType, COMPLAINT_TYPES, '请选择客诉类型');
    populateSelect(elements.floor, FLOORS, '请选择楼层');
    populateSelect(elements.status, COMPLAINT_STATUSES);

    elements.typeChartLegend.innerHTML = Object.values(COMPLAINT_TYPES).map(meta => `
        <div class="flex items-center">
            <span class="w-3 h-3 rounded-full mr-2" style="background-color: ${meta.color}"></span>
            <span class="text-sm text-neutral-600">${meta.shortLabel || meta.label}</span>
        </div>
    `).join('');
}

// 进入主界面（登录成功或已有登录状态）
function enterApp(user) {
    setHidden(elements.loginModal, true);
    setHidden(elements.appContainer, false);
    elements.currentUserEl.textContent = user.name;
    renderComplaints();
}

// 从本地存储加载数据
function loadData() {
    const readJson = (key) => {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
    };

    appState.users = readJson(STORAGE_KEYS.users) || appState.users;
    appState.complaints = readJson(STORAGE_KEYS.complaints) || appState.complaints;
    appState.currentUser = readJson(STORAGE_KEYS.currentUser) || appState.currentUser;
}

// 保存数据到本地存储
function saveData() {
    localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(appState.users));
    localStorage.setItem(STORAGE_KEYS.complaints, JSON.stringify(appState.complaints));
    if (appState.currentUser) {
        localStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(appState.currentUser));
    }
}

// ===== 图表 =====
function initCharts() {
    const baseOptions = { responsive: true, maintainAspectRatio: false };

    appState.typeChart = new Chart(document.getElementById('complaint-type-chart').getContext('2d'), {
        type: 'pie',
        data: {
            labels: labelsOf(COMPLAINT_TYPES),
            datasets: [{
                data: labelsOf(COMPLAINT_TYPES).map(() => 0),
                backgroundColor: colorsOf(COMPLAINT_TYPES),
                borderWidth: 0
            }]
        },
        options: {
            ...baseOptions,
            plugins: { legend: { display: false } }
        }
    });

    appState.floorChart = new Chart(document.getElementById('floor-distribution-chart').getContext('2d'), {
        type: 'bar',
        data: {
            labels: labelsOf(FLOORS),
            datasets: [{
                label: '客诉数量',
                data: labelsOf(FLOORS).map(() => 0),
                backgroundColor: '#165DFF',
                borderRadius: 4
            }]
        },
        options: {
            ...baseOptions,
            scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
        }
    });

    appState.statusChart = new Chart(document.getElementById('status-chart').getContext('2d'), {
        type: 'doughnut',
        data: {
            labels: labelsOf(COMPLAINT_STATUSES),
            datasets: [{
                data: labelsOf(COMPLAINT_STATUSES).map(() => 0),
                backgroundColor: colorsOf(COMPLAINT_STATUSES),
                borderWidth: 0
            }]
        },
        options: {
            ...baseOptions,
            plugins: { legend: { position: 'bottom' } },
            cutout: '65%'
        }
    });
}

// 更新图表数据
function updateCharts() {
    const updateChart = (chart, data) => {
        chart.data.datasets[0].data = data;
        chart.update();
    };

    updateChart(appState.typeChart, countByKey(appState.complaints, 'type', COMPLAINT_TYPES));
    updateChart(appState.floorChart, countByKey(appState.complaints, 'floor', FLOORS));
    updateChart(appState.statusChart, countByKey(appState.complaints, 'status', COMPLAINT_STATUSES));
}

// 更新统计信息
function updateStatistics() {
    const countStatus = (status) => appState.complaints.filter(c => c.status === status).length;
    const total = appState.complaints.length;

    elements.totalComplaints.textContent = total;
    elements.resolvedComplaints.textContent = countStatus('resolved');
    elements.pendingComplaints.textContent = countStatus('pending');
    elements.totalCount.textContent = total;

    // 更新分页状态
    const totalPages = Math.ceil(total / appState.itemsPerPage);
    elements.prevPage.disabled = appState.currentPage <= 1;
    elements.nextPage.disabled = appState.currentPage >= totalPages;

    // 更新显示范围
    const start = total > 0 ? (appState.currentPage - 1) * appState.itemsPerPage + 1 : 0;
    const end = Math.min(appState.currentPage * appState.itemsPerPage, total);
    elements.showingRange.textContent = `${start}-${end}`;

    updateCharts();
}

// 获取创建人姓名
function getCreatorName(userId) {
    const creator = appState.users.find(u => u.id === userId);
    return creator ? creator.name : '未知';
}

// 列表空状态
function emptyListRow(message) {
    return `
        <tr class="border-t border-neutral-200">
            <td colspan="8" class="px-5 py-10 text-center text-neutral-500">
                <div class="flex flex-col items-center">
                    <i class="fa fa-file-text-o text-4xl mb-3 text-neutral-300"></i>
                    <p>${message}</p>
                </div>
            </td>
        </tr>
    `;
}

// 渲染客诉列表
function renderComplaints() {
    // 过滤搜索结果
    let filteredComplaints = appState.complaints;
    if (appState.searchTerm) {
        const term = appState.searchTerm.toLowerCase();
        filteredComplaints = appState.complaints.filter(complaint =>
            complaint.customerName.toLowerCase().includes(term) ||
            complaint.productModel.toLowerCase().includes(term)
        );
    }

    // 分页处理
    const startIndex = (appState.currentPage - 1) * appState.itemsPerPage;
    const paginatedComplaints = filteredComplaints.slice(startIndex, startIndex + appState.itemsPerPage);

    elements.complaintList.innerHTML = '';

    if (paginatedComplaints.length === 0) {
        elements.complaintList.innerHTML = emptyListRow('没有找到匹配的客诉数据');
        updateStatistics();
        return;
    }

    paginatedComplaints.forEach(complaint => {
        const tr = document.createElement('tr');
        tr.className = 'border-t border-neutral-200 hover:bg-neutral-50 transition-custom';

        const photoHtml = complaint.imageData ?
            `<div class="relative group">
                <img src="${complaint.imageData}" alt="不良照片缩略图" class="w-12 h-12 object-cover rounded border border-neutral-200">
                <div class="absolute inset-0 bg-black/70 rounded flex items-center justify-center opacity-0 group-hover:opacity-100 transition-custom">
                    <i class="fa fa-search-plus text-white"></i>
                </div>
            </div>` :
            `<span class="text-neutral-400 text-sm">无照片</span>`;

        tr.innerHTML = `
            <td class="px-5 py-4">${complaint.customerName}</td>
            <td class="px-5 py-4">${complaint.productModel}</td>
            <td class="px-5 py-4">${badge(typeMeta(complaint.type))}</td>
            <td class="px-5 py-4">${complaint.floor}楼</td>
            <td class="px-5 py-4">${photoHtml}</td>
            <td class="px-5 py-4">${getCreatorName(complaint.createdBy)}</td>
            <td class="px-5 py-4">${badge(statusMeta(complaint.status))}</td>
            <td class="px-5 py-4">
                <div class="flex space-x-2">
                    <button class="view-btn text-primary hover:text-primary/80 p-1" data-id="${complaint.id}" title="查看">
                        <i class="fa fa-eye"></i>
                    </button>
                    <button class="edit-btn text-warning hover:text-warning/80 p-1" data-id="${complaint.id}" title="编辑">
                        <i class="fa fa-edit"></i>
                    </button>
                    <button class="delete-btn text-danger hover:text-danger/80 p-1" data-id="${complaint.id}" title="删除">
                        <i class="fa fa-trash-o"></i>
                    </button>
                </div>
            </td>
        `;

        elements.complaintList.appendChild(tr);
    });

    // 绑定列表项按钮事件
    const bindRowActions = (selector, handler) => {
        document.querySelectorAll(selector).forEach(btn => {
            btn.addEventListener('click', () => handler(btn.dataset.id));
        });
    };

    bindRowActions('.view-btn', viewComplaint);
    bindRowActions('.edit-btn', editComplaint);
    bindRowActions('.delete-btn', deleteComplaint);

    updateStatistics();
}

// 显示通知提示
function showToast(message, isError = false) {
    elements.toastMessage.textContent = message;
    elements.toastIcon.className = isError ? 'fa fa-exclamation-circle mr-2 text-danger' : 'fa fa-check-circle mr-2 text-success';
    elements.toast.classList.remove('translate-x-full');

    setTimeout(() => {
        elements.toast.classList.add('translate-x-full');
    }, 3000);
}

// 设置导航选中态
function setNavActive(activeButton, inactiveButton) {
    activeButton.classList.add(...NAV_ACTIVE_CLASSES);
    activeButton.classList.remove(...NAV_INACTIVE_CLASSES);
    inactiveButton.classList.remove(...NAV_ACTIVE_CLASSES);
    inactiveButton.classList.add(...NAV_INACTIVE_CLASSES);
}

// 切换到列表页面
function showListPage() {
    setHidden(elements.listPage, false);
    setHidden(elements.formPage, true);
    setNavActive(elements.navList, elements.navAdd);
}

// 切换到表单页面
function showFormPage(isEditing = false, id = null) {
    // 重置表单
    elements.complaintForm.reset();
    elements.complaintId.value = '';
    removeImage();
    appState.editingId = id;

    if (isEditing && id) {
        elements.formPageTitle.textContent = '编辑客诉';
        loadComplaintData(id);
    } else {
        elements.formPageTitle.textContent = '新增客诉';
    }

    setHidden(elements.listPage, true);
    setHidden(elements.formPage, false);
    setNavActive(elements.navAdd, elements.navList);
}

// 加载客诉数据到表单（编辑模式）
function loadComplaintData(id) {
    const complaint = appState.complaints.find(c => c.id === id);
    if (!complaint) {
        showToast('客诉数据不存在', true);
        showListPage();
        return;
    }

    elements.complaintId.value = complaint.id;
    elements.customerName.value = complaint.customerName;
    elements.productModel.value = complaint.productModel;
    elements.complaintType.value = complaint.type;
    elements.floor.value = complaint.floor;
    elements.description.value = complaint.description;
    elements.causeAnalysis.value = complaint.causeAnalysis || '';
    elements.improvement.value = complaint.improvement || '';
    elements.status.value = complaint.status || 'pending';

    if (complaint.imageData) {
        setImageData(complaint.imageData, { silent: true });
    }
}

// 保存客诉
function saveComplaint(e) {
    e.preventDefault();

    const existingId = elements.complaintId.value;
    const id = existingId || generateId();
    const data = {
        customerName: trimmedValue(elements.customerName),
        productModel: trimmedValue(elements.productModel),
        type: elements.complaintType.value,
        floor: elements.floor.value,
        description: trimmedValue(elements.description),
        causeAnalysis: trimmedValue(elements.causeAnalysis),
        improvement: trimmedValue(elements.improvement),
        status: elements.status.value
    };

    // 验证必填字段，包括不良照片
    const requiredFilled = ['customerName', 'productModel', 'type', 'floor', 'description'].every(key => data[key]);
    if (!requiredFilled || !appState.imageData) {
        showToast('请填写所有必填字段并上传不良照片', true);
        return;
    }

    const complaint = {
        id,
        ...data,
        imageData: appState.imageData,
        createdBy: appState.currentUser.id, // 记录创建人ID
        createdAt: existingId ? appState.complaints.find(c => c.id === id).createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    if (existingId) {
        const index = appState.complaints.findIndex(c => c.id === id);
        appState.complaints[index] = complaint;
        showToast('客诉更新成功');
    } else {
        appState.complaints.unshift(complaint);
        showToast('客诉添加成功');
    }

    saveData();
    renderComplaints();
    showListPage();
}

// 详情字段块
const detailField = (label, valueHtml) => `
    <div>
        <h3 class="text-sm text-neutral-500 mb-1">${label}</h3>
        ${valueHtml}
    </div>
`;

const detailText = (label, value) => detailField(label, `<p class="font-medium">${value}</p>`);
const detailBlock = (label, value) =>
    detailField(label, `<p class="whitespace-pre-line p-3 bg-neutral-50 rounded-lg">${value}</p>`);

// 全屏查看图片
function openImageViewer(imageData) {
    const overlay = document.createElement('div');
    overlay.className = 'fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4';
    overlay.innerHTML = `
        <button class="absolute top-4 right-4 text-white text-2xl hover:text-neutral-300">
            <i class="fa fa-times"></i>
        </button>
        <img src="${imageData}" alt="不良照片大图" class="max-h-[90vh] max-w-[90vw] object-contain">
    `;
    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';

    const close = () => {
        document.body.removeChild(overlay);
        document.body.style.overflow = '';
    };

    overlay.querySelector('button').addEventListener('click', close);
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) close();
    });
}

// 查看客诉详情
function viewComplaint(id) {
    const complaint = appState.complaints.find(c => c.id === id);
    if (!complaint) return;

    appState.detailId = id;

    elements.detailContent.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            ${detailText('客户名称', complaint.customerName)}
            ${detailText('机种型号', complaint.productModel)}
            ${detailField('客诉类型', `<p>${badge(typeMeta(complaint.type))}</p>`)}
            ${detailText('所属楼层', `${complaint.floor}楼`)}
            ${detailText('创建人', getCreatorName(complaint.createdBy))}
            ${detailField('处理状态', `<p>${badge(statusMeta(complaint.status))}</p>`)}
            ${detailText('创建时间', formatDateTime(complaint.createdAt))}
            ${detailText('最后更新', formatDateTime(complaint.updatedAt))}
        </div>

        <!-- 不良照片展示 -->
        ${detailField('不良照片', `<img src="${complaint.imageData}" alt="不良照片" class="max-w-full rounded-lg border border-neutral-200 cursor-zoom-in" id="detail-image">`)}
        ${detailBlock('问题描述', complaint.description)}
        ${detailBlock('原因分析', complaint.causeAnalysis || '未填写')}
        ${detailBlock('改善对策', complaint.improvement || '未填写')}
    `;

    // 为详情页图片添加点击放大功能
    document.getElementById('detail-image').addEventListener('click', () => openImageViewer(complaint.imageData));

    openModal(elements.detailModal);
}

// 编辑客诉
function editComplaint(id) {
    showFormPage(true, id);
}

// 从详情页进入编辑
function editFromDetail() {
    closeModal(elements.detailModal);
    if (appState.detailId) {
        showFormPage(true, appState.detailId);
    }
}

// 删除客诉
function deleteComplaint(id) {
    if (confirm('确定要删除这条客诉记录吗？此操作不可撤销。')) {
        appState.complaints = appState.complaints.filter(c => c.id !== id);
        saveData();
        renderComplaints();
        showToast('客诉已删除');
    }
}

// 导出为Excel
function exportToExcel() {
    if (appState.complaints.length === 0) {
        showToast('没有数据可导出', true);
        return;
    }

    const exportData = appState.complaints.map(complaint => ({
        '客户名称': complaint.customerName,
        '机种型号': complaint.productModel,
        '客诉类型': typeMeta(complaint.type).label,
        '所属楼层': `${complaint.floor}楼`,
        '创建人': getCreatorName(complaint.createdBy),
        '问题描述': complaint.description,
        '原因分析': complaint.causeAnalysis || '',
        '改善对策': complaint.improvement || '',
        '处理状态': statusMeta(complaint.status).label,
        '创建时间': formatDateTime(complaint.createdAt)
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '客诉记录');

    const fileName = `客诉记录_${new Date().toLocaleDateString().replace(/\//g, '-')}.xlsx`;
    XLSX.writeFile(workbook, fileName);

    showToast('Excel导出成功');
}

// ===== 用户相关 =====
// 登录处理
function handleLogin(e) {
    e.preventDefault();

    const employeeId = trimmedValue(elements.employeeId);
    const password = trimmedValue(elements.password);

    if (!employeeId || !password) {
        showToast('请输入工号和密码', true);
        return;
    }

    const user = appState.users.find(u => u.id === employeeId && u.password === password);

    if (!user) {
        showToast('工号或密码错误', true);
        return;
    }

    appState.currentUser = user;
    saveData();
    enterApp(user);
    showToast('登录成功');
}

// 注册处理
function handleRegister(e) {
    e.preventDefault();

    const id = trimmedValue(elements.registerId);
    const name = trimmedValue(elements.registerName);
    const password = trimmedValue(elements.registerPassword);

    if (!id || !name || !password) {
        showToast('请填写所有字段', true);
        return;
    }

    if (appState.users.some(u => u.id === id)) {
        showToast('该工号已被注册', true);
        return;
    }

    appState.users.push({ id, name, password });
    saveData();

    showLoginModal();
    elements.employeeId.value = id;
    elements.password.value = '';
    showToast('注册成功，请登录');
}

// 显示登录框
function showLoginModal() {
    setHidden(elements.registerModal, true);
    setHidden(elements.loginModal, false);
}

// 显示注册框
function showRegisterModal() {
    setHidden(elements.loginModal, true);
    setHidden(elements.registerModal, false);
}

// 退出登录
function handleLogout() {
    if (confirm('确定要退出登录吗？')) {
        appState.currentUser = null;
        saveData();
        setHidden(elements.appContainer, true);
        setHidden(elements.loginModal, false);
        elements.loginForm.reset();
        showToast('已退出登录');
    }
}

// 打开个人资料编辑
function openProfileEdit() {
    if (appState.currentUser) {
        elements.profileId.value = appState.currentUser.id;
        elements.profileName.value = appState.currentUser.name;
        openModal(elements.profileModal);
    }
}

// 更新当前用户的字段并同步到用户列表
function updateCurrentUser(changes) {
    const userIndex = appState.users.findIndex(u => u.id === appState.currentUser.id);
    Object.assign(appState.users[userIndex], changes);
    Object.assign(appState.currentUser, changes);
    saveData();
}

// 保存个人资料
function saveProfile(e) {
    e.preventDefault();

    const name = trimmedValue(elements.profileName);

    if (!name) {
        showToast('请输入姓名', true);
        return;
    }

    updateCurrentUser({ name });
    elements.currentUserEl.textContent = name;
    closeModal(elements.profileModal);
    showToast('个人资料更新成功');
}

// 保存新密码
function saveNewPassword(e) {
    e.preventDefault();

    const currentPassword = trimmedValue(elements.currentPassword);
    const newPassword = trimmedValue(elements.newPassword);
    const confirmPassword = trimmedValue(elements.confirmPassword);

    if (!currentPassword || !newPassword || !confirmPassword) {
        showToast('请填写所有字段', true);
        return;
    }

    if (newPassword !== confirmPassword) {
        showToast('两次输入的新密码不一致', true);
        return;
    }

    if (currentPassword !== appState.currentUser.password) {
        showToast('当前密码不正确', true);
        return;
    }

    updateCurrentUser({ password: newPassword });
    elements.passwordForm.reset();
    closeModal(elements.passwordModal);
    showToast('密码修改成功，请重新登录');

    // 自动退出登录
    setTimeout(handleLogout, 1500);
}

// ===== 图片处理 =====
// 保存图片数据并显示预览
function setImageData(dataUrl, { silent = false } = {}) {
    appState.imageData = dataUrl;
    elements.imagePreview.src = dataUrl;
    setHidden(elements.previewContainer, false);
    if (!silent) showToast('图片上传成功');
}

// 校验并读取图片文件
function readImageFile(file, oversizeMessage) {
    if (!file || !file.type.startsWith('image/')) {
        showToast('请上传图片文件', true);
        return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
        showToast(oversizeMessage, true);
        return;
    }

    const reader = new FileReader();
    reader.onload = (event) => setImageData(event.target.result);
    reader.readAsDataURL(file);
}

// 处理图片上传
function handleImageUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    readImageFile(file, '图片大小不能超过5MB');
}

// 处理粘贴事件
function handlePaste(e) {
    // 只在图片上传区域处理粘贴事件
    if (!elements.imageUploadArea.contains(e.target)) return;

    const items = (e.clipboardData || e.originalEvent.clipboardData).items;
    if (!items) return;

    for (let item of items) {
        if (item.kind !== 'file') continue;

        const file = item.getAsFile();
        if (file.type.startsWith('image/')) {
            e.preventDefault(); // 阻止默认粘贴行为
            readImageFile(file, '粘贴的图片大小不能超过5MB');
            return;
        }
    }
}

// 移除图片
function removeImage() {
    appState.imageData = null;
    elements.imageUpload.value = '';
    elements.imagePreview.src = '';
    setHidden(elements.previewContainer, true);
}

// ===== 事件绑定 =====
// 密码显示/隐藏切换
function bindPasswordToggle(input, toggleButton) {
    toggleButton.addEventListener('click', () => {
        const type = input.getAttribute('type') === 'password' ? 'text' : 'password';
        input.setAttribute('type', type);
        toggleButton.innerHTML = type === 'password' ? '<i class="fa fa-eye-slash"></i>' : '<i class="fa fa-eye"></i>';
    });
}

// 用户下拉菜单项：点击后关闭菜单并执行动作
function bindDropdownAction(button, action) {
    button.addEventListener('click', () => {
        setHidden(elements.userDropdown, true);
        action();
    });
}

// 模态框的关闭按钮（可多个）
function bindModalClose(modal, ...buttons) {
    buttons.forEach(button => button.addEventListener('click', () => closeModal(modal)));
}

// 翻页
function changePage(offset) {
    const totalPages = Math.ceil(appState.complaints.length / appState.itemsPerPage);
    const nextPage = appState.currentPage + offset;
    if (nextPage >= 1 && nextPage <= totalPages) {
        appState.currentPage = nextPage;
        renderComplaints();
    }
}

// 绑定所有事件监听器
function bindEvents() {
    // 页面导航
    elements.navList.addEventListener('click', showListPage);
    [elements.navAdd, elements.addComplaintBtn].forEach(btn =>
        btn.addEventListener('click', () => showFormPage()));
    elements.cancelForm.addEventListener('click', showListPage);

    // 登录和注册
    elements.loginForm.addEventListener('submit', handleLogin);
    elements.registerForm.addEventListener('submit', handleRegister);
    elements.registerBtn.addEventListener('click', showRegisterModal);
    elements.backToLogin.addEventListener('click', showLoginModal);

    // 密码显示切换
    bindPasswordToggle(elements.password, elements.togglePassword);
    bindPasswordToggle(elements.registerPassword, elements.toggleRegisterPassword);

    // 用户菜单
    elements.userMenuButton.addEventListener('click', () => {
        elements.userDropdown.classList.toggle('hidden');
    });

    // 点击其他区域关闭下拉菜单
    document.addEventListener('click', (e) => {
        if (!elements.userMenuButton.contains(e.target) && !elements.userDropdown.contains(e.target)) {
            setHidden(elements.userDropdown, true);
        }
    });

    bindDropdownAction(elements.editProfile, openProfileEdit);
    bindDropdownAction(elements.changePassword, () => openModal(elements.passwordModal));
    bindDropdownAction(elements.logout, handleLogout);

    // 客诉表单
    elements.complaintForm.addEventListener('submit', saveComplaint);

    // 模态框
    bindModalClose(elements.detailModal, elements.closeDetail, elements.closeDetailBtn);
    bindModalClose(elements.profileModal, elements.closeProfile, elements.cancelProfile);
    bindModalClose(elements.passwordModal, elements.closePassword, elements.cancelPassword);
    elements.editFromDetail.addEventListener('click', editFromDetail);
    elements.profileForm.addEventListener('submit', saveProfile);
    elements.passwordForm.addEventListener('submit', saveNewPassword);

    // 图片上传
    elements.imageUpload.addEventListener('change', handleImageUpload);
    elements.removeImage.addEventListener('click', removeImage);

    // 拖放上传
    elements.imageUploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        elements.imageUploadArea.classList.add('image-drop-highlight');
    });

    elements.imageUploadArea.addEventListener('dragleave', () => {
        elements.imageUploadArea.classList.remove('image-drop-highlight');
    });

    elements.imageUploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        elements.imageUploadArea.classList.remove('image-drop-highlight');

        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            elements.imageUpload.files = e.dataTransfer.files;
            handleImageUpload({ target: elements.imageUpload });
        }
    });

    // 粘贴图片功能
    document.addEventListener('paste', handlePaste);

    // 导出Excel
    elements.exportExcel.addEventListener('click', exportToExcel);

    // 搜索
    elements.searchInput.addEventListener('input', (e) => {
        appState.searchTerm = e.target.value.trim();
        appState.currentPage = 1; // 重置到第一页
        renderComplaints();
    });

    // 分页
    elements.prevPage.addEventListener('click', () => changePage(-1));
    elements.nextPage.addEventListener('click', () => changePage(1));
}

// 初始化应用
document.addEventListener('DOMContentLoaded', initApp);
