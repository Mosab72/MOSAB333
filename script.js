// ========== إدارة التطبيق الرئيسية ==========

// المتغيرات العامة
let allContracts = [];
let filteredContracts = [];
let currentView = 'overview';

// الحصول على التاريخ الحالي
const today = new Date('2025-11-30');

// ========== وظائف التهيئة ==========

document.addEventListener('DOMContentLoaded', function() {
    console.log('تحميل التطبيق...');
    
    // تحميل البيانات
    if (typeof contractsData !== 'undefined' && contractsData.length > 0) {
        allContracts = contractsData;
        filteredContracts = [...allContracts];
        console.log(`تم تحميل ${allContracts.length} عقد`);
        
        // تهيئة الصفحة
        initializeApp();
    } else {
        console.error('لم يتم تحميل البيانات');
        showError('خطأ في تحميل البيانات');
    }
});

function initializeApp() {
    // إعداد التنقل
    setupNavigation();
    
    // إعداد المرشحات
    setupFilters();
    
    // عرض الصفحة الافتراضية
    renderOverview();
    
    // إعداد البحث
    setupSearch();
    
    // إعداد النوافذ المنبثقة
    setupModals();
}

// ========== التنقل ==========

function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    
    navItems.forEach(item => {
        item.addEventListener('click', function() {
            // إزالة الفئة النشطة من جميع العناصر
            navItems.forEach(nav => nav.classList.remove('active'));
            
            // إضافة الفئة النشطة للعنصر المحدد
            this.classList.add('active');
            
            // الحصول على العرض المطلوب
            const view = this.getAttribute('data-view');
            currentView = view;
            
            // إخفاء جميع الأقسام
            document.querySelectorAll('.content-section').forEach(section => {
                section.classList.remove('active');
            });
            
            // عرض القسم المطلوب
            const targetSection = document.getElementById(`${view}-section`);
            if (targetSection) {
                targetSection.classList.add('active');
            }
            
            // تحديث المحتوى بناءً على العرض
            updateView(view);
        });
    });
}

function updateView(view) {
    switch(view) {
        case 'overview':
            renderOverview();
            break;
        case 'timeline':
            renderTimeline();
            break;
        case 'universities':
            renderUniversities();
            break;
        case 'departments':
            renderDepartments();
            break;
        case 'specializations':
            renderSpecializations();
            break;
        case 'search':
            renderSearchPage();
            break;
    }
}

// ========== دوال التحليل ==========

function categorizeByEndDate(contracts) {
    const categories = {
        expired: [],
        h1_2025: [],
        h2_2025: [],
        year2026: []
    };
    
    contracts.forEach(contract => {
        if (!contract.endDate) {
            categories.year2026.push(contract);
            return;
        }
        
        const endDate = new Date(contract.endDate);
        const end2024 = new Date('2024-12-31');
        const end_h1_2025 = new Date('2025-06-30');
        const end_2025 = new Date('2025-12-31');
        
        if (endDate <= end2024) {
            categories.expired.push(contract);
        } else if (endDate <= end_h1_2025) {
            categories.h1_2025.push(contract);
        } else if (endDate <= end_2025) {
            categories.h2_2025.push(contract);
        } else {
            categories.year2026.push(contract);
        }
    });
    
    return categories;
}

function groupByUniversity(contracts) {
    const grouped = {};
    
    contracts.forEach(contract => {
        const uni = contract.university || 'غير محدد';
        if (!grouped[uni]) {
            grouped[uni] = [];
        }
        grouped[uni].push(contract);
    });
    
    return grouped;
}

function groupByDepartment(contracts) {
    const grouped = {};
    
    contracts.forEach(contract => {
        const dept = contract.department || 'غير محدد';
        if (!grouped[dept]) {
            grouped[dept] = {
                name: dept,
                contracts: [],
                byDegree: {}
            };
        }
        grouped[dept].contracts.push(contract);
        
        const degree = contract.degree || 'غير محدد';
        if (!grouped[dept].byDegree[degree]) {
            grouped[dept].byDegree[degree] = 0;
        }
        grouped[dept].byDegree[degree]++;
    });
    
    return grouped;
}

