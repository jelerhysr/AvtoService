// API endpoints
const API_BASE = '/api';

// Текущая активная секция
let currentSection = 'welcome';
const sectionDataCache = {};
const sectionFilterActive = {};

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', function() {
    if (localStorage.getItem('adminAuth') !== '1') {
        window.location.href = '/';
        return;
    }
    // По умолчанию показываем приветственный экран
    showSection('welcome');

    document.addEventListener('click', handleSearchClick);
    document.addEventListener('click', handleResetSearchClick);
    document.addEventListener('click', handleStatsClick);
});

// Переключение секций
function showSection(sectionName) {
    // Скрываем все секции
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Убираем активный класс у всех пунктов меню
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // Показываем выбранную секцию
    const section = document.getElementById(sectionName + '-section');
    if (section) {
        section.classList.add('active');
        currentSection = sectionName;
        
        // Активируем соответствующий пункт меню
        const navItem = document.querySelector(`[data-section="${sectionName}"]`);
        if (navItem) {
            navItem.classList.add('active');
        }
        
        // Загружаем данные для этой секции
        if (sectionName !== 'welcome') {
            loadSectionData(sectionName);
        }

        updateResetButtonVisibility(sectionName);
    }
}

// Загрузка данных для секции
function loadSectionData(sectionName) {
    const endpoints = {
        'orders': '/orders',
        'clients': '/clients',
        'services': '/services',
        'parts': '/parts',
        'mechanics': '/mechanics',};
    
    const endpoint = endpoints[sectionName];
    if (!endpoint) return;
    
    const tbody = document.getElementById(sectionName + '-tbody');
    if (tbody) {
        tbody.innerHTML = '<tr><td colspan="10" class="loading">Загрузка...</td></tr>';
    }
    
    fetch(API_BASE + endpoint)
        .then(response => {
            console.log('Response status:', response.status, 'for', API_BASE + endpoint);
            const contentType = response.headers.get('content-type');
            console.log('Content-Type:', contentType);
            
            if (!response.ok) {
                return response.text().then(text => {
                    console.error('Error response body:', text);
                    throw new Error(`HTTP ${response.status}: ${text.substring(0, 100)}`);
                });
            }
            
            if (!contentType || !contentType.includes('application/json')) {
                return response.text().then(text => {
                    console.error('Response is not JSON:', text);
                    throw new Error('Ответ не является JSON');
                });
            }
            
            return response.json();
        })
        .then(data => {
            console.log('Data received for', sectionName, ':', data);
            console.log('Data type:', typeof data, 'Is array:', Array.isArray(data));
            
            if (Array.isArray(data)) {
                sectionDataCache[sectionName] = data;
                renderTable(sectionName, data);
            } else if (data && typeof data === 'object') {
                // Если это объект, попробуем найти массив внутри
                console.error('Data is object, not array:', data);
                if (tbody) {
                    tbody.innerHTML = '<tr><td colspan="10" class="loading">Некорректный формат данных (ожидается массив)</td></tr>';
                }
            } else {
                console.error('Data is not an array or object:', data);
                if (tbody) {
                    tbody.innerHTML = '<tr><td colspan="10" class="loading">Некорректный формат данных</td></tr>';
                }
            }
        })
        .catch(error => {
            console.error('Ошибка загрузки данных для', sectionName, ':', error);
            console.error('Stack:', error.stack);
            if (tbody) {
                const errorMsg = error.message || 'Неизвестная ошибка';
                tbody.innerHTML = `<tr><td colspan="10" class="loading" style="color: #DC143C;">Ошибка загрузки: ${errorMsg}</td></tr>`;
            }
        });
}

