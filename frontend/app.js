/* =============================================
   FinanceFlow — App JavaScript
   Connects to Java backend at http://localhost:8080
   ============================================= */

const API = 'http://localhost:8080/api';

// ──────────────────────────────────────────────
// STATE
// ──────────────────────────────────────────────
let categories  = [];
let allTxs      = [];
let summary     = { income: 0, expenses: 0, balance: 0, byCategory: {}, monthly: [], budgets: [] };
let donutChart  = null;
let barChart    = null;
let editingId   = null;

// ──────────────────────────────────────────────
// API HELPERS
// ──────────────────────────────────────────────
async function apiGet(path) {
    const r = await fetch(API + path);
    if (!r.ok) throw new Error(await r.text());
    return r.json();
}
async function apiPost(path, body) {
    const r = await fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
}
async function apiPut(path, body) {
    const r = await fetch(API + path, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
}
async function apiDelete(path) {
    const r = await fetch(API + path, { method: 'DELETE' });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
}

// ──────────────────────────────────────────────
// TOAST
// ──────────────────────────────────────────────
let toastTimer;
function showToast(msg, type = 'success') {
    const t = document.getElementById('toast');
    t.textContent = (type === 'success' ? '✅ ' : '❌ ') + msg;
    t.className = `toast ${type} show`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.className = 'toast'; }, 3000);
}

// ──────────────────────────────────────────────
// NAVIGATION
// ──────────────────────────────────────────────
function navigateTo(section) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.getElementById(`section-${section}`).classList.add('active');
    document.getElementById(`nav-${section}`).classList.add('active');
    document.getElementById('topbarTitle').textContent =
        section.charAt(0).toUpperCase() + section.slice(1);
    // Close sidebar on mobile
    document.getElementById('sidebar').classList.remove('open');
    if (section === 'transactions') renderAllTransactions();
    if (section === 'budgets')      renderBudgets();
    if (section === 'dashboard') {
        renderSummaryCards();
        renderRecentTransactions();
        renderCharts();
    }
}

document.querySelectorAll('.nav-item').forEach(el => {
    el.addEventListener('click', e => {
        e.preventDefault();
        navigateTo(el.dataset.section);
    });
});

document.getElementById('menuBtn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
});
document.getElementById('sidebarClose').addEventListener('click', () => {
    document.getElementById('sidebar').classList.remove('open');
});

document.getElementById('viewAllLink').addEventListener('click', e => {
    e.preventDefault();
    navigateTo('transactions');
});

// ──────────────────────────────────────────────
// LOAD ALL DATA
// ──────────────────────────────────────────────
async function loadAll() {
    try {
        [categories, allTxs, summary] = await Promise.all([
            apiGet('/categories'),
            apiGet('/transactions'),
            apiGet('/summary')
        ]);
        populateCategorySelects();
        renderSummaryCards();
        renderRecentTransactions();
        renderCharts();
    } catch (err) {
        showToast('Cannot connect to server. Is the Java backend running?', 'error');
        console.error(err);
    }
}

// ──────────────────────────────────────────────
// CATEGORY SELECTS
// ──────────────────────────────────────────────
function populateCategorySelects() {
    const selects = ['txCategory', 'filterCategory', 'budgetCategory'];
    selects.forEach(id => {
        const sel = document.getElementById(id);
        const firstOpt = sel.querySelector('option');
        sel.innerHTML = '';
        if (firstOpt) sel.appendChild(firstOpt);
        categories.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.name;
            opt.textContent = c.name;
            sel.appendChild(opt);
        });
    });
}

// ──────────────────────────────────────────────
// FORMAT CURRENCY
// ──────────────────────────────────────────────
function fmt(amount) {
    return '₹' + amount.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
}

