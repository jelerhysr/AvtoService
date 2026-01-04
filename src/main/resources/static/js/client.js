const API_BASE = '/api';

document.addEventListener('DOMContentLoaded', () => {
    if (localStorage.getItem('clientAuth') !== '1') {
        window.location.href = '/';
        return;
    }

    loadClientDashboard();
});

function logoutClient() {
    localStorage.removeItem('clientAuth');
    localStorage.removeItem('clientId');
    window.location.href = '/';
}

function loadClientDashboard() {
    Promise.all([
        fetchJson(API_BASE + '/clients'),
        fetchJson(API_BASE + '/orders'),
        fetchJson(API_BASE + '/order-logs'),
        fetchJson(API_BASE + '/used-parts'),
        fetchJson(API_BASE + '/parts')
    ])
        .then(([clients, orders, orderLogs, usedParts, parts]) => {
            const selectedClient = resolveClient(clients || []);
            if (!selectedClient) {
                setGreeting('Здравствуйте, клиент!');
                renderEmptyState();
                return;
            }

            setGreeting(`Здравствуйте, ${selectedClient.fullName || 'клиент'}!`);

            const clientOrders = (orders || []).filter(order => order.clientId === selectedClient.clientId);
            const orderLogsByOrder = groupBy(orderLogs || [], log => log.orderId);
            const usedPartsByOrder = groupBy(usedParts || [], part => part.orderId);
            const partsMap = new Map();
            (parts || []).forEach(part => {
                if (part && part.partId != null) {
                    partsMap.set(part.partId, part.partName || `Деталь #${part.partId}`);
                }
            });

            const currentOrder = pickCurrentOrder(clientOrders, orderLogsByOrder);
            renderCurrentOrder(currentOrder, orderLogsByOrder, usedPartsByOrder, partsMap);
            renderHistory(clientOrders, orderLogsByOrder);
        })
        .catch(error => {
            console.error('Ошибка загрузки данных клиента:', error);
            renderEmptyState('Ошибка загрузки данных.');
        });
}

function resolveClient(clients) {
    if (!Array.isArray(clients) || clients.length === 0) return null;

    const storedId = localStorage.getItem('clientId');
    const storedClient = storedId
        ? clients.find(client => String(client.clientId) === String(storedId))
        : null;

    if (storedClient) return storedClient;

    const fallback = clients[0];
    if (fallback && fallback.clientId != null) {
        localStorage.setItem('clientId', String(fallback.clientId));
    }
    return fallback || null;
}

function setGreeting(text) {
    const greeting = document.getElementById('client-greeting');
    if (greeting) greeting.textContent = text;
}

function renderCurrentOrder(order, orderLogsByOrder, usedPartsByOrder, partsMap) {
    const emptyState = document.getElementById('current-empty');
    if (!order) {
        toggleCurrentOrder(false);
        if (emptyState) emptyState.style.display = 'block';
        return;
    }

    toggleCurrentOrder(true);
    if (emptyState) emptyState.style.display = 'none';

    const logs = orderLogsByOrder.get(order.orderId) || [];
    const usedParts = usedPartsByOrder.get(order.orderId) || [];

    setText('current-order-id', order.orderId);
    setText('current-car-brand', order.carBrand || '—');
    setText('current-price', formatMoney(order.totalPrice));
    setText('current-ready-date', formatDate(getOrderReadyDate(logs)));

    const status = getOrderStatus(logs);
    updateStatusBadge(status);

    renderList('current-services', getServiceList(logs));
    renderList('current-parts', getPartsList(usedParts, partsMap));
}

function renderHistory(orders, orderLogsByOrder) {
    const tbody = document.getElementById('history-body');
    if (!tbody) return;

    if (!Array.isArray(orders) || orders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="loading">История заказов пуста</td></tr>';
        return;
    }

    const rows = [...orders]
        .sort((a, b) => (b.orderId || 0) - (a.orderId || 0))
        .map(order => {
            const logs = orderLogsByOrder.get(order.orderId) || [];
            const status = getOrderStatus(logs);
            const readyDate = formatDate(getOrderReadyDate(logs));
            return `
                <tr>
                    <td>${order.orderId ?? '—'}</td>
                    <td>${order.carBrand || '—'}</td>
                    <td>${status}</td>
                    <td>${formatMoney(order.totalPrice)}</td>
                    <td>${readyDate}</td>
                </tr>
            `;
        })
        .join('');

    tbody.innerHTML = rows;
}