// Рендеринг таблицы
function renderTable(sectionName, data) {
    const tbody = document.getElementById(sectionName + '-tbody');
    if (!tbody) return;
    
    if (!data || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" class="loading">Нет данных</td></tr>';
        return;
    }
    
    let html = '';
    
    switch(sectionName) {
        case 'orders':
            html = data.map(item => {
                // Order может иметь client как объект (из-за @JsonIgnore), но клиент может отсутствовать
                const clientName = item.clientName || (item.client && item.client.fullName) || '-';
                return `
                <tr data-order-id="${item.orderId}">
                    <td>${clientName}</td>
                    <td>${item.carBrand || '-'}</td>
                    <td>${item.totalPrice || '-'} ₽</td>
                    <td>
                        <div class="action-buttons">
                            <button class="action-btn view-btn" type="button" data-order-id="${item.orderId}">Просмотр</button>
                            <button class="action-btn edit-btn" onclick="editItem('order', ${item.orderId})">Изменить</button>
                            <button class="action-btn delete-btn" onclick="deleteItem('orders', ${item.orderId})">Удалить</button>
                        </div>
                    </td>
                </tr>
            `;
            }).join('');
            break;
            
        case 'clients':
            html = data.map(item => `
                <tr>
                    <td>${item.fullName || '-'}</td>
                    <td>${item.phone || '-'}</td>
                    <td>
                        <div class="action-buttons">
                            <button class="action-btn edit-btn" onclick="editItem('client', ${item.clientId})">Изменить</button>
                            <button class="action-btn delete-btn" onclick="deleteItem('clients', ${item.clientId})">Удалить</button>
                        </div>
                    </td>
                </tr>
            `).join('');
            break;
            
        case 'services':
            html = data.map(item => `
                <tr>
                    <td>${item.serviceName || '-'}</td>
                    <td>${item.price || '-'} ₽</td>
                    <td>
                        <div class="action-buttons">
                            <button class="action-btn edit-btn" onclick="editItem('service', ${item.serviceId})">Изменить</button>
                            <button class="action-btn delete-btn" onclick="deleteItem('services', ${item.serviceId})">Удалить</button>
                        </div>
                    </td>
                </tr>
            `).join('');
            break;
            
        case 'parts':
            html = data.map(item => `
                <tr>
                    <td>${item.partName || '-'}</td>
                    <td>${item.quantity || '-'}</td>
                    <td>${item.price || '-'} ₽</td>
                    <td>
                        <div class="action-buttons">
                            <button class="action-btn edit-btn" onclick="editItem('part', ${item.partId})">Изменить</button>
                            <button class="action-btn delete-btn" onclick="deleteItem('parts', ${item.partId})">Удалить</button>
                        </div>
                    </td>
                </tr>
            `).join('');
            break;
            
        case 'mechanics':
            html = data.map(item => `
                <tr>
                    <td>${item.fullName || '-'}</td>
                    <td>${item.phone || '-'}</td>
                    <td>${item.specialization || '-'}</td>
                    <td>
                        <div class="action-buttons">
                            <button class="action-btn edit-btn" onclick="editItem('mechanic', ${item.mechanicId})">Изменить</button>
                            <button class="action-btn delete-btn" onclick="deleteItem('mechanics', ${item.mechanicId})">Удалить</button>
                        </div>
                    </td>
                </tr>
            `).join('');
            break;
    }
    
    tbody.innerHTML = html;

    if (sectionName === 'orders') {
        bindOrderRowClicks(tbody);
    }
}

function handleSearchClick(event) {
    const button = event.target.closest('.search-button');
    if (!button) return;

    const sectionElement = button.closest('.content-section');
    if (!sectionElement || !sectionElement.id) return;

    const sectionName = sectionElement.id.replace('-section', '');
    if (sectionName === 'welcome') return;

    const query = prompt(getSearchPrompt(sectionName));
    if (query === null) return;

    const normalizedQuery = normalizeSearchValue(query);
    const data = sectionDataCache[sectionName] || [];

    if (!normalizedQuery) {
        sectionFilterActive[sectionName] = false;
        updateResetButtonVisibility(sectionName);
        renderTable(sectionName, data);
        return;
    }

    const filtered = filterSectionData(sectionName, data, normalizedQuery);
    sectionFilterActive[sectionName] = true;
    updateResetButtonVisibility(sectionName);
    if (filtered.length === 0) {
        showSearchEmptyMessage(sectionName);
        return;
    }

    renderTable(sectionName, filtered);
}

function handleResetSearchClick(event) {
    const button = event.target.closest('.reset-button');
    if (!button) return;

    const sectionElement = button.closest('.content-section');
    if (!sectionElement || !sectionElement.id) return;

    const sectionName = sectionElement.id.replace('-section', '');
    if (sectionName === 'welcome') return;

    sectionFilterActive[sectionName] = false;
    updateResetButtonVisibility(sectionName);

    const data = sectionDataCache[sectionName];
    if (Array.isArray(data)) {
        renderTable(sectionName, data);
    } else {
        loadSectionData(sectionName);
    }
}

function handleStatsClick(event) {
    const button = event.target.closest('.stats-button');
    if (!button) return;

    showStatsModal();
}