function groupBySpecialization(contracts) {
    const grouped = {};
    
    contracts.forEach(contract => {
        const spec = contract.program || 'غير محدد';
        if (!grouped[spec]) {
            grouped[spec] = {
                name: spec,
                contracts: [],
                category: categorizeSpecialization(contract.department)
            };
        }
        grouped[spec].contracts.push(contract);
    });
    
    return grouped;
}

function categorizeSpecialization(department) {
    if (!department) return 'other';
    
    if (department.includes('الهندسية') || department.includes('الحاسب')) {
        return 'engineering';
    } else if (department.includes('الصحية')) {
        return 'health';
    } else if (department.includes('الإنسانية') || department.includes('التربوية')) {
        return 'humanities';
    } else if (department.includes('الإسلامية') || department.includes('العربية')) {
        return 'islamic';
    } else if (department.includes('العلمية') || department.includes('التخصصات')) {
        return 'scientific';
    }
    
    return 'other';
}

// ========== عرض الصفحة الرئيسية ==========

function renderOverview() {
    const categories = categorizeByEndDate(allContracts);
    
    // تحديث بطاقات الملخص
    document.getElementById('expiredCount').textContent = categories.expired.length;
    document.getElementById('h1_2025Count').textContent = categories.h1_2025.length;
    document.getElementById('h2_2025Count').textContent = categories.h2_2025.length;
    document.getElementById('year2026Count').textContent = categories.year2026.length;
    
    // رسم المخططات
    renderDepartmentChart();
    renderDegreeChart();
    
    // عرض أفضل الجامعات
    renderTopUniversities();
}

