// --- НАСТРОЙКИ ---
const START_YEAR = 2026;       // фиксированный минимум (ноябрь 2026)
const START_MONTH = 10;        // ноябрь (0 = январь, 10 = ноябрь)

// Стартовый месяц — текущий реальный
const NOW = new Date();
let currentMonth = NOW.getMonth();
let currentYear = NOW.getFullYear();

// Если текущий месяц раньше ноября 2026 — начинаем с ноября
if (currentYear < START_YEAR || (currentYear === START_YEAR && currentMonth < START_MONTH)) {
  currentMonth = START_MONTH;
  currentYear = START_YEAR;
}
const END_MONTH = 11;
const END_YEAR = 2040;

const MONTHLY_GOAL = 4000; // Цель на месяц (фиксированная)

const monthNamesGenitive = [
  'Января', 'Февраля', 'Марта', 'Апреля', 'Мая', 'Июня',
  'Июля', 'Августа', 'Сентября', 'Октября', 'Ноября', 'Декабря'
];

// --- СМЕНЫ ---
const ARSEN_BASE_DATE = new Date(2026, 10, 28);
const ADEQUATE_BASE_DATE = new Date(2026, 10, 30);
const CYCLE_LENGTH = 4;
const WORK_DAYS = 2;

function isArsenShift(year, month, day) {
  const diff = Math.floor((new Date(year, month, day).getTime() - ARSEN_BASE_DATE.getTime()) / 86400000);
  return (((diff % CYCLE_LENGTH) + CYCLE_LENGTH) % CYCLE_LENGTH) < WORK_DAYS;
}

function isAdequateShift(year, month, day) {
  const diff = Math.floor((new Date(year, month, day).getTime() - ADEQUATE_BASE_DATE.getTime()) / 86400000);
  return (((diff % CYCLE_LENGTH) + CYCLE_LENGTH) % CYCLE_LENGTH) < WORK_DAYS;
}

// --- СОСТОЯНИЕ ---
let currentMode = 'earnings';
let currentTheme = localStorage.getItem('slava_theme') || 'cream';

let earningsDates = JSON.parse(localStorage.getItem('slava_earningsDates')) || [];
let earningsData = JSON.parse(localStorage.getItem('slava_earningsData')) || {};

let penaltyDates = JSON.parse(localStorage.getItem('slava_penaltyDates')) || [];
let penaltyData = JSON.parse(localStorage.getItem('slava_penaltyData')) || {};

let vacationDates = JSON.parse(localStorage.getItem('slava_vacationDates')) || [];

let showArsen = JSON.parse(localStorage.getItem('slava_showArsen')) || false;
let showAdequate = JSON.parse(localStorage.getItem('slava_showAdequate')) || false;

// --- DOM ---
const monthYearEl = document.getElementById('monthYear');
const monthYearChartsEl = document.getElementById('monthYearCharts');
const calendarDaysEl = document.getElementById('calendarDays');
const prevBtn = document.getElementById('prevMonth');
const nextBtn = document.getElementById('nextMonth');
const prevBtnCharts = document.getElementById('prevMonthCharts');
const nextBtnCharts = document.getElementById('nextMonthCharts');
const themeToggleBtn = document.getElementById('themeToggle');
const themeToggleChartsBtn = document.getElementById('themeToggleCharts');
const themeIcon = document.querySelector('#themeToggle .theme-icon');
const themeIconCharts = document.querySelector('#themeToggleCharts .theme-icon');

const earningsListEl = document.getElementById('earningsList');
const penaltiesListEl = document.getElementById('penaltiesList');
const totalEarningsEl = document.getElementById('totalEarnings');
const totalPenaltiesEl = document.getElementById('totalPenalties');
const totalAmountEl = document.getElementById('totalAmount');

const legendArsen = document.getElementById('legendArsen');
const legendAdequate = document.getElementById('legendAdequate');
const modeBtns = document.querySelectorAll('.mode-btn');

// DOM для экрана графиков
const statEarningsEl = document.getElementById('statEarnings');
const statPenaltiesEl = document.getElementById('statPenalties');
const statWorkDaysEl = document.getElementById('statWorkDays');
const statVacationDaysEl = document.getElementById('statVacationDays');
const statAvgPerDayEl = document.getElementById('statAvgPerDay');
const goalAmountEl = document.getElementById('goalAmount');
const progressFillEl = document.getElementById('progressFill');
const progressTextEl = document.getElementById('progressText');
const progressRemainingEl = document.getElementById('progressRemaining');