function showStatsModal() {
    const modal = document.getElementById('modal');
    const modalTitle = document.getElementById('modal-title');
    const modalForm = document.getElementById('modal-form');

    modalTitle.textContent = 'Статистика';
    modalForm.onsubmit = null;
    modalForm.innerHTML = '<div class="loading" style="padding: 20px 0;">Загрузка...</div>';
    modal.classList.add('show');

    Promise.all([
        fetchJson(API_BASE + '/order-logs'),
        fetchJson(API_BASE + '/orders'),
        fetchJson(API_BASE + '/used-parts'),
        fetchJson(API_BASE + '/parts')
    ])
        .then(([orderLogs, orders, usedParts, parts]) => {
            const orderMap = new Map();
            (orders || []).forEach(order => {
                if (order && order.orderId != null) {
                    orderMap.set(order.orderId, order);
                }
            });

            const monthStats = buildMonthlyStats(orderLogs || [], orderMap);
            const totals = monthStats.reduce(
                (acc, item) => {
                    acc.revenue += item.revenue;
                    acc.salary += item.salary;
                    acc.net += item.net;
                    return acc;
                },
                { revenue: 0, salary: 0, net: 0 }
            );

            const partsMap = new Map();
            (parts || []).forEach(part => {
                if (part && part.partId != null) {
                    partsMap.set(part.partId, part.partName || 'Без названия');
                }
            });
            const partsRating = buildUsedPartsRating(usedParts || [], partsMap);

            modalForm.innerHTML = buildStatsHtml(monthStats, totals, partsRating);
        })
        .catch(error => {
            console.error('Ошибка загрузки статистики:', error);
            modalForm.innerHTML = `<div class="loading" style="color: #DC143C; padding: 20px 0;">Ошибка загрузки статистики</div>`;
        });
}

function fetchJson(url) {
    return fetch(url).then(response => {
        if (!response.ok) {
            return response.text().then(text => {
                throw new Error(`HTTP ${response.status}: ${text}`);
            });
        }
        return response.json();
    });
}

function buildMonthlyStats(orderLogs, orderMap) {
    const orderDates = new Map();
    orderLogs.forEach(log => {
        if (!log || log.orderId == null || !log.startDate) return;
        const date = new Date(log.startDate);
        if (Number.isNaN(date.getTime())) return;

        const existing = orderDates.get(log.orderId);
        if (!existing || date < existing) {
            orderDates.set(log.orderId, date);
        }
    });

    const statsByMonth = new Map();
    orderDates.forEach((date, orderId) => {
        const order = orderMap.get(orderId);
        if (!order || order.totalPrice == null) return;
        const revenue = Number(order.totalPrice) || 0;
        const salary = revenue * 0.15;
        const key = `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;

        const existing = statsByMonth.get(key) || { revenue: 0, salary: 0, net: 0 };
        existing.revenue += revenue;
        existing.salary += salary;
        existing.net = existing.revenue - existing.salary;
        statsByMonth.set(key, existing);
    });

    return Array.from(statsByMonth.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([monthKey, values]) => ({
            monthKey,
            monthLabel: formatMonthLabel(monthKey),
            revenue: values.revenue,
            salary: values.salary,
            net: values.net
        }));
}

function buildUsedPartsRating(usedParts, partsMap) {
    const counts = new Map();
    usedParts.forEach(item => {
        if (!item || item.partId == null) return;
        const quantity = Number(item.quantity) || 0;
        const existing = counts.get(item.partId) || 0;
        counts.set(item.partId, existing + (quantity > 0 ? quantity : 0));
    });

    return Array.from(counts.entries())
        .map(([partId, quantity]) => ({
            partId,
            partName: partsMap.get(partId) || `Деталь #${partId}`,
            quantity
        }))
        .sort((a, b) => b.quantity - a.quantity);
}

function buildStatsHtml(monthStats, totals, partsRating) {
    const monthlyRows = monthStats.length
        ? monthStats.map(item => `
            <tr>
                <td>${item.monthLabel}</td>
                <td>${formatMoney(item.revenue)}</td>
                <td>${formatMoney(item.salary)}</td>
                <td>${formatMoney(item.net)}</td>
            </tr>
        `).join('')
        : `<tr><td colspan="4" class="loading">Нет данных по месяцам</td></tr>`;

    const ratingRows = partsRating.length
        ? partsRating.map((item, index) => `
            <tr>
                <td>${index + 1}</td>
                <td>${item.partName}</td>
                <td>${item.quantity}</td>
            </tr>
        `).join('')
        : `<tr><td colspan="3" class="loading">Нет данных по использованным деталям</td></tr>`;

    return `
        <div class="stats-grid">
            <div class="stats-card">
                <div class="stats-label">Общая выручка</div>
                <div class="stats-value">${formatMoney(totals.revenue)}</div>
            </div>
            <div class="stats-card">
                <div class="stats-label">Зарплата механикам (15%)</div>
                <div class="stats-value">${formatMoney(totals.salary)}</div>
            </div>
            <div class="stats-card">
                <div class="stats-label">Чистая прибыль</div>
                <div class="stats-value">${formatMoney(totals.net)}</div>
            </div>
        </div>
        <div class="table-container stats-table">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Месяц</th>
                        <th>Выручка</th>
                        <th>Зарплата</th>
                        <th>Чистая прибыль</th>
                    </tr>
                </thead>
                <tbody>
                    ${monthlyRows}
                </tbody>
            </table>
        </div>
        <div class="table-container stats-table">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>№</th>
                        <th>Деталь</th>
                        <th>Количество</th>
                    </tr>
                </thead>
                <tbody>
                    ${ratingRows}
                </tbody>
            </table>
        </div>
    `;
}