// ──────────────────────────────────────────────
// SUMMARY CARDS
// ──────────────────────────────────────────────
function renderSummaryCards() {
    document.getElementById('cardBalance').textContent  = fmt(summary.balance || 0);
    document.getElementById('cardIncome').textContent   = fmt(summary.income  || 0);
    document.getElementById('cardExpense').textContent  = fmt(summary.expenses|| 0);
    const rate = summary.income > 0
        ? Math.round(((summary.income - summary.expenses) / summary.income) * 100)
        : 0;
    document.getElementById('cardSavings').textContent = rate + '%';

    // Set date
    const now = new Date();
    document.getElementById('dashboardDate').textContent =
        now.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

// ──────────────────────────────────────────────
// TRANSACTION ITEM RENDERER
// ──────────────────────────────────────────────
const CATEGORY_ICONS = {
    'Food & Dining': '🍔', 'Transportation': '🚗', 'Shopping': '🛍️',
    'Entertainment': '🎬', 'Healthcare': '🏥', 'Housing & Utilities': '🏠',
    'Education': '📚', 'Travel': '✈️', 'Savings & Investments': '💹',
    'Salary': '💼', 'Freelance': '💻', 'Business': '📊',
    'Gifts': '🎁', 'Other': '💰'
};

function createTxItem(tx) {
    const div = document.createElement('div');
    div.className = 'tx-item';
    div.dataset.id = tx.id;

    const icon = CATEGORY_ICONS[tx.category] || '💰';
    const sign = tx.type === 'income' ? '+' : '-';
    const dateStr = tx.date
        ? new Date(tx.date + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
        : '';

    div.innerHTML = `
        <div class="tx-dot ${tx.type}">${icon}</div>
        <div class="tx-info">
            <div class="tx-desc">${tx.description || '(No description)'}</div>
            <div class="tx-meta">
                <span>${dateStr}</span>
                <span class="tx-cat-badge">${tx.category}</span>
            </div>
        </div>
        <div class="tx-amount ${tx.type}">${sign}${fmt(tx.amount)}</div>
        <div class="tx-actions">
            <button class="icon-btn" title="Edit" onclick="openEditModal('${tx.id}')">✏️</button>
            <button class="icon-btn danger" title="Delete" onclick="deleteTransaction('${tx.id}')">🗑️</button>
        </div>
    `;
    return div;
}

// ──────────────────────────────────────────────
// RECENT TRANSACTIONS
// ──────────────────────────────────────────────
function renderRecentTransactions() {
    const container = document.getElementById('recentTransactionList');
    const empty     = document.getElementById('recentEmpty');
    container.innerHTML = '';
    const recent = allTxs.slice(0, 5);
    if (recent.length === 0) {
        container.appendChild(empty);
        return;
    }
    recent.forEach(tx => container.appendChild(createTxItem(tx)));
}

// ──────────────────────────────────────────────
// ALL TRANSACTIONS WITH FILTER
// ──────────────────────────────────────────────
function renderAllTransactions() {
    const search   = document.getElementById('searchInput').value.toLowerCase();
    const type     = document.getElementById('filterType').value;
    const category = document.getElementById('filterCategory').value;

    let filtered = allTxs.filter(tx => {
        const matchSearch = !search ||
            (tx.description || '').toLowerCase().includes(search) ||
            (tx.category || '').toLowerCase().includes(search);
        const matchType = !type || tx.type === type;
        const matchCat  = !category || tx.category === category;
        return matchSearch && matchType && matchCat;
    });

    const container = document.getElementById('fullTransactionList');
    const empty     = document.getElementById('fullEmpty');
    container.innerHTML = '';
    if (filtered.length === 0) {
        container.appendChild(empty);
        return;
    }
    filtered.forEach(tx => container.appendChild(createTxItem(tx)));
}

['searchInput', 'filterType', 'filterCategory'].forEach(id => {
    document.getElementById(id).addEventListener('input', renderAllTransactions);
});

// ──────────────────────────────────────────────
// CHARTS
// ──────────────────────────────────────────────
Chart.defaults.color = '#8b93b0';
Chart.defaults.font.family = "'Inter', system-ui, sans-serif";

function getCategoryColor(name) {
    const cat = categories.find(c => c.name === name);
    return cat ? cat.color : '#6c63ff';
}

function renderCharts() {
    renderDonut();
    renderBar();
}

function renderDonut() {
    const byCategory = summary.byCategory || {};
    const labels = Object.keys(byCategory);
    const data   = Object.values(byCategory);
    const colors = labels.map(getCategoryColor);

    document.getElementById('donutTotal').textContent = fmt(summary.expenses || 0);

    if (donutChart) donutChart.destroy();

    const ctx = document.getElementById('donutChart').getContext('2d');
    donutChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels,
            datasets: [{
                data: data.length ? data : [1],
                backgroundColor: data.length ? colors : ['rgba(255,255,255,0.05)'],
                borderColor: 'transparent',
                borderWidth: 0,
                hoverOffset: 8,
            }]
        },
        options: {
            cutout: '72%',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: ctx => ` ${ctx.label}: ${fmt(ctx.parsed)}`
                    }
                }
            },
            animation: { animateRotate: true, duration: 900, easing: 'easeOutQuart' }
        }
    });
}