function renderDepartmentChart() {
    const grouped = groupByDepartment(allContracts);
    const chartDiv = document.getElementById('departmentsChart');
    
    let html = '<div class="bar-chart">';
    
    const deptArray = Object.values(grouped).sort((a, b) => b.contracts.length - a.contracts.length);
    const maxCount = deptArray[0]?.contracts.length || 1;
    
    deptArray.forEach(dept => {
        const percentage = (dept.contracts.length / maxCount) * 100;
        const shortName = dept.name.replace('إدارة برامج ', '');
        
        html += `
            <div class="chart-bar-item">
                <div class="chart-bar-label">${shortName}</div>
                <div class="chart-bar-container">
                    <div class="chart-bar-fill" style="width: ${percentage}%"></div>
                    <span class="chart-bar-value">${dept.contracts.length}</span>
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    
    chartDiv.innerHTML = html;
}

function renderDegreeChart() {
    const degrees = {};
    
    allContracts.forEach(contract => {
        const degree = contract.degree || 'غير محدد';
        degrees[degree] = (degrees[degree] || 0) + 1;
    });
    
    const chartDiv = document.getElementById('degreeChart');
    
    let html = '<div class="pie-chart-legend">';
    
    const colors = ['#1a5f3f', '#2c7a53', '#4682b4', '#d4af37', '#c41e3a'];
    let colorIndex = 0;
    
    for (const [degree, count] of Object.entries(degrees).sort((a, b) => b[1] - a[1])) {
        const percentage = ((count / allContracts.length) * 100).toFixed(1);
        const color = colors[colorIndex % colors.length];
        
        html += `
            <div class="legend-item">
                <div class="legend-color" style="background: ${color}"></div>
                <div class="legend-text">
                    <span class="legend-label">${degree}</span>
                    <span class="legend-value">${count} (${percentage}%)</span>
                </div>
            </div>
        `;
        
        colorIndex++;
    }
    
    html += '</div>';
    
    chartDiv.innerHTML = html;
}

function renderTopUniversities() {
    const grouped = groupByUniversity(allContracts);
    const topDiv = document.getElementById('topUniversities');
    
    const uniArray = Object.entries(grouped)
        .map(([name, contracts]) => ({name, count: contracts.length}))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);
    
    let html = '';
    
    uniArray.forEach((uni, index) => {
        html += `
            <div class="top-item" onclick="showUniversityDetails('${uni.name}')">
                <span class="top-item-rank">${index + 1}</span>
                <span class="top-item-name">${uni.name}</span>
                <span class="top-item-count">${uni.count}</span>
            </div>
        `;
    });
    
    topDiv.innerHTML = html;
}

// ========== عرض الجدول الزمني ==========

function renderTimeline(filterPeriod = 'all') {
    const categories = categorizeByEndDate(allContracts);
    const timelineDiv = document.getElementById('timelineContent');
    
    let contractsToShow = [];
    
    switch(filterPeriod) {
        case 'expired':
            contractsToShow = categories.expired;
            break;
        case 'h1-2025':
            contractsToShow = categories.h1_2025;
            break;
        case 'h2-2025':
            contractsToShow = categories.h2_2025;
            break;
        case '2026':
            contractsToShow = categories.year2026;
            break;
        default:
            contractsToShow = allContracts;
    }
    
    // تجميع حسب فترة الانتهاء
    const grouped = {};
    
    contractsToShow.forEach(contract => {
        let period = 'غير محدد';
        
        if (contract.endDate) {
            const endDate = new Date(contract.endDate);
            const end2024 = new Date('2024-12-31');
            const end_h1_2025 = new Date('2025-06-30');
            const end_2025 = new Date('2025-12-31');
            
            if (endDate <= end2024) {
                period = 'منتهية أو قريبة من الانتهاء (قبل نهاية 2024)';
            } else if (endDate <= end_h1_2025) {
                period = 'تنتهي في النصف الأول 2025 (يناير - يونيو)';
            } else if (endDate <= end_2025) {
                period = 'تنتهي في النصف الثاني 2025 (يوليو - ديسمبر)';
            } else {
                period = 'تنتهي في 2026 وما بعد';
            }
        }
        
        if (!grouped[period]) {
            grouped[period] = [];
        }
        grouped[period].push(contract);
    });
    
    let html = '';
    
    for (const [period, contracts] of Object.entries(grouped)) {
        html += `
            <div class="timeline-group">
                <h3 class="timeline-group-title">${period} (${contracts.length} عقد)</h3>
                <div class="timeline-items">
        `;
        
        contracts.forEach(contract => {
            html += `
                <div class="timeline-item" onclick='showContractDetails(${JSON.stringify(contract).replace(/'/g, "\\'")})'>
                    <div class="timeline-item-header">
                        <span class="timeline-item-program">${contract.program}</span>
                        <span class="timeline-item-date">${contract.endDate || 'غير محدد'}</span>
                    </div>
                    <div class="timeline-item-university">${contract.university} - ${contract.degree}</div>
                </div>
            `;
        });
        
        html += `
                </div>
            </div>
        `;
    }
    
    if (html === '') {
        html = '<div class="empty-state"><div class="empty-state-icon">📭</div><p class="empty-state-text">لا توجد عقود في هذه الفترة</p></div>';
    }
    
    timelineDiv.innerHTML = html;
}

// إعداد مرشحات الجدول الزمني
function setupFilters() {
    const filterBtns = document.querySelectorAll('.filter-btn');
    
    filterBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            filterBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            const period = this.getAttribute('data-period');
            renderTimeline(period);
        });
    });
    
    // مرشحات التخصصات
    const specCatBtns = document.querySelectorAll('.spec-cat-btn');
    
    specCatBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            specCatBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            const category = this.getAttribute('data-category');
            renderSpecializations(category);
        });
    });
}

// ========== عرض الجامعات ==========

function renderUniversities(searchTerm = '') {
    const grouped = groupByUniversity(allContracts);
    const uniDiv = document.getElementById('universitiesList');
    
    let html = '';
    
    const uniArray = Object.entries(grouped)
        .map(([name, contracts]) => ({name, contracts}))
        .sort((a, b) => b.contracts.length - a.contracts.length);
    
    uniArray.forEach(uni => {
        if (searchTerm && !uni.name.includes(searchTerm)) {
            return;
        }
        
        const categories = categorizeByEndDate(uni.contracts);
        
        html += `
            <div class="university-card" onclick="showUniversityDetails('${uni.name}')">
                <div class="university-card-header">
                    <h3 class="university-card-name">${uni.name}</h3>
                    <p class="university-card-count">إجمالي العقود: <strong>${uni.contracts.length}</strong></p>
                </div>
                <div class="university-card-stats">
                    <div class="uni-stat">
                        <span class="uni-stat-value">${categories.expired.length}</span>
                        <span class="uni-stat-label">منتهية</span>
                    </div>
                    <div class="uni-stat">
                        <span class="uni-stat-value">${categories.h1_2025.length}</span>
                        <span class="uni-stat-label">H1 2025</span>
                    </div>
                    <div class="uni-stat">
                        <span class="uni-stat-value">${categories.h2_2025.length}</span>
                        <span class="uni-stat-label">H2 2025</span>
                    </div>
                    <div class="uni-stat">
                        <span class="uni-stat-value">${categories.year2026.length}</span>
                        <span class="uni-stat-label">2026+</span>
                    </div>
                </div>
                <div class="university-card-action">اضغط لعرض التفاصيل ←</div>
            </div>
        `;
    });
    
    if (html === '') {
        html = '<div class="empty-state"><div class="empty-state-icon">🔍</div><p class="empty-state-text">لم يتم العثور على نتائج</p></div>';
    }
    
    uniDiv.innerHTML = html;
}

// البحث في الجامعات
document.addEventListener('DOMContentLoaded', function() {
    const uniSearch = document.getElementById('universitySearch');
    if (uniSearch) {
        uniSearch.addEventListener('input', function() {
            renderUniversities(this.value);
        });
    }
});

// ========== عرض الإدارات ==========

function renderDepartments() {
    const grouped = groupByDepartment(allContracts);
    const deptDiv = document.getElementById('departmentsList');
    
    let html = '';
    
    const deptArray = Object.values(grouped).sort((a, b) => b.contracts.length - a.contracts.length);
    
    const icons = {
        'إدارة برامج العلوم الهندسية وعلوم الحاسب': '⚙️',
        'إدارة برامج العلوم الصحية': '🏥',
        'إدارة برامج العلوم الإنسانية والتربوية': '📖',
        'إدارة برامج العلوم الإسلامية والعربية': '🕌',
        'إدارة برامج التخصصات العلمية': '🔬'
    };
    
    deptArray.forEach(dept => {
        const icon = icons[dept.name] || '📁';
        
        html += `
            <div class="department-card" onclick="showDepartmentDetails('${dept.name}')">
                <div class="department-card-header">
                    <div class="department-card-icon">${icon}</div>
                    <h3 class="department-card-name">${dept.name.replace('إدارة برامج ', '')}</h3>
                </div>
                <div class="department-card-count">${dept.contracts.length}</div>
                <div class="department-card-label">عقد</div>
                <div class="department-card-breakdown">
        `;
        
        for (const [degree, count] of Object.entries(dept.byDegree).sort((a, b) => b[1] - a[1])) {
            html += `
                <div class="dept-breakdown-item">
                    <span class="dept-breakdown-label">${degree}</span>
                    <span class="dept-breakdown-value">${count}</span>
                </div>
            `;
        }
        
        html += `
                </div>
            </div>
        `;
    });
    
    deptDiv.innerHTML = html;
}

// ========== عرض التخصصات ==========

function renderSpecializations(category = 'all') {
    const grouped = groupBySpecialization(allContracts);
    const specDiv = document.getElementById('specializationsList');
    
    let html = '';
    
    const specArray = Object.values(grouped)
        .filter(spec => category === 'all' || spec.category === category)
        .sort((a, b) => b.contracts.length - a.contracts.length);
    
    specArray.forEach(spec => {
        html += `
            <div class="specialization-card" onclick="showSpecializationDetails('${spec.name}')">
                <h4 class="spec-card-name">${spec.name}</h4>
                <div class="spec-card-stats">
                    <div class="spec-card-count">${spec.contracts.length}</div>
                    <div class="spec-card-label">عقد</div>
                </div>
            </div>
        `;
    });
    
    if (html === '') {
        html = '<div class="empty-state"><div class="empty-state-icon">📚</div><p class="empty-state-text">لا توجد تخصصات في هذه الفئة</p></div>';
    }
    
    specDiv.innerHTML = html;
}

// ========== البحث المتقدم ==========

function renderSearchPage() {
    // ملء القوائم المنسدلة
    populateSearchFilters();
}

function populateSearchFilters() {
    // الجامعات
    const universities = [...new Set(allContracts.map(c => c.university))].sort();
    const uniSelect = document.getElementById('searchUniversity');
    if (uniSelect) {
        universities.forEach(uni => {
            const option = document.createElement('option');
            option.value = uni;
            option.textContent = uni;
            uniSelect.appendChild(option);
        });
    }
    
    // الإدارات
    const departments = [...new Set(allContracts.map(c => c.department))].sort();
    const deptSelect = document.getElementById('searchDepartment');
    if (deptSelect) {
        departments.forEach(dept => {
            const option = document.createElement('option');
            option.value = dept;
            option.textContent = dept.replace('إدارة برامج ', '');
            deptSelect.appendChild(option);
        });
    }
    
    // الدرجات العلمية
    const degrees = [...new Set(allContracts.map(c => c.degree))].sort();
    const degreeSelect = document.getElementById('searchDegree');
    if (degreeSelect) {
        degrees.forEach(degree => {
            const option = document.createElement('option');
            option.value = degree;
            option.textContent = degree;
            degreeSelect.appendChild(option);
        });
    }
}

function setupSearch() {
    const searchBtn = document.getElementById('searchBtn');
    const resetBtn = document.getElementById('resetBtn');
    const exportBtn = document.getElementById('exportBtn');
    
    if (searchBtn) {
        searchBtn.addEventListener('click', performSearch);
    }
    
    if (resetBtn) {
        resetBtn.addEventListener('click', resetSearch);
    }
    
    if (exportBtn) {
        exportBtn.addEventListener('click', exportResults);
    }
}

function performSearch() {
    const program = document.getElementById('searchProgram')?.value.toLowerCase() || '';
    const university = document.getElementById('searchUniversity')?.value || '';
    const department = document.getElementById('searchDepartment')?.value || '';
    const degree = document.getElementById('searchDegree')?.value || '';
    const period = document.getElementById('searchPeriod')?.value || '';
    const progress = document.getElementById('searchProgress')?.value || '';
    
    filteredContracts = allContracts.filter(contract => {
        if (program && !contract.program.toLowerCase().includes(program)) return false;
        if (university && contract.university !== university) return false;
        if (department && contract.department !== department) return false;
        if (degree && contract.degree !== degree) return false;
        if (progress && !contract.progress.includes(progress)) return false;
        
        if (period) {
            const endDate = new Date(contract.endDate);
            const end2024 = new Date('2024-12-31');
            const end_h1_2025 = new Date('2025-06-30');
            const end_2025 = new Date('2025-12-31');
            
            switch(period) {
                case 'expired':
                    if (endDate > end2024) return false;
                    break;
                case 'h1-2025':
                    if (endDate <= end2024 || endDate > end_h1_2025) return false;
                    break;
                case 'h2-2025':
                    if (endDate <= end_h1_2025 || endDate > end_2025) return false;
                    break;
                case '2026':
                    if (endDate <= end_2025) return false;
                    break;
            }
        }
        
        return true;
    });
    
    displaySearchResults(filteredContracts);
}

function displaySearchResults(results) {
    const resultsDiv = document.getElementById('searchResults');
    
    if (results.length === 0) {
        resultsDiv.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🔍</div><p class="empty-state-text">لم يتم العثور على نتائج</p><p class="empty-state-subtext">جرب تعديل معايير البحث</p></div>';
        return;
    }
    
    let html = `<h3 style="margin-bottom: 20px; color: var(--primary-color);">النتائج: ${results.length} عقد</h3>`;
    
    results.forEach(contract => {
        html += `
            <div class="result-card" onclick='showContractDetails(${JSON.stringify(contract).replace(/'/g, "\\'")})'>
                <div class="result-card-header">
                    <h4 class="result-card-program">${contract.program}</h4>
                    <span class="result-card-progress">${contract.progress || 'غير محدد'}</span>
                </div>
                <div class="result-card-info">
                    <div class="result-info-item"><strong>الجامعة:</strong> ${contract.university}</div>
                    <div class="result-info-item"><strong>الدرجة:</strong> ${contract.degree}</div>
                    <div class="result-info-item"><strong>الإدارة:</strong> ${contract.department.replace('إدارة برامج ', '')}</div>
                </div>
                <div class="result-card-dates">
                    <div class="result-date-item">
                        <strong>بداية العقد:</strong> ${contract.startDate || 'غير محدد'}
                    </div>
                    <div class="result-date-item">
                        <strong>نهاية العقد:</strong> ${contract.endDate || 'غير محدد'}
                    </div>
                </div>
            </div>
        `;
    });
    
    resultsDiv.innerHTML = html;
}

function resetSearch() {
    document.getElementById('searchProgram').value = '';
    document.getElementById('searchUniversity').value = '';
    document.getElementById('searchDepartment').value = '';
    document.getElementById('searchDegree').value = '';
    document.getElementById('searchPeriod').value = '';
    document.getElementById('searchProgress').value = '';
    
    filteredContracts = [...allContracts];
    document.getElementById('searchResults').innerHTML = '';
}

function exportResults() {
    const dataToExport = filteredContracts.length > 0 ? filteredContracts : allContracts;
    
    let csv = 'الجامعة,البرنامج,الدرجة,الإدارة,بداية العقد,نهاية العقد,نسبة الإنجاز,تاريخ استلام الوثائق,حالة التسليم,تاريخ الوثائق المحدثة,حالة التحديث,التاريخ المجدول للزيارة,حالة الزيارة\n';
    
    dataToExport.forEach(contract => {
        csv += `"${contract.university}","${contract.program}","${contract.degree}","${contract.department}","${contract.startDate}","${contract.endDate}","${contract.progress}","${contract.docReceiveDate}","${contract.docReceiveStatus}","${contract.updatedDocDate}","${contract.updatedDocStatus}","${contract.visitDate}","${contract.visitStatus}"\n`;
    });
    
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `تقرير_العقود_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
}