function pad2(value) {
    return String(value).padStart(2, '0');
}

function formatMonthLabel(monthKey) {
    const [year, month] = monthKey.split('-');
    return `${month}.${year}`;
}

function formatMoney(value) {
    const number = Number(value) || 0;
    return `${number.toFixed(2)} ₽`;
}

function filterSectionData(sectionName, data, query) {
    switch (sectionName) {
        case 'orders':
            return data.filter(item => {
                const clientName = item.clientName || (item.client && item.client.fullName) || '';
                return nameMatchesQuery(clientName, query);
            });
        case 'clients':
            return data.filter(item => nameMatchesQuery(item.fullName || '', query));
        case 'services':
            return data.filter(item => nameIncludesQuery(item.serviceName || '', query));
        case 'parts':
            return data.filter(item => nameIncludesQuery(item.partName || '', query));
        case 'mechanics':
            return data.filter(item => nameMatchesQuery(item.fullName || '', query));
        default:
            return data;
    }
}

function nameMatchesQuery(fullName, query) {
    const normalizedName = normalizeSearchValue(fullName);
    if (!normalizedName) return false;
    const lastName = normalizedName.split(/\s+/)[0] || '';
    return lastName.startsWith(query) || normalizedName.includes(query);
}

function nameIncludesQuery(value, query) {
    const normalizedValue = normalizeSearchValue(value);
    return normalizedValue.includes(query);
}

function normalizeSearchValue(value) {
    return String(value || '').trim().toLowerCase();
}

function getSearchPrompt(sectionName) {
    const prompts = {
        orders: 'Введите фамилию клиента для поиска заказа',
        clients: 'Введите фамилию клиента для поиска',
        services: 'Введите название услуги для поиска',
        parts: 'Введите название запчасти для поиска',
        mechanics: 'Введите фамилию механика для поиска'
    };
    return prompts[sectionName] || 'Введите значение для поиска';
}

function showSearchEmptyMessage(sectionName) {
    const tbody = document.getElementById(sectionName + '-tbody');
    if (!tbody) return;

    const messages = {
        orders: 'Такого клиента нет',
        clients: 'Такого клиента нет',
        services: 'Такая услуга не найдена',
        parts: 'Такая запчасть не найдена',
        mechanics: 'Такого механика нет'
    };

    const message = messages[sectionName] || 'Ничего не найдено';
    tbody.innerHTML = `<tr><td colspan="10" class="loading">${message}</td></tr>`;
}

function updateResetButtonVisibility(sectionName) {
    const section = document.getElementById(sectionName + '-section');
    if (!section) return;
    const button = section.querySelector('.reset-button');
    if (!button) return;

    const isActive = Boolean(sectionFilterActive[sectionName]);
    button.classList.toggle('is-hidden', !isActive);
}

// Открытие модального окна для добавления
function openAddModal(type) {
    const modal = document.getElementById('modal');
    const modalTitle = document.getElementById('modal-title');
    const modalForm = document.getElementById('modal-form');
    
    modalTitle.textContent = 'Добавить ' + getTypeName(type);
    
    modalForm.innerHTML = getFormHTML(type);
    
    // Если это форма заказа, загружаем справочники
    if (type === 'order') {
        loadClientsForOrder();
        loadMechanicsForOrder();
        loadServicesForOrder();
        loadPartsForOrder();
    }
    if (type === 'client') {
        bindPhoneMask();
    }
    
    modalForm.onsubmit = (e) => {
        e.preventDefault();
        submitForm(type);
    };
    
    modal.classList.add('show');
}

// Загрузка клиентов для формы заказа
function loadClientsForOrder() {
    const select = document.getElementById('order-client-select');
    if (!select) return Promise.resolve();
    
    return fetch(API_BASE + '/clients')
        .then(response => {
            if (!response.ok) {
                throw new Error('Ошибка загрузки клиентов');
            }
            return response.json();
        })
        .then(clients => {
            select.innerHTML = '<option value="">Выберите клиента</option>';
            clients.forEach(client => {
                const option = document.createElement('option');
                option.value = client.clientId;
                option.textContent = `${client.fullName} (${client.phone})`;
                select.appendChild(option);
            });
        })
        .catch(error => {
            console.error('Ошибка загрузки клиентов:', error);
            select.innerHTML = '<option value="">Ошибка загрузки клиентов</option>';
        });
}