// --- ФУНКЦИИ ---
function saveData() {
  localStorage.setItem('slava_earningsDates', JSON.stringify(earningsDates));
  localStorage.setItem('slava_earningsData', JSON.stringify(earningsData));
  localStorage.setItem('slava_penaltyDates', JSON.stringify(penaltyDates));
  localStorage.setItem('slava_penaltyData', JSON.stringify(penaltyData));
  localStorage.setItem('slava_vacationDates', JSON.stringify(vacationDates));
  localStorage.setItem('slava_showArsen', JSON.stringify(showArsen));
  localStorage.setItem('slava_showAdequate', JSON.stringify(showAdequate));
  localStorage.setItem('slava_theme', currentTheme);
}

function applyTheme() {
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  
  if (currentTheme === 'dark') {
    document.body.classList.add('dark-theme');
    themeIcon.textContent = '☀️';
    themeIconCharts.textContent = '☀️';
    if (themeColorMeta) themeColorMeta.setAttribute('content', '#0a0a0a');
  } else {
    document.body.classList.remove('dark-theme');
    themeIcon.textContent = '🌙';
    themeIconCharts.textContent = '🌙';
    if (themeColorMeta) themeColorMeta.setAttribute('content', '#F5F0E8');
  }
}

function formatDateKey(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function formatShortDate(dateKey) {
  const [year, month, day] = dateKey.split('-');
  return `${day}.${month}.${year}`;
}

function filterByCurrentMonth(arr) {
  return arr.filter(dk => {
    const [y, m] = dk.split('-').map(Number);
    return y === currentYear && m - 1 === currentMonth;
  });
}

function handleDayClick(dateKey) {
  const isEarning = earningsDates.includes(dateKey);
  const isPenalty = penaltyDates.includes(dateKey);
  const isVacation = vacationDates.includes(dateKey);

  if (currentMode === 'earnings') {
    if (isVacation) return;
    if (isEarning) {
      earningsDates = earningsDates.filter(d => d !== dateKey);
      delete earningsData[dateKey];
    } else {
      earningsDates.push(dateKey);
      if (earningsData[dateKey] === undefined) earningsData[dateKey] = 0;
    }
  } else if (currentMode === 'penalties') {
    if (isPenalty) {
      penaltyDates = penaltyDates.filter(d => d !== dateKey);
      delete penaltyData[dateKey];
    } else {
      penaltyDates.push(dateKey);
      if (penaltyData[dateKey] === undefined) penaltyData[dateKey] = 0;
    }
  } else if (currentMode === 'vacation') {
    if (isEarning) return;
    if (isVacation) {
      vacationDates = vacationDates.filter(d => d !== dateKey);
    } else {
      vacationDates.push(dateKey);
    }
  }

  saveData();
  renderCalendar();
  renderEntries();
  renderCharts(); // Обновляем графики если открыты
}

function renderCalendar() {
  monthYearEl.textContent = `${monthNamesGenitive[currentMonth]} ${currentYear} г.`;
  calendarDaysEl.innerHTML = '';

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  let firstDay = new Date(currentYear, currentMonth, 1).getDay();
  if (firstDay === 0) firstDay = 6;
  else firstDay -= 1;

  for (let i = 0; i < firstDay; i++) {
    const cell = document.createElement('div');
    cell.classList.add('day-cell', 'empty');
    calendarDaysEl.appendChild(cell);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const cell = document.createElement('div');
    cell.classList.add('day-cell');
    cell.textContent = day;

    const dateKey = formatDateKey(currentYear, currentMonth, day);

    if (showArsen && isArsenShift(currentYear, currentMonth, day)) cell.classList.add('arsen-shift');
    if (showAdequate && isAdequateShift(currentYear, currentMonth, day)) cell.classList.add('adequate-shift');
    if (earningsDates.includes(dateKey)) cell.classList.add('selected');
    if (vacationDates.includes(dateKey)) cell.classList.add('vacation');

    cell.addEventListener('click', () => handleDayClick(dateKey));
    calendarDaysEl.appendChild(cell);
  }

  const totalCells = firstDay + daysInMonth;
  const remaining = 42 - totalCells;
  for (let i = 1; i <= remaining; i++) {
    const cell = document.createElement('div');
    cell.classList.add('day-cell', 'other-month');
    cell.textContent = i;
    calendarDaysEl.appendChild(cell);
  }

  prevBtn.disabled = (currentYear === START_YEAR && currentMonth === START_MONTH);
  nextBtn.disabled = (currentYear === END_YEAR && currentMonth === END_MONTH);
  prevBtnCharts.disabled = prevBtn.disabled;
  nextBtnCharts.disabled = nextBtn.disabled;
}

function renderEntries() {
  const currentEarnings = filterByCurrentMonth(earningsDates).sort();

  if (currentEarnings.length === 0) {
    earningsListEl.innerHTML = '<div class="empty-state">Пусто</div>';
  } else {
    earningsListEl.innerHTML = '';
    currentEarnings.forEach(dateKey => {
      const item = document.createElement('div');
      item.className = 'entry-item';
      item.innerHTML = `
        <div class="entry-header">
          <span class="entry-date">${formatShortDate(dateKey)}</span>
          <button class="entry-delete" data-key="${dateKey}" data-type="earning">✕</button>
        </div>
        <input type="number" class="entry-input" placeholder="Сумма" value="${earningsData[dateKey] || ''}">
      `;
      earningsListEl.appendChild(item);
    });
  }

  const currentPenalties = filterByCurrentMonth(penaltyDates).sort();

  if (currentPenalties.length === 0) {
    penaltiesListEl.innerHTML = '<div class="empty-state">Пусто</div>';
  } else {
    penaltiesListEl.innerHTML = '';
    currentPenalties.forEach(dateKey => {
      const item = document.createElement('div');
      item.className = 'entry-item';
      item.innerHTML = `
        <div class="entry-header">
          <span class="entry-date">${formatShortDate(dateKey)}</span>
          <button class="entry-delete" data-key="${dateKey}" data-type="penalty">✕</button>
        </div>
        <input type="number" class="entry-input" placeholder="Сумма" value="${penaltyData[dateKey] || ''}">
      `;
      penaltiesListEl.appendChild(item);
    });
  }

  earningsListEl.querySelectorAll('.entry-input').forEach(input => {
    input.addEventListener('input', (e) => {
      const key = e.target.closest('.entry-item').querySelector('.entry-delete').dataset.key;
      earningsData[key] = parseFloat(e.target.value) || 0;
      saveData();
      updateTotal();
      renderCharts();
    });
  });

  penaltiesListEl.querySelectorAll('.entry-input').forEach(input => {
    input.addEventListener('input', (e) => {
      const key = e.target.closest('.entry-item').querySelector('.entry-delete').dataset.key;
      penaltyData[key] = parseFloat(e.target.value) || 0;
      saveData();
      updateTotal();
      renderCharts();
    });
  });

  document.querySelectorAll('.entry-delete').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const key = e.target.dataset.key;
      const type = e.target.dataset.type;
      if (type === 'earning') {
        earningsDates = earningsDates.filter(d => d !== key);
        delete earningsData[key];
      } else {
        penaltyDates = penaltyDates.filter(d => d !== key);
        delete penaltyData[key];
      }
      saveData();
      renderCalendar();
      renderEntries();
      renderCharts();
    });
  });

  updateTotal();
}