function renderBar() {
    const monthly = (summary.monthly || []).slice(-6);
    const labels  = monthly.map(m => {
        const [y, mo] = m.month.split('-');
        return new Date(y, mo - 1).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
    });

    if (barChart) barChart.destroy();

    const ctx = document.getElementById('barChart').getContext('2d');
    barChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels.length ? labels : ['No data'],
            datasets: [
                {
                    label: 'Income',
                    data: monthly.map(m => m.income),
                    backgroundColor: 'rgba(0,214,143,0.7)',
                    borderRadius: 6,
                    borderSkipped: false,
                },
                {
                    label: 'Expenses',
                    data: monthly.map(m => m.expenses),
                    backgroundColor: 'rgba(255,77,109,0.7)',
                    borderRadius: 6,
                    borderSkipped: false,
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: {
                    position: 'top',
                    labels: { usePointStyle: true, pointStyle: 'circle', padding: 20, font: { size: 12 } }
                },
                tooltip: {
                    callbacks: {
                        label: ctx => ` ${ctx.dataset.label}: ${fmt(ctx.parsed.y)}`
                    }
                }
            },
            scales: {
                x: { grid: { color: 'rgba(255,255,255,0.04)' }, border: { display: false } },
                y: {
                    grid: { color: 'rgba(255,255,255,0.04)' },
                    border: { display: false },
                    ticks: { callback: v => '₹' + v.toLocaleString('en-IN') }
                }
            },
            animation: { duration: 900, easing: 'easeOutQuart' }
        }
    });
}

// ──────────────────────────────────────────────
// BUDGETS
// ──────────────────────────────────────────────
function renderBudgets() {
    const grid  = document.getElementById('budgetsGrid');
    const empty = document.getElementById('budgetsEmpty');
    grid.innerHTML = '';

    const budgets = summary.budgets || [];
    if (budgets.length === 0) {
        grid.appendChild(empty);
        return;
    }

    budgets.forEach(b => {
        const pct  = b.limitAmount > 0 ? Math.min((b.spent / b.limitAmount) * 100, 100) : 0;
        const cls  = pct >= 90 ? 'danger' : pct >= 70 ? 'warning' : 'safe';
        const card = document.createElement('div');
        card.className = 'budget-card';
        const icon = CATEGORY_ICONS[b.category] || '💰';
        card.innerHTML = `
            <div class="budget-card-header">
                <div class="budget-cat">${icon} ${b.category}</div>
                <button class="budget-delete-btn" onclick="deleteBudget('${b.category}')">✕</button>
            </div>
            <div class="budget-amounts">Spent: <span>${fmt(b.spent)}</span> of <span>${fmt(b.limitAmount)}</span></div>
            <div class="progress-bar-bg"><div class="progress-bar-fill ${cls}" style="width:${pct}%"></div></div>
            <div class="budget-pct">${pct.toFixed(0)}% used</div>
        `;
        grid.appendChild(card);
    });
}

// ──────────────────────────────────────────────
// TRANSACTION MODAL
// ──────────────────────────────────────────────
function openAddModal() {
    editingId = null;
    document.getElementById('modalTitle').textContent = 'Add Transaction';
    document.getElementById('modalSave').textContent  = 'Save Transaction';
    document.getElementById('transactionForm').reset();
    document.getElementById('txId').value   = '';
    document.getElementById('txDate').value = new Date().toISOString().split('T')[0];
    setActiveType('expense');
    document.getElementById('transactionModal').classList.add('open');
}