function loadMechanicsForOrder() {
    const select = document.getElementById('order-mechanic-select');
    if (!select) return Promise.resolve();

    fetch(API_BASE + '/mechanics')
        .then(response => {
            if (!response.ok) {
                throw new Error('Ошибка загрузки механиков');
            }
            return response.json();
        })
        .then(mechanics => {
            select.innerHTML = '<option value="">Выберите механика</option>';
            mechanics.forEach(mechanic => {
                const option = document.createElement('option');
                option.value = mechanic.mechanicId;
                option.textContent = `${mechanic.fullName} (${mechanic.specialization || '-'})`;
                select.appendChild(option);
            });
        })
        .catch(error => {
            console.error('Ошибка загрузки механиков:', error);
            select.innerHTML = '<option value="">Ошибка загрузки механиков</option>';
        });
}

function loadServicesForOrder() {
    const select = document.getElementById('order-service-select');
    if (!select) return Promise.resolve();

    fetch(API_BASE + '/services')
        .then(response => {
            if (!response.ok) {
                throw new Error('Ошибка загрузки услуг');
            }
            return response.json();
        })
        .then(services => {
            select.innerHTML = '<option value="">Выберите услугу</option>';
            services.forEach(service => {
                const option = document.createElement('option');
                option.value = service.serviceId;
                option.textContent = `${service.serviceName} (${service.price} ₽)`;
                select.appendChild(option);
            });
        })
        .catch(error => {
            console.error('Ошибка загрузки услуг:', error);
            select.innerHTML = '<option value="">Ошибка загрузки услуг</option>';
        });
}

function loadPartsForOrder() {
    const select = document.getElementById('order-part-select');
    if (!select) return Promise.resolve();

    fetch(API_BASE + '/parts')
        .then(response => {
            if (!response.ok) {
                throw new Error('Ошибка загрузки запчастей');
            }
            return response.json();
        })
        .then(parts => {
            select.innerHTML = '<option value="">Выберите запчасть</option>';
            parts.forEach(part => {
                const option = document.createElement('option');
                option.value = part.partId;
                option.textContent = `${part.partName} (${part.price} ₽)`;
                select.appendChild(option);
            });
        })
        .catch(error => {
            console.error('Ошибка загрузки запчастей:', error);
            select.innerHTML = '<option value="">Ошибка загрузки запчастей</option>';
        });
}

function bindPhoneMask() {
    const input = document.querySelector('input[name="phone"]');
    if (!input) return;

    input.addEventListener('input', () => {
        const digits = input.value.replace(/\D/g, '');
        let normalized = digits;

        if (normalized.startsWith('8')) {
            normalized = '7' + normalized.slice(1);
        }
        if (!normalized.startsWith('7')) {
            normalized = '7' + normalized;
        }

        const parts = normalized.slice(1);
        const a = parts.slice(0, 3);
        const b = parts.slice(3, 6);
        const c = parts.slice(6, 8);
        const d = parts.slice(8, 10);

        let formatted = '+7';
        if (a) formatted += '-' + a;
        if (b) formatted += '-' + b;
        if (c) formatted += '-' + c;
        if (d) formatted += '-' + d;

        input.value = formatted;
    });
}

// Получение HTML формы
function getFormHTML(type) {
    const forms = {
        'client': `
            <div class="form-group">
                <label class="form-label">ФИО</label>
                <input type="text" name="fullName" class="form-input" required>
            </div>
            <div class="form-group">
                <label class="form-label">Телефон</label>
                <input type="text" name="phone" class="form-input" required>
            </div>
            <button type="submit" class="submit-button">Добавить</button>
        `,
        'service': `
            <div class="form-group">
                <label class="form-label">Название услуги</label>
                <input type="text" name="serviceName" class="form-input" required>
            </div>
            <div class="form-group">
                <label class="form-label">Цена</label>
                <input type="number" step="0.01" name="price" class="form-input" required>
            </div>
            <button type="submit" class="submit-button">Добавить</button>
        `,
        'part': `
            <div class="form-group">
                <label class="form-label">Название запчасти</label>
                <input type="text" name="partName" class="form-input" required>
            </div>
            <div class="form-group">
                <label class="form-label">Количество</label>
                <input type="number" name="quantity" class="form-input" required>
            </div>
            <div class="form-group">
                <label class="form-label">Цена</label>
                <input type="number" step="0.01" name="price" class="form-input" required>
            </div>
            <button type="submit" class="submit-button">Добавить</button>
        `,
        'mechanic': `
            <div class="form-group">
                <label class="form-label">ФИО</label>
                <input type="text" name="fullName" class="form-input" required>
            </div>
            <div class="form-group">
                <label class="form-label">Телефон</label>
                <input type="text" name="phone" class="form-input" required>
            </div>
            <div class="form-group">
                <label class="form-label">Специализация</label>
                <input type="text" name="specialization" class="form-input" required>
            </div>
            <button type="submit" class="submit-button">Добавить</button>
        `,
        'order': `
            <div class="form-group">
                <label class="form-label">Клиент</label>
                <select name="clientId" id="order-client-select" class="form-input" required>
                    <option value="">Загрузка клиентов...</option>
                </select>
            </div>
            <div class="form-group">
                <label class="form-label">Механик</label>
                <select name="mechanicId" id="order-mechanic-select" class="form-input" required>
                    <option value="">Загрузка механиков...</option>
                </select>
            </div>
            <div class="form-group">
                <label class="form-label">Услуга</label>
                <select name="serviceId" id="order-service-select" class="form-input" required>
                    <option value="">Загрузка услуг...</option>
                </select>
            </div>
            <div class="form-group">
                <label class="form-label">Детали</label>
                <select name="partId" id="order-part-select" class="form-input" required>
                    <option value="">Загрузка запчастей...</option>
                </select>
            </div>
            <div class="form-group">
                <label class="form-label">Марка автомобиля</label>
                <input type="text" name="carBrand" class="form-input" required placeholder="Например: Toyota Camry">
            </div>
            <div class="form-group">
                <label class="form-label">Дата начала</label>
                <input type="date" name="startDate" class="form-input" required>
            </div>
            <div class="form-group">
                <label class="form-label">Дата конца</label>
                <input type="date" name="endDate" class="form-input">
            </div>
            <button type="submit" class="submit-button">Добавить</button>
        `
    };
    
    return forms[type] || '';
}