function updateTotal() {
  const monthEarnings = filterByCurrentMonth(earningsDates);
  const monthPenalties = filterByCurrentMonth(penaltyDates);

  let totalEarnings = 0;
  monthEarnings.forEach(dk => { totalEarnings += earningsData[dk] || 0; });

  let totalPenalties = 0;
  monthPenalties.forEach(dk => { totalPenalties += penaltyData[dk] || 0; });

  const total = totalEarnings - totalPenalties;

  totalEarningsEl.textContent = `${totalEarnings.toLocaleString('ru-RU')} Br`;
  totalPenaltiesEl.textContent = `−${totalPenalties.toLocaleString('ru-RU')} Br`;
  totalAmountEl.textContent = `${total.toLocaleString('ru-RU')} Br`;
}

function updateLegends() {
  legendArsen.classList.toggle('disabled', !showArsen);
  legendAdequate.classList.toggle('disabled', !showAdequate);
}

function setMode(mode) {
  currentMode = mode;
  modeBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });
}

// --- НОВОЕ: Переключение экранов ---
function switchScreen(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(screenId).classList.add('active');
  
  document.querySelectorAll('.switch-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.screen === screenId);
  });

  if (screenId === 'screenCharts') {
    renderCharts();
  }
}

document.querySelectorAll('.switch-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    if (!btn.classList.contains('active')) {
      switchScreen(btn.dataset.screen);
    }
  });
});