// ========== النوافذ المنبثقة ==========

function setupModals() {
    const modal = document.getElementById('contractModal');
    const closeBtn = document.querySelector('.close-modal');
    
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            modal.classList.remove('show');
        });
    }
    
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('show');
        }
    });
}

function showContractDetails(contract) {
    const modal = document.getElementById('contractModal');
    const modalBody = document.getElementById('modalBody');
    
    const progressNum = parseInt(contract.progress) || 0;
    
    modalBody.innerHTML = `
        <div class="modal-header">
            <h2 class="modal-title">${contract.program}</h2>
            <p class="modal-subtitle">${contract.university} - ${contract.degree}</p>
        </div>
        
        <div class="modal-body-section">
            <h3 class="modal-section-title">
                <span class="modal-section-icon">📊</span>
                نسبة الإنجاز
            </h3>
            <div class="modal-progress-bar">
                <div class="modal-progress-fill" style="width: ${progressNum}%">
                    ${contract.progress}
                </div>
            </div>
        </div>
        
        <div class="modal-body-section">
            <h3 class="modal-section-title">
                <span class="modal-section-icon">ℹ️</span>
                المعلومات الأساسية
            </h3>
            <div class="modal-info-grid">
                <div class="modal-info-item">
                    <span class="modal-info-label">الإدارة المختصة</span>
                    <span class="modal-info-value">${contract.department}</span>
                </div>
                <div class="modal-info-item">
                    <span class="modal-info-label">حالة العقد</span>
                    <span class="modal-info-value">${contract.contractStatus || 'تحت الإجراء'}</span>
                </div>
                <div class="modal-info-item">
                    <span class="modal-info-label">بداية سريان العقد</span>
                    <span class="modal-info-value">${contract.startDate || 'غير محدد'}</span>
                </div>
                <div class="modal-info-item">
                    <span class="modal-info-label">انتهاء سريان العقد</span>
                    <span class="modal-info-value">${contract.endDate || 'غير محدد'}</span>
                </div>
            </div>
        </div>
        
        <div class="modal-body-section">
            <h3 class="modal-section-title">
                <span class="modal-section-icon">📄</span>
                حالة الوثائق
            </h3>
            <div class="modal-info-grid">
                <div class="modal-info-item">
                    <span class="modal-info-label">تاريخ استلام الوثائق</span>
                    <span class="modal-info-value">${contract.docReceiveDate || 'لم يتم التسليم'}</span>
                </div>
                <div class="modal-info-item">
                    <span class="modal-info-label">حالة التسليم</span>
                    <span class="modal-info-value">${contract.docReceiveStatus || 'لم يتم التسليم'}</span>
                </div>
                <div class="modal-info-item">
                    <span class="modal-info-label">تاريخ الوثائق المحدثة</span>
                    <span class="modal-info-value">${contract.updatedDocDate || 'لم يتم التسليم'}</span>
                </div>
                <div class="modal-info-item">
                    <span class="modal-info-label">حالة التحديث</span>
                    <span class="modal-info-value">${contract.updatedDocStatus || 'لم يتم التسليم'}</span>
                </div>
            </div>
        </div>
        
        <div class="modal-body-section">
            <h3 class="modal-section-title">
                <span class="modal-section-icon">📅</span>
                الزيارات
            </h3>
            <div class="modal-info-grid">
                <div class="modal-info-item">
                    <span class="modal-info-label">التاريخ المجدول للزيارة</span>
                    <span class="modal-info-value">${contract.visitDate || 'لم تتم جدولة الزيارة'}</span>
                </div>
                <div class="modal-info-item">
                    <span class="modal-info-label">حالة الزيارة</span>
                    <span class="modal-info-value">${contract.visitStatus || 'لم تتم جدولة الزيارة'}</span>
                </div>
            </div>
        </div>
    `;
    
    modal.classList.add('show');
}