function renderEmptyState(message) {
    const tbody = document.getElementById('history-body');
    if (tbody) {
        tbody.innerHTML = `<tr><td colspan="5" class="loading">${message || 'Данные недоступны'}</td></tr>`;
    }
    const emptyState = document.getElementById('current-empty');
    if (emptyState) {
        emptyState.textContent = message || 'Данных по текущему заказу нет.';
        emptyState.style.display = 'block';
    }
    toggleCurrentOrder(false);
}

function toggleCurrentOrder(visible) {
    const ids = [
        'current-order-id',
        'current-car-brand',
        'current-price',
        'current-ready-date'
    ];
    ids.forEach(id => {
        const node = document.getElementById(id);
        if (node) node.textContent = visible ? node.textContent : '—';
    });
}

function pickCurrentOrder(orders, orderLogsByOrder) {
    if (!Array.isArray(orders) || orders.length === 0) return null;

    let bestOrder = null;
    let bestDate = null;

    orders.forEach(order => {
        const logs = orderLogsByOrder.get(order.orderId) || [];
        const startDate = getOrderStartDate(logs);
        if (!bestOrder) {
            bestOrder = order;
            bestDate = startDate;
            return;
        }

        if (startDate && (!bestDate || startDate > bestDate)) {
            bestOrder = order;
            bestDate = startDate;
        } else if (!bestDate && order.orderId > bestOrder.orderId) {
            bestOrder = order;
        }
    });

    return bestOrder;
}

function getOrderStatus(logs) {
    if (!Array.isArray(logs) || logs.length === 0) return 'В работе';
    const inProgress = logs.some(log => !log.endDate);
    return inProgress ? 'В работе' : 'Готов';
}

function getOrderStartDate(logs) {
    if (!Array.isArray(logs)) return null;
    let min = null;
    logs.forEach(log => {
        const date = parseDate(log.startDate);
        if (!date) return;
        if (!min || date < min) min = date;
    });
    return min;
}

function getOrderReadyDate(logs) {
    if (!Array.isArray(logs)) return null;
    let max = null;
    logs.forEach(log => {
        const date = parseDate(log.endDate);
        if (!date) return;
        if (!max || date > max) max = date;
    });
    return max;
}

function updateStatusBadge(status) {
    const badge = document.getElementById('current-status');
    if (!badge) return;
    badge.textContent = status;
    badge.classList.toggle('active', status === 'Готов');
}

function getServiceList(logs) {
    if (!Array.isArray(logs) || logs.length === 0) return ['Нет данных'];
    const seen = new Set();
    return logs
        .map(log => log.serviceName || 'Работа')
        .filter(name => {
            const key = name.toLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
}

function getPartsList(usedParts, partsMap) {
    if (!Array.isArray(usedParts) || usedParts.length === 0) return ['Нет данных'];
    return usedParts.map(item => {
        const name = partsMap.get(item.partId) || `Деталь #${item.partId}`;
        const quantity = item.quantity != null ? ` x${item.quantity}` : '';
        return `${name}${quantity}`;
    });
}

function renderList(elementId, values) {
    const list = document.getElementById(elementId);
    if (!list) return;
    list.innerHTML = '';
    values.forEach(value => {
        const li = document.createElement('li');
        li.textContent = value;
        list.appendChild(li);
    });
}

function setText(id, value) {
    const node = document.getElementById(id);
    if (!node) return;
    node.textContent = value != null ? value : '—';
}

function parseDate(value) {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return date;
}

function formatDate(value) {
    if (!value) return '—';
    return value.toLocaleDateString('ru-RU');
}

function formatMoney(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return '—';
    return `${number.toFixed(2)} ₽`;
}

function groupBy(items, keyFn) {
    const map = new Map();
    items.forEach(item => {
        const key = keyFn(item);
        if (key == null) return;
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(item);
    });
    return map;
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
