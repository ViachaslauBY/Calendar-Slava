// --- НАСТРОЙКИ И ГРАНИЦЫ ---
const START_MONTH = 11; // Декабрь 2026
const START_YEAR = 2026;
const END_MONTH = 11;   // Декабрь 2027
const END_YEAR = 2027;

const monthNames = [
    'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
];

// --- СОСТОЯНИЕ ---
let currentMonth = START_MONTH;
let currentYear = START_YEAR;

let selectedDates = JSON.parse(localStorage.getItem('selectedCalendarDates')) || [];
let earningsData = JSON.parse(localStorage.getItem('earningsData')) || {};

// --- DOM ---
const monthYearEl = document.getElementById('monthYear');
const calendarDaysEl = document.getElementById('calendarDays');
const prevBtn = document.getElementById('prevMonth');
const nextBtn = document.getElementById('nextMonth');
const entriesListEl = document.getElementById('entriesList');
const totalAmountEl = document.getElementById('totalAmount');

// --- ФУНКЦИИ ---

function saveData() {
    localStorage.setItem('selectedCalendarDates', JSON.stringify(selectedDates));
    localStorage.setItem('earningsData', JSON.stringify(earningsData));
}

function formatDateKey(year, month, day) {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function formatShortDate(dateKey) {
    const [year, month, day] = dateKey.split('-');
    return `${day}.${month}.${year}`;
}

function renderCalendar() {
    monthYearEl.textContent = `${monthNames[currentMonth]} ${currentYear} г.`;
    calendarDaysEl.innerHTML = '';

    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    let firstDay = new Date(currentYear, currentMonth, 1).getDay();
    if (firstDay === 0) firstDay = 6;
    else firstDay -= 1;

    // 1. Пустые ячейки до начала месяца
    for (let i = 0; i < firstDay; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.classList.add('day-cell', 'empty');
        calendarDaysEl.appendChild(emptyCell);
    }

    // 2. Дни текущего месяца
    for (let day = 1; day <= daysInMonth; day++) {
        const dayCell = document.createElement('div');
        dayCell.classList.add('day-cell');
        dayCell.textContent = day;

        const dateKey = formatDateKey(currentYear, currentMonth, day);
        if (selectedDates.includes(dateKey)) {
            dayCell.classList.add('selected');
        }

        dayCell.addEventListener('click', () => {
            if (selectedDates.includes(dateKey)) {
                selectedDates = selectedDates.filter(d => d !== dateKey);
                delete earningsData[dateKey];
                dayCell.classList.remove('selected');
            } else {
                selectedDates.push(dateKey);
                if (earningsData[dateKey] === undefined) {
                    earningsData[dateKey] = 0;
                }
                dayCell.classList.add('selected');
            }
            saveData();
            renderEntries();
        });

        calendarDaysEl.appendChild(dayCell);
    }

    // 3. Дни следующего месяца — заполняем до 42 ячеек (6 строк)
    const totalCells = firstDay + daysInMonth;
    const remainingCells = 42 - totalCells;
    const nextMonth = currentMonth === 11 ? 0 : currentMonth + 1;
    const nextYear = currentMonth === 11 ? currentYear + 1 : currentYear;

    for (let i = 1; i <= remainingCells; i++) {
        const dayCell = document.createElement('div');
        dayCell.classList.add('day-cell', 'other-month');
        dayCell.textContent = i;
        calendarDaysEl.appendChild(dayCell);
    }

    // Кнопки навигации
    prevBtn.disabled = (currentYear === START_YEAR && currentMonth === START_MONTH);
    nextBtn.disabled = (currentYear === END_YEAR && currentMonth === END_MONTH);
}

function renderEntries() {
    entriesListEl.innerHTML = '';

    const currentMonthDates = selectedDates.filter(dateKey => {
        const [year, month] = dateKey.split('-').map(Number);
        return year === currentYear && month - 1 === currentMonth;
    }).sort(); // сортируем по дате

    if (currentMonthDates.length === 0) {
        entriesListEl.innerHTML = '<div class="empty-state">Выберите дату, чтобы добавить запись</div>';
        totalAmountEl.textContent = '0 ₽';
        return;
    }

    let total = 0;

    currentMonthDates.forEach(dateKey => {
        const entry = document.createElement('div');
        entry.classList.add('entry-item');

        const dateLabel = document.createElement('div');
        dateLabel.classList.add('entry-date');
        dateLabel.textContent = formatShortDate(dateKey);

        const input = document.createElement('input');
        input.type = 'number';
        input.classList.add('entry-input');
        input.placeholder = 'Сумма';
        input.value = earningsData[dateKey] || '';

        input.addEventListener('input', (e) => {
            const value = parseFloat(e.target.value) || 0;
            earningsData[dateKey] = value;
            saveData();
            updateTotal();
        });

        const deleteBtn = document.createElement('button');
        deleteBtn.classList.add('delete-btn');
        deleteBtn.innerHTML = '✕';
        deleteBtn.title = 'Удалить';
        deleteBtn.addEventListener('click', () => {
            selectedDates = selectedDates.filter(d => d !== dateKey);
            delete earningsData[dateKey];
            saveData();
            renderCalendar();
            renderEntries();
        });

        entry.appendChild(dateLabel);
        entry.appendChild(input);
        entry.appendChild(deleteBtn);
        entriesListEl.appendChild(entry);

        total += earningsData[dateKey] || 0;
    });

    totalAmountEl.textContent = `${total.toLocaleString('ru-RU')} ₽`;
}

function updateTotal() {
    const currentMonthDates = selectedDates.filter(dateKey => {
        const [year, month] = dateKey.split('-').map(Number);
        return year === currentYear && month - 1 === currentMonth;
    });

    let total = 0;
    currentMonthDates.forEach(dateKey => {
        total += earningsData[dateKey] || 0;
    });

    totalAmountEl.textContent = `${total.toLocaleString('ru-RU')} ₽`;
}

// --- СОБЫТИЯ ---
prevBtn.addEventListener('click', () => {
    if (currentMonth === 0) {
        currentMonth = 11;
        currentYear--;
    } else {
        currentMonth--;
    }
    renderCalendar();
    renderEntries();
});

nextBtn.addEventListener('click', () => {
    if (currentMonth === 11) {
        currentMonth = 0;
        currentYear++;
    } else {
        currentMonth++;
    }
    renderCalendar();
    renderEntries();
});

// --- СТАРТ ---
renderCalendar();
renderEntries();