function openEditModal(id) {
    const tx = allTxs.find(t => t.id === id);
    if (!tx) return;
    editingId = id;
    document.getElementById('modalTitle').textContent = 'Edit Transaction';
    document.getElementById('modalSave').textContent  = 'Update Transaction';
    document.getElementById('txId').value          = tx.id;
    document.getElementById('txAmount').value      = tx.amount;
    document.getElementById('txCategory').value   = tx.category;
    document.getElementById('txDescription').value = tx.description || '';
    document.getElementById('txDate').value        = tx.date || '';
    setActiveType(tx.type);
    document.getElementById('transactionModal').classList.add('open');
}

function closeModal() {
    document.getElementById('transactionModal').classList.remove('open');
}

function setActiveType(type) {
    document.getElementById('txType').value = type;
    document.getElementById('btnExpense').classList.toggle('active', type === 'expense');
    document.getElementById('btnIncome').classList.toggle('active',  type === 'income');
}

document.getElementById('btnExpense').addEventListener('click', () => setActiveType('expense'));
document.getElementById('btnIncome').addEventListener('click',  () => setActiveType('income'));
document.getElementById('addTransactionBtn').addEventListener('click', openAddModal);
document.getElementById('modalClose').addEventListener('click',   closeModal);
document.getElementById('modalCancel').addEventListener('click',  closeModal);
document.getElementById('transactionModal').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeModal();
});

document.getElementById('transactionForm').addEventListener('submit', async e => {
    e.preventDefault();
    const body = {
        amount:      parseFloat(document.getElementById('txAmount').value),
        type:        document.getElementById('txType').value,
        category:    document.getElementById('txCategory').value,
        description: document.getElementById('txDescription').value,
        date:        document.getElementById('txDate').value
    };
    try {
        if (editingId) {
            await apiPut(`/transactions/${editingId}`, body);
            showToast('Transaction updated!');
        } else {
            await apiPost('/transactions', body);
            showToast('Transaction added!');
        }
        closeModal();
        await loadAll();
        // Re-render the active section
        const activeSection = document.querySelector('.section.active').id.replace('section-', '');
        if (activeSection === 'transactions') renderAllTransactions();
        if (activeSection === 'budgets') renderBudgets();
    } catch (err) {
        showToast('Failed to save transaction.', 'error');
        console.error(err);
    }
});

// ──────────────────────────────────────────────
// DELETE TRANSACTION
// ──────────────────────────────────────────────
async function deleteTransaction(id) {
    if (!confirm('Delete this transaction?')) return;
    try {
        await apiDelete(`/transactions/${id}`);
        showToast('Transaction deleted.');
        await loadAll();
        const activeSection = document.querySelector('.section.active').id.replace('section-', '');
        if (activeSection === 'transactions') renderAllTransactions();
        if (activeSection === 'budgets') renderBudgets();
    } catch (err) {
        showToast('Failed to delete.', 'error');
    }
}

// ──────────────────────────────────────────────
// BUDGET MODAL
// ──────────────────────────────────────────────
document.getElementById('addBudgetBtn').addEventListener('click', () => {
    document.getElementById('budgetForm').reset();
    document.getElementById('budgetModal').classList.add('open');
});
function closeBudgetModal() { document.getElementById('budgetModal').classList.remove('open'); }
document.getElementById('budgetModalClose').addEventListener('click', closeBudgetModal);
document.getElementById('budgetModalCancel').addEventListener('click', closeBudgetModal);
document.getElementById('budgetModal').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeBudgetModal();
});

document.getElementById('budgetForm').addEventListener('submit', async e => {
    e.preventDefault();
    const body = {
        category:    document.getElementById('budgetCategory').value,
        limitAmount: parseFloat(document.getElementById('budgetLimit').value)
    };
    try {
        await apiPost('/budgets', body);
        showToast('Budget saved!');
        closeBudgetModal();
        await loadAll();
        renderBudgets();
    } catch (err) {
        showToast('Failed to save budget.', 'error');
    }
});

async function deleteBudget(category) {
    if (!confirm(`Delete budget for "${category}"?`)) return;
    try {
        await apiDelete(`/budgets/${encodeURIComponent(category)}`);
        showToast('Budget deleted.');
        await loadAll();
        renderBudgets();
    } catch (err) {
        showToast('Failed to delete budget.', 'error');
    }
}

// ──────────────────────────────────────────────
// INIT
// ──────────────────────────────────────────────
loadAll();