function showUniversityDetails(universityName) {
    const contracts = allContracts.filter(c => c.university === universityName);
    const modal = document.getElementById('contractModal');
    const modalBody = document.getElementById('modalBody');
    
    const categories = categorizeByEndDate(contracts);
    const byDegree = {};
    const byDepartment = {};
    
    contracts.forEach(c => {
        byDegree[c.degree] = (byDegree[c.degree] || 0) + 1;
        const dept = c.department.replace('إدارة برامج ', '');
        byDepartment[dept] = (byDepartment[dept] || 0) + 1;
    });
    
    let html = `
        <div class="modal-header">
            <h2 class="modal-title">${universityName}</h2>
            <p class="modal-subtitle">إجمالي العقود: ${contracts.length}</p>
        </div>
        
        <div class="modal-body-section">
            <h3 class="modal-section-title">
                <span class="modal-section-icon">📊</span>
                توزيع العقود حسب فترة الانتهاء
            </h3>
            <div class="modal-info-grid">
                <div class="modal-info-item">
                    <span class="modal-info-label">منتهية قبل 2025</span>
                    <span class="modal-info-value">${categories.expired.length}</span>
                </div>
                <div class="modal-info-item">
                    <span class="modal-info-label">النصف الأول 2025</span>
                    <span class="modal-info-value">${categories.h1_2025.length}</span>
                </div>
                <div class="modal-info-item">
                    <span class="modal-info-label">النصف الثاني 2025</span>
                    <span class="modal-info-value">${categories.h2_2025.length}</span>
                </div>
                <div class="modal-info-item">
                    <span class="modal-info-label">2026 وما بعد</span>
                    <span class="modal-info-value">${categories.year2026.length}</span>
                </div>
            </div>
        </div>
        
        <div class="modal-body-section">
            <h3 class="modal-section-title">
                <span class="modal-section-icon">🎓</span>
                توزيع حسب الدرجة العلمية
            </h3>
            <div class="modal-info-grid">
    `;
    
    for (const [degree, count] of Object.entries(byDegree).sort((a, b) => b[1] - a[1])) {
        html += `
            <div class="modal-info-item">
                <span class="modal-info-label">${degree}</span>
                <span class="modal-info-value">${count}</span>
            </div>
        `;
    }
    
    html += `
            </div>
        </div>
        
        <div class="modal-body-section">
            <h3 class="modal-section-title">
                <span class="modal-section-icon">🏢</span>
                توزيع حسب الإدارة
            </h3>
            <div class="modal-info-grid">
    `;
    
    for (const [dept, count] of Object.entries(byDepartment).sort((a, b) => b[1] - a[1])) {
        html += `
            <div class="modal-info-item">
                <span class="modal-info-label">${dept}</span>
                <span class="modal-info-value">${count}</span>
            </div>
        `;
    }
    
    html += `
            </div>
        </div>
        
        <div class="modal-body-section">
            <h3 class="modal-section-title">
                <span class="modal-section-icon">📋</span>
                قائمة العقود (${contracts.length})
            </h3>
            <div class="modal-contracts-list">
    `;
    
    contracts.forEach(contract => {
        html += `
            <div class="modal-contract-item">
                <div class="modal-contract-name">${contract.program}</div>
                <div class="modal-contract-details">
                    <span class="modal-contract-detail">📚 ${contract.degree}</span>
                    <span class="modal-contract-detail">📊 ${contract.progress}</span>
                    <span class="modal-contract-detail">📅 ${contract.endDate || 'غير محدد'}</span>
                </div>
            </div>
        `;
    });
    
    html += `
            </div>
        </div>
    `;
    
    modalBody.innerHTML = html;
    modal.classList.add('show');
}