function getEditFormHTML(type) {
    const forms = {
        'client': `
            <div class="form-group">
                <label class="form-label">ФИО</label>
                <input type="text" name="fullName" class="form-input" required>
            </div>
            <div class="form-group">
                <label class="form-label">Телефон</label>
                <input type="tel" name="phone" class="form-input" required placeholder="+7-900-123-45-67" pattern="\\+7-\\d{3}-\\d{3}-\\d{2}-\\d{2}" maxlength="16">
            </div>
            <button type="submit" class="submit-button">Сохранить</button>
        `,
        'service': `
            <div class="form-group">
                <label class="form-label">Название услуги</label>
                <input type="text" name="serviceName" class="form-input" required>
            </div>
            <div class="form-group">
                <label class="form-label">Цена</label>
                <input type="number" step="0.01" name="price" class="form-input" required>
            </div>
            <button type="submit" class="submit-button">Сохранить</button>
        `,
        'part': `
            <div class="form-group">
                <label class="form-label">Название запчасти</label>
                <input type="text" name="partName" class="form-input" required>
            </div>
            <div class="form-group">
                <label class="form-label">Количество</label>
                <input type="number" name="quantity" class="form-input" required>
            </div>
            <div class="form-group">
                <label class="form-label">Цена</label>
                <input type="number" step="0.01" name="price" class="form-input" required>
            </div>
            <button type="submit" class="submit-button">Сохранить</button>
        `,
        'mechanic': `
            <div class="form-group">
                <label class="form-label">ФИО</label>
                <input type="text" name="fullName" class="form-input" required>
            </div>
            <div class="form-group">
                <label class="form-label">Телефон</label>
                <input type="text" name="phone" class="form-input" required>
            </div>
            <div class="form-group">
                <label class="form-label">Специализация</label>
                <input type="text" name="specialization" class="form-input" required>
            </div>
            <button type="submit" class="submit-button">Сохранить</button>
        `,
        'order': `
            <div class="form-group">
                <label class="form-label">Клиент</label>
                <select name="clientId" id="order-client-select" class="form-input" required>
                    <option value="">Загрузка клиентов...</option>
                </select>
            </div>
            <div class="form-group">
                <label class="form-label">Марка автомобиля</label>
                <input type="text" name="carBrand" class="form-input" required placeholder="Например: Toyota Camry">
            </div>
            <div class="form-group">
                <label class="form-label">Общая стоимость (?)</label>
                <input type="number" step="0.01" name="totalPrice" class="form-input" required placeholder="0.00" min="0">
            </div>
            <button type="submit" class="submit-button">Сохранить</button>
        `
    };

    return forms[type] || '';
}
// Отправка формы
function submitForm(type) {
    const form = document.getElementById('modal-form');
    const formData = new FormData(form);
    let data = Object.fromEntries(formData);
    
    // Преобразуем числовые поля
    if (data.clientId) {
        data.clientId = parseInt(data.clientId);
    }
    if (data.price) {
        data.price = parseFloat(data.price);
    }
    if (data.quantity) {
        data.quantity = parseInt(data.quantity);
    }
    if (data.mechanicId) {
        data.mechanicId = parseInt(data.mechanicId);
    }
    if (data.serviceId) {
        data.serviceId = parseInt(data.serviceId);
    }
    if (data.partId) {
        data.partId = parseInt(data.partId);
    }
    
    const endpoints = {
        'client': '/clients',
        'service': '/services',
        'part': '/parts',
        'mechanic': '/mechanics',
        'order': '/order-logs/from-form'
    };
    
    const endpoint = endpoints[type];
    if (!endpoint) {
        alert('Неизвестный тип записи');
        return;
    }
    
    fetch(API_BASE + endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
    })
    .then(response => {
        if (!response.ok) {
            return response.text().then(text => {
                throw new Error(`HTTP ${response.status}: ${text}`);
            });
        }
        return response.json();
    })
    .then(() => {
        closeModal();
        loadSectionData(currentSection);
    })
    .catch(error => {
        console.error('Ошибка:', error);
        alert('Ошибка при добавлении записи: ' + error.message);
    });
}