// --- НОВОЕ: Рендер экрана графиков ---
function renderCharts() {
  monthYearChartsEl.textContent = `${monthNamesGenitive[currentMonth]} ${currentYear} г.`;

  const monthEarnings = filterByCurrentMonth(earningsDates);
  const monthPenalties = filterByCurrentMonth(penaltyDates);
  const monthVacation = filterByCurrentMonth(vacationDates);

  let totalEarnings = 0;
  monthEarnings.forEach(dk => { totalEarnings += earningsData[dk] || 0; });

  let totalPenalties = 0;
  monthPenalties.forEach(dk => { totalPenalties += penaltyData[dk] || 0; });

  const workDays = monthEarnings.length;
  const vacationDays = monthVacation.length;
  const avgPerDay = workDays > 0 ? Math.round(totalEarnings / workDays) : 0;

  statEarningsEl.textContent = `${totalEarnings.toLocaleString('ru-RU')} Br`;
  statPenaltiesEl.textContent = `${totalPenalties.toLocaleString('ru-RU')} Br`;
  statWorkDaysEl.textContent = `${workDays} ${getDaysWord(workDays)}`;
  statVacationDaysEl.textContent = `${vacationDays} ${getDaysWord(vacationDays)}`;
  statAvgPerDayEl.textContent = `${avgPerDay.toLocaleString('ru-RU')} Br/день`;

    // Прогресс-бар (учитываем штрафы!)
  const netEarnings = totalEarnings - totalPenalties;  // итого за вычетом штрафов
  const progress = Math.min((netEarnings / MONTHLY_GOAL) * 100, 100);
  const remaining = Math.max(MONTHLY_GOAL - netEarnings, 0);

  progressFillEl.style.width = `${progress}%`;
  
  // Убираем все классы цветов
  progressFillEl.classList.remove('low', 'mid', 'high', 'done');
  
  // Добавляем нужный класс
  if (netEarnings >= MONTHLY_GOAL) {
    progressFillEl.classList.add('done');
  } else if (progress >= 80) {
    progressFillEl.classList.add('high');
  } else if (progress >= 50) {
    progressFillEl.classList.add('mid');
  } else {
    progressFillEl.classList.add('low');
  }

  progressTextEl.textContent = `${netEarnings.toLocaleString('ru-RU')} / ${MONTHLY_GOAL.toLocaleString('ru-RU')} Br (${Math.round(progress)}%)`;
  progressRemainingEl.textContent = netEarnings >= MONTHLY_GOAL 
    ? '🏆 Цель достигнута!' 
    : `Осталось: ${remaining.toLocaleString('ru-RU')} Br`;
}

function getDaysWord(n) {
  const lastTwo = n % 100;
  const lastOne = n % 10;
  
  if (lastTwo >= 11 && lastTwo <= 19) return 'дней';
  if (lastOne === 1) return 'день';
  if (lastOne >= 2 && lastOne <= 4) return 'дня';
  return 'дней';
}

// --- СОБЫТИЯ ---
function changeMonth(delta) {
  currentMonth += delta;
  if (currentMonth > 11) {
    currentMonth = 0;
    currentYear++;
  } else if (currentMonth < 0) {
    currentMonth = 11;
    currentYear--;
  }
  renderCalendar();
  renderEntries();
  renderCharts();
}

prevBtn.addEventListener('click', () => changeMonth(-1));
nextBtn.addEventListener('click', () => changeMonth(1));
prevBtnCharts.addEventListener('click', () => changeMonth(-1));
nextBtnCharts.addEventListener('click', () => changeMonth(1));

themeToggleBtn.addEventListener('click', () => {
  currentTheme = currentTheme === 'cream' ? 'dark' : 'cream';
  applyTheme();
  saveData();
});

themeToggleChartsBtn.addEventListener('click', () => {
  currentTheme = currentTheme === 'cream' ? 'dark' : 'cream';
  applyTheme();
  saveData();
});

modeBtns.forEach(btn => {
  btn.addEventListener('click', () => setMode(btn.dataset.mode));
});

legendArsen.addEventListener('click', () => {
  showArsen = !showArsen;
  saveData();
  updateLegends();
  renderCalendar();
});

legendAdequate.addEventListener('click', () => {
  showAdequate = !showAdequate;
  saveData();
  updateLegends();
  renderCalendar();
});

// --- СТАРТ ---
applyTheme();
setMode('earnings');
renderCalendar();
renderEntries();
updateLegends();