const currencies = [
    { code: 'USD', name: 'US Dollar', flag: 'US' },
    { code: 'EUR', name: 'Euro', flag: 'EU' },
    { code: 'UAH', name: 'Ukrainian Hryvnia', flag: 'UA' },
    { code: 'GBP', name: 'British Pound', flag: 'GB' },
    { code: 'PLN', name: 'Polish Zloty', flag: 'PL' },
    { code: 'CHF', name: 'Swiss Franc', flag: 'CH' },
    { code: 'JPY', name: 'Japanese Yen', flag: 'JP' },
    { code: 'TRY', name: 'Turkish Lira', flag: 'TR' }
];

let state = { from: 'USD', to: 'UAH', history: [], activeTarget: null };
let trendChart;

// МОДАЛКА
function openModal(target) {
    state.activeTarget = target;
    document.getElementById('currencyModal').style.display = 'flex';
    renderList(currencies);
}

function closeModal() { document.getElementById('currencyModal').style.display = 'none'; }

function renderList(data) {
    const list = document.getElementById('modalList');
    list.innerHTML = data.map(curr => `
        <div class="currency-item" onclick="selectCurrency('${curr.code}')">
            <div class="flag-area">${curr.flag}</div>
            <div class="info-area">
                <span class="code">${curr.code}</span>
                <span class="name">${curr.name}</span>
            </div>
        </div>
    `).join('');
}

function selectCurrency(code) {
    state[state.activeTarget] = code;
    const curr = currencies.find(c => c.code === code);
    document.getElementById(`flag-${state.activeTarget}`).innerText = curr.flag;
    document.getElementById(`code-${state.activeTarget}`).innerText = curr.code;
    document.getElementById(`name-${state.activeTarget}`).innerText = curr.name;
    closeModal();
    updateRate();
}

// ПЕРЕМИКАННЯ (SWAP) - ТЕПЕР ПРАЦЮЄ
document.getElementById('swap-btn').onclick = () => {
    const oldFrom = state.from;
    const oldTo = state.to;

    state.activeTarget = 'from';
    selectCurrency(oldTo);
    state.activeTarget = 'to';
    selectCurrency(oldFrom);
};

// ОБМІН ТА ІСТОРІЯ
async function updateRate() {
    const amount = document.getElementById('worth-first').value;
    if (amount < 0) return;

    try {
        const res = await fetch(`https://v6.exchangerate-api.com/v6/92db8a495ed27a292e5fcb01/latest/${state.from}`);
        const data = await res.json();
        const rate = data.conversion_rates[state.to];
        const result = (amount * rate).toFixed(2);

        document.getElementById('worth-second').value = result;
        document.getElementById('exchange-rate').innerText = `1 ${state.from} = ${rate.toFixed(4)} ${state.to}`;
        document.getElementById('chart-pair-label').innerText = `${state.from}/${state.to}`;

        addHistory(amount, state.from, result, state.to);
        drawChart(rate);
    } catch (e) { console.error("API Error"); }
}

function addHistory(amt, f, res, t) {
    const entry = { text: `${amt} ${f} → ${res} ${t}`, time: new Date().toLocaleTimeString() };
    // Уникаємо дублікатів
    if (state.history.length > 0 && state.history[0].text === entry.text) return;

    state.history.unshift(entry);
    if(state.history.length > 6) state.history.pop();

    document.getElementById('history-list').innerHTML = state.history.map(h => `
        <div class="history-item"><span>${h.text}</span><small>${h.time}</small></div>
    `).join('');
}

function clearHistory() {
    state.history = [];
    document.getElementById('history-list').innerHTML = '';
}

// ГРАФІК (Interactivity)
function drawChart(baseRate) {
    const ctx = document.getElementById('trendChart').getContext('2d');
    const labels = ['Feb 20', 'Feb 25', 'Mar 1', 'Mar 5', 'Mar 8'];
    const points = labels.map(() => baseRate * (0.98 + Math.random() * 0.04));

    if (trendChart) trendChart.destroy();
    trendChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                data: points, borderColor: '#0ea5e9',
                backgroundColor: 'rgba(14, 165, 233, 0.1)', fill: true, tension: 0.4
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: { enabled: true, mode: 'index', intersect: false }
            },
            scales: { x: { display: true }, y: { display: false } }
        }
    });
}

// ПОШУК
document.getElementById('currencySearch').oninput = (e) => {
    const term = e.target.value.toUpperCase();
    renderList(currencies.filter(c => c.code.includes(term) || c.name.toUpperCase().includes(term)));
};

document.getElementById('worth-first').oninput = updateRate;
updateRate();