function openEditModal(type, id) {
    const modal = document.getElementById('modal');
    const modalTitle = document.getElementById('modal-title');
    const modalForm = document.getElementById('modal-form');

    const endpoints = {
        'client': '/clients',
        'service': '/services',
        'part': '/parts',
        'mechanic': '/mechanics',
        'order': '/orders'
    };

    const endpoint = endpoints[type];
    if (!endpoint) {
        alert('Неизвестный тип записи');
        return;
    }

    fetch(API_BASE + endpoint + '/' + id)
        .then(response => {
            if (!response.ok) {
                return response.text().then(text => {
                    throw new Error(`HTTP ${response.status}: ${text}`);
                });
            }
            return response.json();
        })
        .then(item => {
            modalTitle.textContent = 'Изменить ' + getTypeName(type);
            modalForm.innerHTML = getEditFormHTML(type);

            if (type === 'order') {
                loadClientsForOrder().then(() => {
                    const clientSelect = document.getElementById('order-client-select');
                    if (clientSelect) {
                        clientSelect.value = item.clientId || '';
                    }
                });
                const carBrandInput = modalForm.querySelector('input[name="carBrand"]');
                const totalPriceInput = modalForm.querySelector('input[name="totalPrice"]');
                if (carBrandInput) carBrandInput.value = item.carBrand || '';
                if (totalPriceInput) totalPriceInput.value = item.totalPrice ?? '';
            } else if (type === 'client') {
                const nameInput = modalForm.querySelector('input[name="fullName"]');
                const phoneInput = modalForm.querySelector('input[name="phone"]');
                if (nameInput) nameInput.value = item.fullName || '';
                if (phoneInput) phoneInput.value = item.phone || '';
                bindPhoneMask();
            } else if (type === 'service') {
                const nameInput = modalForm.querySelector('input[name="serviceName"]');
                const priceInput = modalForm.querySelector('input[name="price"]');
                if (nameInput) nameInput.value = item.serviceName || '';
                if (priceInput) priceInput.value = item.price ?? '';
            } else if (type === 'part') {
                const nameInput = modalForm.querySelector('input[name="partName"]');
                const quantityInput = modalForm.querySelector('input[name="quantity"]');
                const priceInput = modalForm.querySelector('input[name="price"]');
                if (nameInput) nameInput.value = item.partName || '';
                if (quantityInput) quantityInput.value = item.quantity ?? '';
                if (priceInput) priceInput.value = item.price ?? '';
            } else if (type === 'mechanic') {
                const nameInput = modalForm.querySelector('input[name="fullName"]');
                const phoneInput = modalForm.querySelector('input[name="phone"]');
                const specInput = modalForm.querySelector('input[name="specialization"]');
                if (nameInput) nameInput.value = item.fullName || '';
                if (phoneInput) phoneInput.value = item.phone || '';
                if (specInput) specInput.value = item.specialization || '';
            }

            modalForm.onsubmit = (e) => {
                e.preventDefault();
                submitEditForm(type, id);
            };

            modal.classList.add('show');
        })
        .catch(error => {
            console.error('Ошибка загрузки записи:', error);
            alert('Ошибка загрузки записи: ' + error.message);
        });
}