function showDepartmentDetails(deptName) {
    const contracts = allContracts.filter(c => c.department === deptName);
    showUniversityDetails(deptName); // استخدام نفس التنسيق
}

function showSpecializationDetails(specName) {
    const contracts = allContracts.filter(c => c.program === specName);
    showUniversityDetails(specName); // استخدام نفس التنسيق
}

// ========== دوال المساعدة ==========

function showError(message) {
    const main = document.querySelector('.main-content .container');
    if (main) {
        main.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">⚠️</div>
                <p class="empty-state-text">${message}</p>
            </div>
        `;
    }
}

// إضافة أنماط CSS للمخططات
const chartStyles = `
<style>
.bar-chart {
    display: flex;
    flex-direction: column;
    gap: 15px;
}

.chart-bar-item {
    display: flex;
    align-items: center;
    gap: 15px;
}

.chart-bar-label {
    min-width: 200px;
    font-size: 14px;
    color: var(--text-dark);
    font-weight: 500;
}

.chart-bar-container {
    flex: 1;
    height: 35px;
    background: var(--bg-light);
    border-radius: 8px;
    position: relative;
    overflow: hidden;
}

.chart-bar-fill {
    height: 100%;
    background: linear-gradient(90deg, var(--primary-color), var(--secondary-color));
    transition: width 0.5s ease;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    padding-left: 10px;
}

.chart-bar-value {
    position: absolute;
    left: 10px;
    top: 50%;
    transform: translateY(-50%);
    font-weight: bold;
    color: var(--text-dark);
    font-size: 14px;
}

.pie-chart-legend {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.legend-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px;
    background: var(--bg-light);
    border-radius: 6px;
}

.legend-color {
    width: 30px;
    height: 30px;
    border-radius: 6px;
}

.legend-text {
    flex: 1;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.legend-label {
    font-size: 14px;
    color: var(--text-dark);
    font-weight: 500;
}

.legend-value {
    font-size: 16px;
    font-weight: bold;
    color: var(--primary-color);
}
</style>
`;

document.head.insertAdjacentHTML('beforeend', chartStyles);

console.log('تم تحميل جميع الوظائف بنجاح');