function submitEditForm(type, id) {
    const form = document.getElementById('modal-form');
    const formData = new FormData(form);
    let data = Object.fromEntries(formData);

    if (data.clientId) {
        data.clientId = parseInt(data.clientId);
    }
    if (data.totalPrice) {
        data.totalPrice = parseFloat(data.totalPrice);
    }
    if (data.price) {
        data.price = parseFloat(data.price);
    }
    if (data.quantity) {
        data.quantity = parseInt(data.quantity);
    }

    const endpoints = {
        'client': '/clients',
        'service': '/services',
        'part': '/parts',
        'mechanic': '/mechanics',
        'order': '/orders'
    };

    const endpoint = endpoints[type];
    if (!endpoint) {
        alert('Неизвестный тип записи');
        return;
    }

    let payload = data;
    if (type === 'order') {
        payload = {
            carBrand: data.carBrand,
            totalPrice: data.totalPrice,
            client: { clientId: data.clientId }
        };
    }

    fetch(API_BASE + endpoint + '/' + id, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
    })
    .then(response => {
        if (!response.ok) {
            return response.text().then(text => {
                throw new Error(`HTTP ${response.status}: ${text}`);
            });
        }
        return response.json();
    })
    .then(() => {
        closeModal();
        loadSectionData(currentSection);
    })
    .catch(error => {
        console.error('Ошибка:', error);
        alert('Ошибка при изменении записи: ' + error.message);
    });
}// Удаление записи
function deleteItem(type, id) {
    if (!confirm('Вы уверены, что хотите удалить эту запись?')) return;
    
    const endpoints = {
        'clients': '/clients',
        'services': '/services',
        'parts': '/parts',
        'mechanics': '/mechanics',
        'orders': '/orders',
        'order-logs': '/order-logs'
    };
    
    const endpoint = endpoints[type];
    if (!endpoint) return;
    
    fetch(API_BASE + endpoint + '/' + id, {
        method: 'DELETE'
    })
    .then(() => {
        loadSectionData(currentSection);
    })
    .catch(error => {
        console.error('Ошибка:', error);
        alert('Ошибка при удалении записи');
    });
}

// Редактирование записи
function editItem(type, id) {
    openEditModal(type, id);
}
function bindOrderRowClicks(tbody) {
    tbody.querySelectorAll('tr[data-order-id]').forEach(row => {
        row.addEventListener('click', (event) => {
            if (event.target.closest('button')) return;
            const orderId = row.getAttribute('data-order-id');
            if (orderId) {
                viewOrderLog(orderId);
            }
        });
    });

    tbody.querySelectorAll('button.view-btn[data-order-id]').forEach(button => {
        button.addEventListener('click', (event) => {
            event.stopPropagation();
            const orderId = button.getAttribute('data-order-id');
            if (orderId) {
                viewOrderLog(orderId);
            }
        });
    });
}

function viewOrderLog(orderId) {
    fetch(API_BASE + '/order-logs/by-order/' + orderId)
        .then(response => {
            if (response.status === 404) {
                throw new Error('Информации по данному заказу нет');
            }
            if (!response.ok) {
                return response.text().then(text => {
                    throw new Error(`HTTP ${response.status}: ${text}`);
                });
            }
            return response.json();
        })
        .then(orderLogs => {
            if (!Array.isArray(orderLogs) || orderLogs.length === 0) {
                throw new Error('Информации по данному заказу нет');
            }
            showOrderLogModal(orderId, orderLogs);
        })
        .catch(error => {
            console.error('Ошибка загрузки данных заказа:', error);
            alert(error.message || 'Ошибка загрузки данных заказа.');
        });
}

function showOrderLogModal(orderId, orderLogs) {
    const modal = document.getElementById('modal');
    const modalTitle = document.getElementById('modal-title');
    const modalForm = document.getElementById('modal-form');

    modalTitle.textContent = 'Информация по заказу';
    modalForm.onsubmit = null;

    const rowsHtml = orderLogs.map(log => {
        return `
            <tr>
                <td>${log.mechanicName || '-'}</td>
                <td>${log.serviceName || '-'}</td>
                <td>${formatDate(log.startDate)}</td>
                <td>${formatDate(log.endDate)}</td>
            </tr>
        `;
    }).join('');

    modalForm.innerHTML = `
        <div class="table-container">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Механик</th>
                        <th>Услуга</th>
                        <th>Дата начала</th>
                        <th>Дата окончания</th>
                    </tr>
                </thead>
                <tbody>
                    ${rowsHtml}
                </tbody>
            </table>
        </div>
    `;

    modal.classList.add('show');
}

function formatDate(value) {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString('ru-RU');
}

// Закрытие модального окна
function closeModal() {
    document.getElementById('modal').classList.remove('show');
}

// Выход
function logout() {
    if (confirm('Вы уверены, что хотите выйти?')) {
        localStorage.removeItem('adminAuth');
        window.location.href = '/';
    }
}

// Получение названия типа
function getTypeName(type) {
    const names = {
        'client': 'клиента',
        'service': 'услугу',
        'part': 'запчасть',
        'mechanic': 'механика',
        'order': 'заказ'
    };
    return names[type] || 'запись';
}

// Закрытие модального окна при клике вне его
window.onclick = function(event) {
    const modal = document.getElementById('modal');
    if (event.target === modal) {
        closeModal();
    }
}

