const DEFAULT_ACCOUNTS = [
  { no: 1, patternType: 'diagonal-down', bgColor: '#f1f5f9', fgColor: '#1e293b' },
  { no: 2, patternType: 'grid', bgColor: '#e2e8f0', fgColor: '#0f172a' },
  { no: 3, patternType: 'dots', bgColor: '#f8fafc', fgColor: '#334155' },
  { no: 4, patternType: 'horizontal', bgColor: '#f1f5f9', fgColor: '#475569' },
  { no: 5, patternType: 'vertical', bgColor: '#e2e8f0', fgColor: '#1e293b' },
  { no: 6, patternType: 'cross-diagonal', bgColor: '#f8fafc', fgColor: '#0f172a' },
  { no: 7, patternType: 'checkerboard', bgColor: '#f1f5f9', fgColor: '#334155' },
  { no: 8, patternType: 'zigzag', bgColor: '#e2e8f0', fgColor: '#1e293b' },
  { no: 9, patternType: 'reverse-diagonal', bgColor: '#f8fafc', fgColor: '#475569' },
  { no: 10, patternType: 'dense-dots', bgColor: '#f1f5f9', fgColor: '#0f172a' },
  { no: 11, patternType: 'bricks', bgColor: '#e2e8f0', fgColor: '#334155' },
  { no: 12, patternType: 'waves', bgColor: '#f8fafc', fgColor: '#1e293b' },
  { no: 13, patternType: 'cross', bgColor: '#f1f5f9', fgColor: '#475569' },
  { no: 14, patternType: 'scales', bgColor: '#e2e8f0', fgColor: '#0f172a' },
  { no: 15, patternType: 'double-diagonal', bgColor: '#f8fafc', fgColor: '#334155' },
  { no: 16, patternType: 'hexagons', bgColor: '#f1f5f9', fgColor: '#1e293b' },
  { no: 17, patternType: 'herringbone', bgColor: '#e2e8f0', fgColor: '#475569' },
  { no: 18, patternType: 'plaid', bgColor: '#f8fafc', fgColor: '#0f172a' }
];

const STORAGE_KEYS = {
  LEDGER: 'household_ledger_rows_v2',
  ACCOUNTS: 'household_accounts_v2',
  SETTINGS: 'household_settings_v2',
  PARKING: 'household_parking_data_v1'
};

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

let state = {
  accounts: [],
  rows: [],
  selectedYear: 2026,
  selectedMonth: 10, // 1~12 or 0 for 연간전체
  viewMode: 'split', // 'split' or 'cards'
  briefCompareMode: 'prev', // 'prev' (전월 대비) or 'avg3' (최근 3개월 평균 대비)
  settings: {
    cardStartDay: 3, // 매월 3일
    cardEndDay: 2 // 익월 2일
  },
  ledgerFilter: {
    year: 'ALL',
    account: 'ALL',
    search: '',
    startDate: '',
    endDate: '',
    month: 'ALL',
    limitCount: 100
  },
  parking: null,
  parkingFilter: {
    month: 'ALL',
    type: 'ALL',
    account: 'ALL',
    search: ''
  }
};

let donutChartInstance = null;
const patternCache = new Map();

function formatNumber(num) {
  if (num === null || num === undefined || isNaN(num)) return '0';
  return Math.round(Number(num)).toLocaleString('ko-KR');
}

function getYearFromDate(dateStr) {
  if (!dateStr) return 2026;
  const parts = String(dateStr).split('-');
  const y = parseInt(parts[0], 10);
  return isNaN(y) ? 2026 : y;
}

function getMonthFromDate(dateStr) {
  if (!dateStr) return 1;
  const parts = String(dateStr).split('-');
  if (parts.length >= 2) {
    const m = parseInt(parts[1], 10);
    if (m >= 1 && m <= 12) return m;
  }
  return 1;
}

function getWeekdaySubtext(dateStr) {
  if (!dateStr) return '';
  const parts = String(dateStr).split('-');
  if (parts.length !== 3) return '';
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  const d = parseInt(parts[2], 10);
  const dt = new Date(y, m - 1, d);
  if (isNaN(dt.getTime())) return '';
  const mm = String(m).padStart(2, '0');
  const dd = String(d).padStart(2, '0');
  return `${mm}-${dd}(${WEEKDAYS[dt.getDay()]})`;
}

function showToast(msg) {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 2800);
}

/* ========================================================
   [신규 기능] MS 엑셀 스타일 패턴 무늬 캔버스 생성기
   ======================================================== */
function getExcelPatternCanvas(type, fgColor = '#1e293b', bgColor = '#f8fafc', size = 16) {
  const key = `${type}_${fgColor}_${bgColor}_${size}`;
  if (patternCache.has(key)) {
    return patternCache.get(key);
  }

  const pCanvas = document.createElement('canvas');
  pCanvas.width = size;
  pCanvas.height = size;
  const pCtx = pCanvas.getContext('2d');

  pCtx.fillStyle = bgColor;
  pCtx.fillRect(0, 0, size, size);

  pCtx.strokeStyle = fgColor;
  pCtx.fillStyle = fgColor;
  pCtx.lineWidth = 1.6;

  switch (type) {
    case 'diagonal-down': // 굵은 우하향 빗금
      pCtx.beginPath();
      pCtx.moveTo(0, 0); pCtx.lineTo(size, size);
      pCtx.moveTo(-size / 2, size / 2); pCtx.lineTo(size / 2, size * 1.5);
      pCtx.moveTo(size / 2, -size / 2); pCtx.lineTo(size * 1.5, size / 2);
      pCtx.stroke();
      break;

    case 'grid': // 사각 격자
      pCtx.beginPath();
      pCtx.moveTo(0, size / 2); pCtx.lineTo(size, size / 2);
      pCtx.moveTo(size / 2, 0); pCtx.lineTo(size / 2, size);
      pCtx.stroke();
      break;

    case 'dots': // 도트 점무늬
      pCtx.beginPath();
      pCtx.arc(size / 4, size / 4, 1.8, 0, Math.PI * 2);
      pCtx.arc((size * 3) / 4, (size * 3) / 4, 1.8, 0, Math.PI * 2);
      pCtx.fill();
      break;

    case 'horizontal': // 가로 스트라이프
      pCtx.beginPath();
      pCtx.moveTo(0, size / 4); pCtx.lineTo(size, size / 4);
      pCtx.moveTo(0, (size * 3) / 4); pCtx.lineTo(size, (size * 3) / 4);
      pCtx.stroke();
      break;

    case 'vertical': // 세로 스트라이프
      pCtx.beginPath();
      pCtx.moveTo(size / 4, 0); pCtx.lineTo(size / 4, size);
      pCtx.moveTo((size * 3) / 4, 0); pCtx.lineTo((size * 3) / 4, size);
      pCtx.stroke();
      break;

    case 'cross-diagonal': // 대각선 격자 (다이아몬드)
      pCtx.beginPath();
      pCtx.moveTo(0, 0); pCtx.lineTo(size, size);
      pCtx.moveTo(size, 0); pCtx.lineTo(0, size);
      pCtx.stroke();
      break;

    case 'checkerboard': // 바둑판 체크
      pCtx.fillRect(0, 0, size / 2, size / 2);
      pCtx.fillRect(size / 2, size / 2, size / 2, size / 2);
      break;

    case 'zigzag': // 지그재그
      pCtx.beginPath();
      pCtx.moveTo(0, size / 4); pCtx.lineTo(size / 2, (size * 3) / 4); pCtx.lineTo(size, size / 4);
      pCtx.stroke();
      break;

    case 'reverse-diagonal': // 우상향 빗금
      pCtx.beginPath();
      pCtx.moveTo(0, size); pCtx.lineTo(size, 0);
      pCtx.moveTo(-size / 2, size / 2); pCtx.lineTo(size / 2, -size / 2);
      pCtx.moveTo(size / 2, size * 1.5); pCtx.lineTo(size * 1.5, size / 2);
      pCtx.stroke();
      break;

    case 'dense-dots': // 조밀한 점 격자
      pCtx.beginPath();
      pCtx.arc(size / 4, size / 4, 1.3, 0, Math.PI * 2);
      pCtx.arc((size * 3) / 4, size / 4, 1.3, 0, Math.PI * 2);
      pCtx.arc(size / 4, (size * 3) / 4, 1.3, 0, Math.PI * 2);
      pCtx.arc((size * 3) / 4, (size * 3) / 4, 1.3, 0, Math.PI * 2);
      pCtx.fill();
      break;

    case 'bricks': // 벽돌 무늬
      pCtx.beginPath();
      pCtx.moveTo(0, size / 2); pCtx.lineTo(size, size / 2);
      pCtx.moveTo(size / 2, 0); pCtx.lineTo(size / 2, size / 2);
      pCtx.moveTo(0, size / 2); pCtx.lineTo(0, size);
      pCtx.moveTo(size, size / 2); pCtx.lineTo(size, size);
      pCtx.stroke();
      break;

    case 'waves': // 물결 무늬
      pCtx.beginPath();
      pCtx.arc(size / 4, size / 2, size / 4, Math.PI, 0, false);
      pCtx.arc((size * 3) / 4, size / 2, size / 4, 0, Math.PI, false);
      pCtx.stroke();
      break;

    case 'cross': // 십자 플러스(+)
      pCtx.beginPath();
      pCtx.moveTo(size / 2 - 3, size / 2); pCtx.lineTo(size / 2 + 3, size / 2);
      pCtx.moveTo(size / 2, size / 2 - 3); pCtx.lineTo(size / 2, size / 2 + 3);
      pCtx.stroke();
      break;

    case 'scales': // 비늘 무늬
      pCtx.beginPath();
      pCtx.arc(size / 2, 0, size / 2, 0, Math.PI);
      pCtx.arc(0, size, size / 2, Math.PI * 1.5, 0);
      pCtx.arc(size, size, size / 2, Math.PI, Math.PI * 1.5);
      pCtx.stroke();
      break;

    case 'double-diagonal': // 이중 사선
      pCtx.beginPath();
      pCtx.moveTo(0, 0); pCtx.lineTo(size, size);
      pCtx.moveTo(0, size / 2); pCtx.lineTo(size / 2, size);
      pCtx.moveTo(size / 2, 0); pCtx.lineTo(size, size / 2);
      pCtx.stroke();
      break;

    case 'hexagons': // 육각형 벌집
      pCtx.beginPath();
      pCtx.moveTo(size / 4, 0); pCtx.lineTo((size * 3) / 4, 0);
      pCtx.lineTo(size, size / 2); pCtx.lineTo((size * 3) / 4, size);
      pCtx.lineTo(size / 4, size); pCtx.lineTo(0, size / 2);
      pCtx.closePath();
      pCtx.stroke();
      break;

    case 'herringbone': // 헤링본
      pCtx.beginPath();
      pCtx.moveTo(0, size / 4); pCtx.lineTo(size / 2, 0); pCtx.lineTo(size, size / 4);
      pCtx.moveTo(0, (size * 3) / 4); pCtx.lineTo(size / 2, size / 2); pCtx.lineTo(size, (size * 3) / 4);
      pCtx.stroke();
      break;

    case 'plaid': // 타탄 체크
    default:
      pCtx.beginPath();
      pCtx.moveTo(0, size / 3); pCtx.lineTo(size, size / 3);
      pCtx.moveTo(0, (size * 2) / 3); pCtx.lineTo(size, (size * 2) / 3);
      pCtx.moveTo(size / 3, 0); pCtx.lineTo(size / 3, size);
      pCtx.moveTo((size * 2) / 3, 0); pCtx.lineTo((size * 2) / 3, size);
      pCtx.stroke();
      break;
  }

  const res = {
    canvas: pCanvas,
    dataUrl: pCanvas.toDataURL()
  };
  patternCache.set(key, res);
  return res;
}

function getEmptyParkingState(defaultMonth) {
  return {
    subAccounts: [],
    actualBankBalance: 0,
    targetDueDay: 11,
    selectedMonth: defaultMonth || new Date().getMonth() + 1,
    fixedTransfers: [],
    cardCompanies: [],
    monthlyCardBills: {},
    rows: []
  };
}

function syncToNativeDisk() {
  try {
    const payload = JSON.stringify({
      version: '2.0',
      updatedAt: new Date().toISOString(),
      settings: state.settings,
      accounts: state.accounts,
      rows: state.rows,
      parking: state.parking,
      selectedYear: state.selectedYear,
      selectedMonth: state.selectedMonth
    });
    if (typeof fetch === 'function' && typeof location !== 'undefined' && /^https?:$/i.test(location.protocol)) {
      fetch('/api/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: payload,
        keepalive: true
      }).catch(() => {});
    }
  } catch (e) {
    // Ignore when running outside native server
  }
}

function loadState() {
  const nowYear = new Date().getFullYear();
  const nowMonth = new Date().getMonth() + 1;

  // 1) 윈도우 네이티브 파일 디스크 저장소(__NATIVE_DISK_STATE__) 우선 복원
  // 인터넷 사용기록/캐시/쿠키 삭제 시에도 로컬 디스크(%APPDATA%\어디갔지\data\household_data.json)에서 100% 보존됨
  if (window.__NATIVE_DISK_STATE__ && typeof window.__NATIVE_DISK_STATE__ === 'object') {
    const disk = window.__NATIVE_DISK_STATE__;
    try {
      if (disk.settings && typeof disk.settings === 'object') {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(disk.settings));
      }
      if (Array.isArray(disk.accounts)) {
        localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(disk.accounts));
      }
      if (Array.isArray(disk.rows)) {
        localStorage.setItem(STORAGE_KEYS.LEDGER, JSON.stringify(disk.rows));
      }
      if (disk.parking && typeof disk.parking === 'object') {
        localStorage.setItem(STORAGE_KEYS.PARKING, JSON.stringify(disk.parking));
      }
    } catch (e) {
      // Ignore storage quota errors
    }
  }

  try {
    const savedSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (savedSettings) {
      const parsed = JSON.parse(savedSettings);
      state.settings = {
        cardStartDay: Math.min(31, Math.max(1, parseInt(parsed.cardStartDay, 10) || 3)),
        cardEndDay: Math.min(31, Math.max(1, parseInt(parsed.cardEndDay, 10) || 2))
      };
    } else {
      state.settings = { cardStartDay: 3, cardEndDay: 2 };
    }
  } catch (e) {
    state.settings = { cardStartDay: 3, cardEndDay: 2 };
  }

  try {
    const savedAccounts = localStorage.getItem(STORAGE_KEYS.ACCOUNTS);
    if (savedAccounts) {
      const parsedAcc = JSON.parse(savedAccounts);
      state.accounts = Array.isArray(parsedAcc) ? parsedAcc : [];
    } else {
      state.accounts = [];
    }
  } catch (e) {
    state.accounts = [];
  }

  try {
    const savedRows = localStorage.getItem(STORAGE_KEYS.LEDGER);
    if (savedRows) {
      const parsedRows = JSON.parse(savedRows);
      state.rows = Array.isArray(parsedRows) ? parsedRows : [];
    } else if (Array.isArray(window.INITIAL_LEDGER_DATA) && window.INITIAL_LEDGER_DATA.length > 0) {
      state.rows = JSON.parse(JSON.stringify(window.INITIAL_LEDGER_DATA));
    } else {
      state.rows = [];
    }
  } catch (e) {
    state.rows = [];
  }

  state.rows.forEach((r) => {
    if (!r.month && r.date) {
      r.month = getMonthFromDate(r.date);
    }
  });

  const years = state.rows.map((r) => getYearFromDate(r.date));
  if (years.length > 0) {
    state.selectedYear = Math.max(...years);
  } else {
    state.selectedYear = nowYear;
  }

  const yearRows = state.rows.filter((r) => getYearFromDate(r.date) === state.selectedYear);
  const monthsWithData = new Set(yearRows.map((r) => r.month));
  if (monthsWithData.size > 0) {
    for (let m = 12; m >= 1; m--) {
      if (monthsWithData.has(m)) {
        state.selectedMonth = m;
        break;
      }
    }
  } else {
    state.selectedMonth = nowMonth;
  }

  // 파킹통장 및 통장최소금액 데이터 로드
  try {
    const savedParking = localStorage.getItem(STORAGE_KEYS.PARKING);
    if (savedParking) {
      state.parking = JSON.parse(savedParking);
    } else if (window.INITIAL_PARKING_DATA) {
      state.parking = JSON.parse(JSON.stringify(window.INITIAL_PARKING_DATA));
    } else {
      state.parking = getEmptyParkingState(nowMonth);
    }
  } catch (e) {
    state.parking = getEmptyParkingState(nowMonth);
  }

  if (!state.parking || typeof state.parking !== 'object') {
    state.parking = getEmptyParkingState(nowMonth);
  }
  if (!Array.isArray(state.parking.subAccounts)) state.parking.subAccounts = [];
  if (!Array.isArray(state.parking.fixedTransfers)) state.parking.fixedTransfers = [];
  if (!Array.isArray(state.parking.cardCompanies)) state.parking.cardCompanies = [];
  if (!state.parking.monthlyCardBills || typeof state.parking.monthlyCardBills !== 'object') {
    state.parking.monthlyCardBills = {};
  }
  if (!Array.isArray(state.parking.rows)) state.parking.rows = [];
  if (typeof state.parking.actualBankBalance !== 'number') {
    state.parking.actualBankBalance = Number(state.parking.actualBankBalance) || 0;
  }
  if (!state.parking.targetDueDay) state.parking.targetDueDay = 11;
  if (!state.parking.selectedMonth) {
    state.parking.selectedMonth = nowMonth;
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(state.settings));
    localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(state.accounts));
    localStorage.setItem(STORAGE_KEYS.LEDGER, JSON.stringify(state.rows));
    if (state.parking) {
      localStorage.setItem(STORAGE_KEYS.PARKING, JSON.stringify(state.parking));
    }
  } catch (e) {
    console.error('Failed to save to localStorage:', e);
  }
  syncToNativeDisk();
}

function switchTab(pageId) {
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.target === pageId);
  });
  document.querySelectorAll('[data-side-nav]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.sideNav === pageId);
  });
  document.querySelectorAll('.page-section').forEach((sec) => {
    sec.classList.toggle('active', sec.id === pageId);
  });
  if (pageId === 'page1') {
    renderDashboard();
  } else if (pageId === 'page2') {
    renderLedger();
  } else if (pageId === 'page3') {
    renderBriefingPage();
  } else if (pageId === 'page4') {
    renderParkingPage();
  }
}

function getAvailableYears() {
  const yearSet = new Set([2024, 2025, 2026, 2027, 2028, 2029, 2030]);
  state.rows.forEach((r) => {
    const y = getYearFromDate(r.date);
    if (y) yearSet.add(y);
  });
  return Array.from(yearSet).sort((a, b) => a - b);
}

function renderYearDropdown() {
  const select = document.getElementById('yearSelect');
  if (!select) return;

  const years = getAvailableYears();
  select.innerHTML = years
    .map((y) => `<option value="${y}" ${y === state.selectedYear ? 'selected' : ''}>${y}년</option>`)
    .join('');

  const ledgerYearSelect = document.getElementById('ledgerYearFilter');
  if (ledgerYearSelect) {
    const curr = ledgerYearSelect.value || 'ALL';
    ledgerYearSelect.innerHTML =
      '<option value="ALL">전체 년도</option>' +
      years.map((y) => `<option value="${y}" ${String(y) === String(curr) ? 'selected' : ''}>${y}년</option>`).join('');
  }
}

function populateAccountSelects() {
  const entrySelect = document.getElementById('entryAccount');
  if (entrySelect) {
    if (state.accounts.length === 0) {
      entrySelect.innerHTML = `<option value="">등록된 계정 없음 ([⚙️ 설정]에서 추가)</option>`;
    } else {
      entrySelect.innerHTML = state.accounts
        .map(
          (acc) =>
            `<option value="${acc.name}">${acc.no}. ${acc.name} (한도 ${formatNumber(acc.limit)}원)</option>`
        )
        .join('');
    }
  }

  const filterSelect = document.getElementById('ledgerAccountFilter');
  if (filterSelect) {
    const currentVal = filterSelect.value || 'ALL';
    filterSelect.innerHTML =
      `<option value="ALL">전체 계정 (${state.accounts.length}개)</option>` +
      state.accounts
        .map((acc) => `<option value="${acc.name}">${acc.no}. ${acc.name}</option>`)
        .join('');
    filterSelect.value = state.accounts.some((a) => a.name === currentVal) ? currentVal : 'ALL';
  }

  const kpiAccBadge = document.getElementById('kpiAccountCountBadge');
  if (kpiAccBadge) kpiAccBadge.textContent = `${state.accounts.length}개 계정`;

  const entryAccLabel = document.getElementById('entryAccountLabel');
  if (entryAccLabel) {
    entryAccLabel.textContent =
      state.accounts.length > 0 ? `계정 선택 (1~${state.accounts.length})` : `계정 선택 (0개)`;
  }

  const modalTitle = document.getElementById('modalAccountHeaderTitle');
  if (modalTitle) {
    modalTitle.textContent =
      state.accounts.length > 0
        ? `⚙️ 계정별 월 한도 설정 (1~${state.accounts.length}번 계정)`
        : `⚙️ 계정별 월 한도 설정 (0개 계정)`;
  }

  const btnViewCards = document.getElementById('btnViewCards');
  if (btnViewCards) btnViewCards.textContent = `📑 ${state.accounts.length}개 계정 카드`;
}

function renderMonthSelector() {
  const container = document.getElementById('monthSelector');
  if (!container) return;

  const yearRows = state.rows.filter((r) => getYearFromDate(r.date) === state.selectedYear);
  const monthsWithData = new Set(yearRows.map((r) => r.month));

  let html = '';
  for (let m = 1; m <= 12; m++) {
    const activeClass = state.selectedMonth === m ? 'active' : '';
    const hasDataClass = monthsWithData.has(m) ? 'has-data' : '';
    html += `<button type="button" class="month-btn ${activeClass} ${hasDataClass}" data-month="${m}">${m}월</button>`;
  }
  const allActive = state.selectedMonth === 0 ? 'active' : '';
  html += `<button type="button" class="month-btn ${allActive}" data-month="0">연간전체</button>`;
  container.innerHTML = html;

  container.querySelectorAll('.month-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedMonth = parseInt(btn.dataset.month, 10);
      renderDashboard();
    });
  });
}

function renderDashboard() {
  renderYearDropdown();
  renderMonthSelector();

  const isAnnual = state.selectedMonth === 0;
  const multiplier = isAnnual ? 12 : 1;
  const monthLabel = isAnnual ? `${state.selectedYear}년 연간 전체` : `${state.selectedYear}년 ${state.selectedMonth}월`;
  document.getElementById('dashboardMonthTitle').textContent = `${monthLabel} 계정별 지출 및 소진율 현황`;

  const currentRows = state.rows.filter((r) => {
    const rYear = getYearFromDate(r.date);
    if (rYear !== state.selectedYear) return false;
    return isAnnual ? true : r.month === state.selectedMonth;
  });

  let prevYear = state.selectedYear;
  let prevMonth = state.selectedMonth - 1;
  if (!isAnnual && prevMonth < 1) {
    prevMonth = 12;
    prevYear = state.selectedYear - 1;
  }
  const prevRows = !isAnnual
    ? state.rows.filter((r) => getYearFromDate(r.date) === prevYear && r.month === prevMonth)
    : [];

  let totalLimit = 0;
  let totalCash = 0;
  let totalCard = 0;
  let totalSpent = 0;
  let totalPrevSpent = 0;

  const statsByAccount = state.accounts.map((acc, idx) => {
    const limit = (Number(acc.limit) || 0) * multiplier;
    const accRows = currentRows.filter((r) => r.account === acc.name);
    const prevAccRows = prevRows.filter((r) => r.account === acc.name);

    let cash = 0;
    let card = 0;
    accRows.forEach((r) => {
      const amt = Number(r.amount) || 0;
      if (r.method === '현금') cash += amt;
      else card += amt;
    });
    const spent = cash + card;
    const prevSpent = prevAccRows.reduce((s, r) => s + (Number(r.amount) || 0), 0);
    const diffLimit = limit - spent;
    const rate = limit > 0 ? (spent / limit) * 100 : spent > 0 ? 999 : 0;

    totalLimit += limit;
    totalCash += cash;
    totalCard += card;
    totalSpent += spent;
    totalPrevSpent += prevSpent;

    const defAcc = DEFAULT_ACCOUNTS[idx % DEFAULT_ACCOUNTS.length];
    return {
      ...acc,
      effectiveLimit: limit,
      cash,
      card,
      spent,
      prevSpent,
      diffLimit,
      rate,
      count: accRows.length,
      patternType: acc.patternType || defAcc.patternType,
      bgColor: acc.bgColor || defAcc.bgColor,
      fgColor: acc.fgColor || defAcc.fgColor
    };
  });

  // KPI Summary
  const overallRate = totalLimit > 0 ? (totalSpent / totalLimit) * 100 : 0;
  const overallDiff = totalLimit - totalSpent;
  const overBudgetCount = statsByAccount.filter(
    (a) => (a.effectiveLimit > 0 && a.spent > a.effectiveLimit) || (a.effectiveLimit === 0 && a.spent > 0)
  ).length;

  document.getElementById('kpiTotalLimit').textContent = `${formatNumber(totalLimit)}원`;
  document.getElementById('kpiTotalSpent').textContent = `${formatNumber(totalSpent)}원`;
  document.getElementById('kpiCashCardSub').textContent = `현금 ${formatNumber(totalCash)}원 · 카드 ${formatNumber(totalCard)}원`;

  const rateEl = document.getElementById('kpiOverallRate');
  rateEl.textContent = `${overallRate.toFixed(1)}%`;
  const rateBadge = document.getElementById('kpiRateBadge');
  if (overallRate > 100) {
    rateBadge.className = 'badge badge-danger';
    rateBadge.textContent = '한도 초과';
    rateEl.style.color = 'var(--red)';
  } else if (overallRate >= 80) {
    rateBadge.className = 'badge badge-warn';
    rateBadge.textContent = '소진 주의';
    rateEl.style.color = '#d97706';
  } else {
    rateBadge.className = 'badge badge-safe';
    rateBadge.textContent = '예산 안정';
    rateEl.style.color = 'var(--primary-dark)';
  }

  const diffEl = document.getElementById('kpiRemaining');
  diffEl.textContent = `${overallDiff >= 0 ? '' : '-'}${formatNumber(Math.abs(overallDiff))}원`;
  diffEl.style.color = overallDiff < 0 ? 'var(--red)' : 'var(--green)';
  document.getElementById('kpiRemainingSub').innerHTML =
    overallDiff < 0
      ? `<span class="badge badge-danger">초과지출 ${formatNumber(Math.abs(overallDiff))}원</span> (초과 계정 ${overBudgetCount}개)`
      : `<span class="badge badge-safe">여유 예산</span> (초과 계정 ${overBudgetCount}개)`;

  // Render Section 2: Installments & Pattern Donut Chart
  renderInstallmentsAndCardUsage();
  renderExcelPatternPieChart(statsByAccount, totalSpent);

  // Render 18 Account Cards (for cards view mode)
  renderAccountCards(statsByAccount);

  // Render Summary Table
  renderSummaryTable(statsByAccount, totalLimit, totalCash, totalCard, totalSpent, totalPrevSpent, overallDiff, overallRate, isAnnual);
}

/* ========================================================
   [요청 1 반영] 기준월 이후 3개월 할부금 테이블 (예: 10월 선택 -> 11월 / 12월 / 27년01월)
   ======================================================== */
function getDayFromDate(dateStr) {
  if (!dateStr) return 1;
  const parts = String(dateStr).split('-');
  if (parts.length >= 3) {
    const d = parseInt(parts[2], 10);
    if (!isNaN(d)) return d;
  }
  return 1;
}

function getMonthlyInstallmentSchedule() {
  const cardInstRows = state.rows.filter(
    (r) => r.method === '카드' && Number(r.installment) >= 2 && Number(r.amount) > 0
  );

  const startDay = Math.min(31, Math.max(1, parseInt(state.settings?.cardStartDay, 10) || 3));
  const scheduleMap = {};

  cardInstRows.forEach((item) => {
    const totalAmt = Number(item.amount) || 0;
    const instMonths = Number(item.installment) || 1;
    const monthlyBill = Math.floor(totalAmt / instMonths);
    const startY = getYearFromDate(item.date);
    const startM = getMonthFromDate(item.date);
    const startD = getDayFromDate(item.date);

    // 설정된 카드 이용기간(예: 매월 3일 ~ 익월 2일) 적용:
    // - 당월 시작일(예: 10/3) 이후 이용분은 해당 기간(10/3 ~ 11/2)에 속하므로 다음달(11월) 카드결제일부터 집계
    // - 당월 시작일 이전(예: 11/1 ~ 11/2) 이용분도 동일 기간(10/3 ~ 11/2)에 속하므로 11월 카드결제일부터 집계
    let firstBillY = startY;
    let firstBillM = startD >= startDay ? startM + 1 : startM;
    while (firstBillM > 12) {
      firstBillM -= 12;
      firstBillY += 1;
    }

    for (let i = 0; i < instMonths; i++) {
      let billY = firstBillY;
      let billM = firstBillM + i;
      while (billM > 12) {
        billM -= 12;
        billY += 1;
      }
      const yyyymm = `${billY}-${String(billM).padStart(2, '0')}`;
      if (!scheduleMap[yyyymm]) {
        scheduleMap[yyyymm] = {
          year: billY,
          month: billM,
          totalBill: 0,
          items: []
        };
      }

      const isLast = i === instMonths - 1;
      const thisBill = isLast ? totalAmt - monthlyBill * (instMonths - 1) : monthlyBill;

      scheduleMap[yyyymm].totalBill += thisBill;
      scheduleMap[yyyymm].items.push({
        ...item,
        seq: i + 1,
        instMonths,
        thisBill
      });
    }
  });

  return scheduleMap;
}

function renderInstallmentsAndCardUsage() {
  const targetYear = state.selectedYear;
  const targetMonth = state.selectedMonth === 0 ? 10 : state.selectedMonth;
  const targetYYYYMM = `${targetYear}-${String(targetMonth).padStart(2, '0')}`;

  document.getElementById('instTargetDateBadge').textContent = `${targetYear}년 ${targetMonth}월 기준`;

  const scheduleMap = getMonthlyInstallmentSchedule();

  // 기준월 이후 3개월 (예: 10월 선택 시 -> 11월, 12월, 27년01월)
  const next3Months = [];
  for (let offset = 1; offset <= 3; offset++) {
    let y = targetYear;
    let m = targetMonth + offset;
    while (m > 12) {
      m -= 12;
      y += 1;
    }
    const ym = `${y}-${String(m).padStart(2, '0')}`;
    const label =
      y === targetYear
        ? `${m}월`
        : `${String(y).slice(-2)}년${String(m).padStart(2, '0')}월`;
    const bill = scheduleMap[ym] ? scheduleMap[ym].totalBill : 0;
    next3Months.push({ y, m, ym, label, bill });
  }

  // 상단 요약 3종 계산 (기준월 이후 남은 할부 총액, 이번 청구 예정액, 진행 중인 할부 건수)
  let totalRemaining = 0;
  const activeItemIds = new Set();
  Object.keys(scheduleMap).forEach((ym) => {
    if (ym > targetYYYYMM) {
      totalRemaining += scheduleMap[ym].totalBill;
      scheduleMap[ym].items.forEach((it) => activeItemIds.add(it.id));
    }
  });

  const currentMonthBill = next3Months[0] ? next3Months[0].bill : 0;

  document.getElementById('instTotalRemaining').textContent = `${formatNumber(totalRemaining)}원`;
  document.getElementById('instCurrentMonthBill').textContent = `${formatNumber(currentMonthBill)}원`;
  document.getElementById('instActiveCount').textContent = `${activeItemIds.size}건`;

  // 빨간색 박스 영역: 심플한 3개월 테이블 렌더링
  const tableWrap = document.getElementById('instThreeMonthTableWrap');
  if (!tableWrap) return;

  const sDay = state.settings?.cardStartDay || 3;
  const eDay = state.settings?.cardEndDay || 2;
  const nextMonthNum = targetMonth === 12 ? 1 : targetMonth + 1;

  tableWrap.innerHTML = `
    <table class="inst-simple-table">
      <thead>
        <tr>
          <th class="row-label-cell">월</th>
          ${next3Months.map((col) => `<th>${col.label}</th>`).join('')}
        </tr>
      </thead>
      <tbody>
        <tr>
          <td class="row-label-cell">할부금</td>
          ${next3Months
            .map((col) => `<td class="inst-amt-cell">${formatNumber(col.bill)}</td>`)
            .join('')}
        </tr>
      </tbody>
    </table>
    <div class="inst-cycle-note">
      * 카드 이용기간 설정(매월 ${sDay}일 ~ 익월 ${eDay}일 · 예: ${targetMonth}/${sDay} ~ ${nextMonthNum}/${eDay}) 적용 ➔ 다음달(${nextMonthNum}월) 결제일로 집계
    </div>
  `;
}

/* ========================================================
   [요청 2 반영] MS 엑셀 패턴 무늬 도넛 그래프 & 엑셀 패턴 칩 범례
   ======================================================== */
function renderExcelPatternPieChart(statsByAccount, totalSpent) {
  const canvas = document.getElementById('expensePieChart');
  const centerAmountEl = document.getElementById('chartCenterTotal');
  const legendContainer = document.getElementById('chartLegendContainer');
  const countBadge = document.getElementById('chartAccountCountBadge');

  if (!canvas) return;

  centerAmountEl.textContent = `${formatNumber(totalSpent)}원`;

  const activeStats = statsByAccount
    .filter((a) => a.spent > 0)
    .sort((a, b) => b.spent - a.spent);

  countBadge.textContent = `지출 계정 ${activeStats.length}개`;

  if (donutChartInstance) {
    donutChartInstance.destroy();
    donutChartInstance = null;
  }

  if (activeStats.length === 0 || totalSpent === 0) {
    legendContainer.innerHTML = `
      <div style="text-align:center; padding: 40px 10px; color: var(--text-muted); font-size: 0.86rem;">
        선택된 기간의 지출 내역이 없습니다.
      </div>
    `;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }

  const ctx = canvas.getContext('2d');
  const patternList = [];
  const patternDataUrls = [];

  // Generate MS Excel pattern fills for each slice
  activeStats.forEach((item, idx) => {
    const patternObj = getExcelPatternCanvas(
      item.patternType || DEFAULT_ACCOUNTS[idx % DEFAULT_ACCOUNTS.length].patternType,
      item.fgColor || '#1e293b',
      item.bgColor || '#f1f5f9',
      16
    );
    const pattern = ctx.createPattern(patternObj.canvas, 'repeat');
    patternList.push(pattern);
    patternDataUrls.push(patternObj.dataUrl);
  });

  // Render Custom Legend List with MS Excel Pattern Chips
  legendContainer.innerHTML = activeStats
    .map((item, idx) => {
      const share = totalSpent > 0 ? ((item.spent / totalSpent) * 100).toFixed(1) : 0;
      const dataUrl = patternDataUrls[idx];

      return `
        <div class="legend-item" title="${item.name}: ${formatNumber(item.spent)}원 (${share}%)">
          <div class="legend-left">
            <span class="legend-pattern-chip" style="background-image: url('${dataUrl}');"></span>
            <span class="legend-name">${idx + 1}. ${item.name}</span>
          </div>
          <div class="legend-right">
            <span class="legend-amount">${formatNumber(item.spent)}원</span>
            <span class="legend-percent">${share}%</span>
          </div>
        </div>
      `;
    })
    .join('');

  // Create Chart.js Donut Chart using Excel Pattern Fills
  if (typeof Chart !== 'undefined') {
    const labels = activeStats.map((a) => a.name);
    const data = activeStats.map((a) => a.spent);

    donutChartInstance = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [
          {
            data: data,
            backgroundColor: patternList,
            borderColor: '#334155',
            borderWidth: 1.5,
            hoverOffset: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            callbacks: {
              label: function (context) {
                const val = context.raw || 0;
                const pct = totalSpent > 0 ? ((val / totalSpent) * 100).toFixed(1) : 0;
                return ` ${context.label}: ${formatNumber(val)}원 (${pct}%)`;
              }
            }
          }
        }
      }
    });
  } else {
    // Native Canvas 2D fallback (for IDE Side-Pane Preview where external CDNs are blocked)
    const dpr = window.devicePixelRatio || 1;
    const size = 220;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const outerR = size / 2 - 6;
    const innerR = outerR * 0.66;
    let startAngle = -Math.PI / 2;

    activeStats.forEach((item, idx) => {
      const sliceAngle = (item.spent / totalSpent) * Math.PI * 2;
      const endAngle = startAngle + sliceAngle;

      ctx.beginPath();
      ctx.arc(cx, cy, outerR, startAngle, endAngle);
      ctx.arc(cx, cy, innerR, endAngle, startAngle, true);
      ctx.closePath();

      ctx.fillStyle = patternList[idx];
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      startAngle = endAngle;
    });
  }
}

/* ========================================================
   [보존] 18개 계정별 소진율 카드 그리드
   ======================================================== */
function renderAccountCards(statsByAccount) {
  const gridEl = document.getElementById('accountsGrid');
  if (!gridEl) return;

  if (statsByAccount.length === 0) {
    gridEl.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 36px 16px; color: var(--text-muted); font-weight: 600; background: #fff; border: 1px solid var(--border-color); border-radius: var(--radius-lg);">
        등록된 계정과목이 없습니다. 상단 [⚙️ 설정]에서 계정을 추가하거나 [📂 데이터 복원]으로 백업 파일을 복원해 주세요.
      </div>
    `;
    return;
  }

  gridEl.innerHTML = statsByAccount
    .map((item) => {
      const isOver =
        (item.effectiveLimit > 0 && item.spent > item.effectiveLimit) ||
        (item.effectiveLimit === 0 && item.spent > 0);
      const isWarn = !isOver && item.effectiveLimit > 0 && item.rate >= 80;

      let statusClass = 'safe';
      let badgeClass = 'badge-safe';
      let rateText = `${item.rate.toFixed(1)}%`;

      if (item.effectiveLimit === 0) {
        if (item.spent > 0) {
          statusClass = 'danger';
          badgeClass = 'badge-danger';
          rateText = '한도외 지출';
        } else {
          statusClass = 'safe';
          badgeClass = 'badge-neutral';
          rateText = '0.0%';
        }
      } else if (isOver) {
        statusClass = 'danger';
        badgeClass = 'badge-danger';
      } else if (isWarn) {
        statusClass = 'warn';
        badgeClass = 'badge-warn';
      }

      const barWidth =
        item.effectiveLimit > 0
          ? Math.min(100, Math.max(0, item.rate))
          : item.spent > 0
          ? 100
          : 0;

      const diffLabel =
        item.diffLimit >= 0
          ? `남은 한도 +${formatNumber(item.diffLimit)}원`
          : `초과 ${formatNumber(item.diffLimit)}원`;

      return `
        <div class="account-card ${isOver ? 'over-budget' : ''}" data-account="${item.name}" title="클릭하면 원장 명세표에서 '${item.name}' 내역을 조회합니다">
          <div class="acc-card-top">
            <div class="acc-name-wrap">
              <span class="acc-num">${item.no}</span>
              <span class="acc-name">${item.name}</span>
            </div>
            <span class="badge ${badgeClass}">${rateText}</span>
          </div>
          <div class="acc-Main-numbers">
            <span class="acc-spent">${formatNumber(item.spent)}원</span>
            <span class="acc-limit">/ 한도 ${formatNumber(item.effectiveLimit)}원</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill ${statusClass}" style="width: ${barWidth}%"></div>
          </div>
          <div class="acc-card-footer">
            <span>현금 ${formatNumber(item.cash)} · 카드 ${formatNumber(item.card)} (${item.count}건)</span>
            <span class="acc-diff ${item.diffLimit < 0 ? 'negative' : 'positive'}">${diffLabel}</span>
          </div>
        </div>
      `;
    })
    .join('');

  gridEl.querySelectorAll('.account-card').forEach((card) => {
    card.addEventListener('click', () => {
      const accName = card.dataset.account;
      state.ledgerFilter.account = accName;
      state.ledgerFilter.year = String(state.selectedYear);
      state.ledgerFilter.month = state.selectedMonth === 0 ? 'ALL' : String(state.selectedMonth);
      state.ledgerFilter.startDate = '';
      state.ledgerFilter.endDate = '';
      document.getElementById('ledgerAccountFilter').value = accName;
      document.getElementById('ledgerYearFilter').value = state.ledgerFilter.year;
      document.getElementById('ledgerMonthFilter').value = state.ledgerFilter.month;
      document.getElementById('filterStartDate').value = '';
      document.getElementById('filterEndDate').value = '';
      switchTab('page2');
      showToast(`'${accName}' 계정 내역을 필터링했습니다.`);
    });
  });
}

function renderSummaryTable(statsByAccount, totalLimit, totalCash, totalCard, totalSpent, totalPrevSpent, overallDiff, overallRate, isAnnual) {
  const tbody = document.getElementById('summaryTableBody');
  if (statsByAccount.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="11" style="text-align: center; padding: 36px 16px; color: var(--text-muted); font-weight: 600;">
          등록된 계정과목 및 지출 내역이 없습니다.
        </td>
      </tr>
    `;
  } else {
    tbody.innerHTML = statsByAccount
      .map((item) => {
        const shareRate = totalSpent > 0 ? (item.spent / totalSpent) * 100 : 0;
        const momDiff = item.spent - item.prevSpent;
        const isOver =
          (item.effectiveLimit > 0 && item.spent > item.effectiveLimit) ||
          (item.effectiveLimit === 0 && item.spent > 0);
        const rateLabel =
          item.effectiveLimit > 0
            ? `${item.rate.toFixed(1)}%`
            : item.spent > 0
            ? '초과(무한도)'
            : '0.0%';
        const fillColor = isOver ? '#ef4444' : item.rate >= 80 ? '#f59e0b' : '#3b82f6';
        const fillW =
          item.effectiveLimit > 0 ? Math.min(100, item.rate) : item.spent > 0 ? 100 : 0;

        return `
          <tr>
            <td><strong>${item.no}</strong></td>
            <td>
              <strong>${item.name}</strong>
            </td>
            <td>${formatNumber(item.effectiveLimit)}원</td>
            <td>${formatNumber(item.cash)}원</td>
            <td>${formatNumber(item.card)}원</td>
            <td><strong>${formatNumber(item.spent)}원</strong></td>
            <td style="color:${item.diffLimit < 0 ? 'var(--red)' : 'var(--green)'}; font-weight:700;">
              ${formatNumber(item.diffLimit)}원
            </td>
            <td>
              <div class="inline-rate-bar">
                <div class="mini-track">
                  <div class="mini-fill" style="width:${fillW}%; background:${fillColor}"></div>
                </div>
                <span style="color:${isOver ? 'var(--red)' : 'var(--text-main)'}; font-weight:700;">${rateLabel}</span>
              </div>
            </td>
            <td>${shareRate.toFixed(1)}%</td>
            <td>${!isAnnual ? formatNumber(item.prevSpent) + '원' : '-'}</td>
            <td style="color:${momDiff > 0 ? 'var(--red)' : momDiff < 0 ? 'var(--primary-dark)' : 'var(--text-sub)'}; font-weight:600;">
              ${!isAnnual ? (momDiff > 0 ? '+' : '') + formatNumber(momDiff) + '원' : '-'}
            </td>
          </tr>
        `;
      })
      .join('');
  }

  const totalMomDiff = totalSpent - totalPrevSpent;
  document.getElementById('summaryTableFoot').innerHTML = `
    <tr>
      <td colspan="2">합계 (${state.accounts.length}개 계정)</td>
      <td>${formatNumber(totalLimit)}원</td>
      <td>${formatNumber(totalCash)}원</td>
      <td>${formatNumber(totalCard)}원</td>
      <td>${formatNumber(totalSpent)}원</td>
      <td style="color:${overallDiff < 0 ? 'var(--red)' : 'var(--green)'}">${formatNumber(overallDiff)}원</td>
      <td>${overallRate.toFixed(1)}%</td>
      <td>100.0%</td>
      <td>${!isAnnual ? formatNumber(totalPrevSpent) + '원' : '-'}</td>
      <td>${!isAnnual ? (totalMomDiff > 0 ? '+' : '') + formatNumber(totalMomDiff) + '원' : '-'}</td>
    </tr>
  `;
}

/* ===========================
   PAGE 2: LEDGER & INPUT
   =========================== */
function getFilteredLedgerRows() {
  const { year, account, search, startDate, endDate, month } = state.ledgerFilter;
  const keyword = search.trim().toLowerCase();

  return state.rows.filter((row) => {
    const rowYear = String(getYearFromDate(row.date));
    if (year !== 'ALL' && rowYear !== String(year)) return false;
    if (account !== 'ALL' && row.account !== account) return false;
    if (month !== 'ALL' && String(row.month) !== String(month)) return false;
    if (startDate && row.date < startDate) return false;
    if (endDate && row.date > endDate) return false;
    if (keyword) {
      const hay = `${row.account} ${row.desc} ${row.note || ''} ${row.method}`.toLowerCase();
      if (!hay.includes(keyword)) return false;
    }
    return true;
  });
}

function renderLedger() {
  const filtered = getFilteredLedgerRows();
  const sorted = [...filtered].sort((a, b) => {
    if (b.date !== a.date) return b.date.localeCompare(a.date);
    return b.id - a.id;
  });

  let sumCash = 0;
  let sumCard = 0;
  filtered.forEach((r) => {
    const amt = Number(r.amount) || 0;
    if (r.method === '현금') sumCash += amt;
    else sumCard += amt;
  });
  const sumTotal = sumCash + sumCard;

  document.getElementById('ledgerTotalCount').textContent = `${filtered.length}건`;
  document.getElementById('ledgerSumSub').textContent =
    `현금 ${formatNumber(sumCash)}원 / 카드 ${formatNumber(sumCard)}원 (검색합계 ${formatNumber(sumTotal)}원)`;

  const visibleRows = sorted.slice(0, state.ledgerFilter.limitCount);
  const tbody = document.getElementById('ledgerTableBody');

  if (visibleRows.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center; padding: 48px 16px; color: var(--text-muted); font-weight: 600;">
          조건에 해당하는 지출 내역이 없습니다.
        </td>
      </tr>
    `;
  } else {
    tbody.innerHTML = visibleRows
      .map((row) => {
        const escapedDesc = String(row.desc || '').replace(/"/g, '&quot;');
        const escapedNote = String(row.note || '').replace(/"/g, '&quot;');

        return `
          <tr data-id="${row.id}">
            <td>
              <div class="col-month-badge">${row.month}월</div>
            </td>
            <td>
              <div class="date-cell-wrap">
                <input type="date" class="row-input row-date-input" data-field="date" value="${row.date}">
              </div>
            </td>
            <td>
              <select class="row-select row-account-select" data-field="account">
                ${state.accounts
                  .map(
                    (acc) =>
                      `<option value="${acc.name}" ${acc.name === row.account ? 'selected' : ''}>${acc.name}</option>`
                  )
                  .join('')}
              </select>
            </td>
            <td>
              <input type="text" class="row-input row-desc-input" data-field="desc" value="${escapedDesc}">
            </td>
            <td>
              <div class="payment-cell-group">
                <select class="row-select row-method-select" data-field="method">
                  <option value="카드" ${row.method === '카드' ? 'selected' : ''}>카드</option>
                  <option value="현금" ${row.method === '현금' ? 'selected' : ''}>현금</option>
                </select>
                <input type="number" min="0" max="60" class="row-input row-inst-input" data-field="installment" value="${row.installment || 0}">
                <span class="inst-unit">개월</span>
              </div>
            </td>
            <td>
              <input type="text" class="row-input row-amount-input" data-field="amount" value="${formatNumber(row.amount)}">
            </td>
            <td>
              <div style="display:flex; align-items:center; justify-content:center; gap:6px;">
                <input type="text" class="row-input row-note-input" data-field="note" value="${escapedNote}">
                <button type="button" class="btn-delete-row" data-delete-id="${row.id}" title="내역 삭제">✕</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  const footerInfo = document.getElementById('ledgerFooterInfo');
  const btnLoadMore = document.getElementById('btnLoadMore');
  footerInfo.textContent = `총 ${filtered.length}건 중 ${visibleRows.length}건 표시 중`;
  if (filtered.length > visibleRows.length) {
    btnLoadMore.style.display = 'inline-flex';
    btnLoadMore.textContent = `더보기 (+100건 / 전체 ${filtered.length}건)`;
  } else {
    btnLoadMore.style.display = 'none';
  }
}

function handleLedgerInlineEvents() {
  const tbody = document.getElementById('ledgerTableBody');
  if (!tbody) return;

  tbody.addEventListener('input', (e) => {
    const target = e.target;
    if (target.dataset.field === 'amount') {
      const raw = target.value.replace(/[^\d-]/g, '');
      if (raw) {
        const num = parseInt(raw, 10);
        target.value = isNaN(num) ? '' : num.toLocaleString('ko-KR');
      }
    }
  });

  tbody.addEventListener('change', (e) => {
    const target = e.target;
    const tr = target.closest('tr[data-id]');
    if (!tr) return;
    const id = parseInt(tr.dataset.id, 10);
    const field = target.dataset.field;
    if (!field) return;

    const rowObj = state.rows.find((r) => r.id === id);
    if (!rowObj) return;

    if (field === 'date') {
      rowObj.date = target.value;
      rowObj.month = getMonthFromDate(target.value);
      tr.querySelector('.col-month-badge').textContent = `${rowObj.month}월`;
    } else if (field === 'account') {
      rowObj.account = target.value;
    } else if (field === 'desc') {
      rowObj.desc = target.value.trim();
    } else if (field === 'method') {
      rowObj.method = target.value;
    } else if (field === 'installment') {
      rowObj.installment = Math.max(0, parseInt(target.value, 10) || 0);
      target.value = rowObj.installment;
    } else if (field === 'amount') {
      const raw = String(target.value).replace(/[^\d-]/g, '');
      const parsed = parseInt(raw, 10) || 0;
      rowObj.amount = parsed;
      target.value = formatNumber(parsed);
    } else if (field === 'note') {
      rowObj.note = target.value.trim();
    }

    saveState();
    const filtered = getFilteredLedgerRows();
    let sumCash = 0;
    let sumCard = 0;
    filtered.forEach((r) => {
      const amt = Number(r.amount) || 0;
      if (r.method === '현금') sumCash += amt;
      else sumCard += amt;
    });
    document.getElementById('ledgerSumSub').textContent =
      `현금 ${formatNumber(sumCash)}원 / 카드 ${formatNumber(sumCard)}원 (검색합계 ${formatNumber(sumCash + sumCard)}원)`;
  });

  tbody.addEventListener('click', (e) => {
    const delBtn = e.target.closest('[data-delete-id]');
    if (!delBtn) return;
    const id = parseInt(delBtn.dataset.deleteId, 10);
    state.rows = state.rows.filter((r) => r.id !== id);
    saveState();
    renderLedger();
    showToast('지출 내역이 삭제되었습니다.');
  });
}

function setupEntryForm() {
  const form = document.getElementById('singleEntryForm');
  const methodSelect = document.getElementById('entryMethod');
  const instInput = document.getElementById('entryInstallment');
  const amountInput = document.getElementById('entryAmount');

  // 숫자 입력 시 천단위마다 자동으로 ,(콤마) 표시
  if (amountInput) {
    amountInput.addEventListener('input', () => {
      const raw = amountInput.value.replace(/[^\d]/g, '');
      if (!raw) {
        amountInput.value = '';
        return;
      }
      const num = parseInt(raw, 10);
      amountInput.value = isNaN(num) ? '' : num.toLocaleString('ko-KR');
    });
  }

  methodSelect.addEventListener('change', () => {
    if (methodSelect.value === '현금') {
      instInput.value = 0;
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const dateVal = document.getElementById('entryDate').value;
    const accountVal = document.getElementById('entryAccount').value;
    const descVal = document.getElementById('entryDesc').value.trim();
    const methodVal = document.getElementById('entryMethod').value;
    const instVal = parseInt(document.getElementById('entryInstallment').value, 10) || 0;
    const amountRaw = String(document.getElementById('entryAmount').value).replace(/[^\d-]/g, '');
    const amountVal = parseInt(amountRaw, 10);

    if (!dateVal) {
      showToast('날짜를 선택해주세요.');
      return;
    }
    if (!accountVal) {
      showToast('등록된 계정과목이 없습니다. 상단 [⚙️ 설정]에서 계정을 먼저 추가해주세요.');
      return;
    }
    if (!descVal) {
      showToast('적요(사용처/상세내역)를 입력해주세요.');
      document.getElementById('entryDesc').focus();
      return;
    }
    if (isNaN(amountVal) || amountVal === 0) {
      showToast('금액을 올바르게 입력해주세요.');
      document.getElementById('entryAmount').focus();
      return;
    }

    const nextId = state.rows.reduce((max, r) => Math.max(max, r.id || 0), 0) + 1;
    const monthVal = getMonthFromDate(dateVal);
    const yearVal = getYearFromDate(dateVal);

    const newRow = {
      id: nextId,
      month: monthVal,
      date: dateVal,
      account: accountVal,
      desc: descVal,
      method: methodVal,
      installment: methodVal === '현금' ? 0 : Math.max(0, instVal),
      amount: amountVal,
      note: instVal >= 2 ? `카드 ${instVal}개월 할부` : ''
    };

    state.rows.push(newRow);
    state.selectedYear = yearVal;
    state.selectedMonth = monthVal;
    saveState();

    document.getElementById('entryDesc').value = '';
    document.getElementById('entryAmount').value = '';
    document.getElementById('entryInstallment').value = '0';

    renderLedger();
    renderYearDropdown();
    showToast(`'${descVal}' (${formatNumber(amountVal)}원) 내역이 추가되었습니다.`);
  });
}

function handleExcelFile(file) {
  if (!file) return;
  const statusEl = document.getElementById('uploadStatusText');
  statusEl.textContent = `⏳ '${file.name}' 파일 분석 중...`;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: 'array' });

      const targetSheetName =
        workbook.SheetNames.find((n) => n.includes('자료입력')) || workbook.SheetNames[0];
      const sheet = workbook.Sheets[targetSheetName];
      const aoa = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

      let headerRowIdx = -1;
      let colMap = {
        date: -1,
        account: -1,
        desc: -1,
        subDesc: -1,
        method: -1,
        installment: -1,
        amount: -1,
        note: -1
      };

      for (let i = 0; i < Math.min(30, aoa.length); i++) {
        const row = aoa[i].map((c) => String(c || '').trim());
        const dateIdx = row.findIndex((c) => c === '날짜' || c.includes('날짜'));
        const accIdx = row.findIndex((c) => c === '계정' || c === '계정과목');
        if (dateIdx !== -1 && accIdx !== -1) {
          headerRowIdx = i;
          colMap.date = dateIdx;
          colMap.account = accIdx;
          colMap.desc = row.findIndex((c) => c === '적요' || c.includes('적요'));
          colMap.method = row.findIndex((c) => c.includes('결제수단') || c === '결제');
          colMap.installment = row.findIndex((c) => c.includes('할부') || c.includes('개월'));
          colMap.amount = row.findIndex((c) => c === '금액' || c.includes('금액'));
          colMap.note = row.findIndex((c) => c === '비고' || c.includes('비고'));
          if (colMap.desc !== -1 && colMap.method > colMap.desc + 1) {
            colMap.subDesc = colMap.desc + 1;
          }
          break;
        }
      }

      if (headerRowIdx === -1) {
        statusEl.textContent = '❌ 파일에서 [날짜 / 계정 / 적요 / 금액] 헤더를 찾지 못했습니다.';
        showToast('엑셀 양식의 컬럼 헤더(날짜, 계정, 적요, 금액)를 확인해주세요.');
        return;
      }

      const parsedRows = [];
      for (let r = headerRowIdx + 1; r < aoa.length; r++) {
        const row = aoa[r];
        if (!row || row.length === 0) continue;
        const dateStr = normalizeDateValue(row[colMap.date]);
        const accountStr = String(row[colMap.account] || '').trim();
        if (!dateStr || !accountStr) continue;

        const desc1 = colMap.desc !== -1 ? String(row[colMap.desc] || '').trim() : '';
        const desc2 = colMap.subDesc !== -1 ? String(row[colMap.subDesc] || '').trim() : '';
        const fullDesc = desc2 ? `${desc1} (${desc2})` : desc1;

        const methodStr =
          colMap.method !== -1 && String(row[colMap.method] || '').trim()
            ? String(row[colMap.method]).trim()
            : '카드';
        const instNum =
          colMap.installment !== -1 ? parseInt(row[colMap.installment], 10) || 0 : 0;
        const rawAmt =
          colMap.amount !== -1
            ? String(row[colMap.amount] || '0').replace(/,/g, '')
            : '0';
        const amtNum = parseFloat(rawAmt) || 0;
        const noteStr = colMap.note !== -1 ? String(row[colMap.note] || '').trim() : '';

        parsedRows.push({
          id: parsedRows.length + 1,
          month: getMonthFromDate(dateStr),
          date: dateStr,
          account: accountStr,
          desc: fullDesc,
          method: methodStr.includes('현금') ? '현금' : '카드',
          installment: Math.max(0, instNum),
          amount: amtNum,
          note: noteStr
        });
      }

      if (parsedRows.length === 0) {
        statusEl.textContent = '⚠️ 인식된 지출 내역이 0건입니다.';
        return;
      }

      state.rows = parsedRows;
      // 업로드된 엑셀에 신규 계정이 포함되어 있다면 자동으로 계정 목록에 등록
      parsedRows.forEach((r) => {
        if (r.account && !state.accounts.some((a) => a.name === r.account)) {
          const tpl = DEFAULT_ACCOUNTS[state.accounts.length % DEFAULT_ACCOUNTS.length];
          state.accounts.push({
            no: state.accounts.length + 1,
            name: r.account,
            limit: 0,
            patternType: tpl.patternType,
            bgColor: tpl.bgColor,
            fgColor: tpl.fgColor
          });
        }
      });
      const years = parsedRows.map((r) => getYearFromDate(r.date));
      state.selectedYear = Math.max(...years);
      const months = parsedRows
        .filter((r) => getYearFromDate(r.date) === state.selectedYear)
        .map((r) => r.month);
      state.selectedMonth = months.length > 0 ? Math.max(...months) : 10;
      saveState();

      statusEl.textContent = `✅ '${file.name}' [${targetSheetName}]에서 ${parsedRows.length}건 업로드 완료!`;
      populateAccountSelects();
      renderYearDropdown();
      renderLedger();
      renderDashboard();
      renderBriefingPage();
      showToast(`총 ${parsedRows.length}건의 지출 내역을 성공적으로 불러왔습니다.`);
    } catch (err) {
      console.error(err);
      statusEl.textContent = '❌ 파일 처리 중 오류가 발생했습니다.';
      showToast('엑셀 파일을 읽는 중 오류가 발생했습니다.');
    }
  };
  reader.readAsArrayBuffer(file);
}

function normalizeDateValue(val) {
  if (!val) return '';
  if (val instanceof Date && !isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  if (typeof val === 'number' && val > 35000 && val < 60000) {
    const utc_days = Math.floor(val - 25569);
    const date_info = new Date(utc_days * 86400 * 1000);
    const y = date_info.getUTCFullYear();
    const m = String(date_info.getUTCMonth() + 1).padStart(2, '0');
    const d = String(date_info.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const str = String(val).trim();
  if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(str)) {
    const [y, m, d] = str.split('-');
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  if (/^\d{4}\.\d{1,2}\.\d{1,2}/.test(str)) {
    const parts = str.split('.');
    return `${parts[0]}-${parts[1].trim().padStart(2, '0')}-${parts[2].trim().padStart(2, '0')}`;
  }
  return '';
}

function exportToExcel() {
  if (typeof XLSX === 'undefined') {
    showToast('엑셀 라이브러리를 불러오는 중입니다.');
    return;
  }

  const isPage4 = document.getElementById('page4')?.classList.contains('active');
  if (isPage4) {
    exportParkingToExcel();
    return;
  }

  const isPage2 = document.getElementById('page2')?.classList.contains('active');

  // [2페이지에서 다운로드 시]: 현재 필터링된 원장 명세표(빨간색 박스 목록) 다운로드
  if (isPage2) {
    const filteredRows = getFilteredLedgerRows();
    const sorted = [...filteredRows].sort((a, b) => {
      if (b.date !== a.date) return b.date.localeCompare(a.date);
      return b.id - a.id;
    });

    let sumCash = 0;
    let sumCard = 0;
    sorted.forEach((r) => {
      const amt = Number(r.amount) || 0;
      if (r.method === '현금') sumCash += amt;
      else sumCard += amt;
    });
    const sumTotal = sumCash + sumCard;

    const wb = XLSX.utils.book_new();

    // 조건 요약 설명 구성
    const yearDesc = state.ledgerFilter.year === 'ALL' ? '전체년도' : `${state.ledgerFilter.year}년`;
    const monthDesc = state.ledgerFilter.month === 'ALL' ? '전체월' : `${state.ledgerFilter.month}월`;
    const accDesc = state.ledgerFilter.account === 'ALL' ? `전체계정(${state.accounts.length}개)` : state.ledgerFilter.account;
    const periodDesc = (state.ledgerFilter.startDate || state.ledgerFilter.endDate)
      ? `${state.ledgerFilter.startDate || '~'} ~ ${state.ledgerFilter.endDate || '~'}`
      : '전체기간';
    const searchDesc = state.ledgerFilter.search ? `"${state.ledgerFilter.search}"` : '없음';

    const ledgerAoA = [
      ['자료입력 원장 명세표 (조회 결과)'],
      [`조회조건: ${yearDesc} | ${monthDesc} | ${accDesc} | 기간: ${periodDesc} | 검색어: ${searchDesc}`],
      [`검색합계: 총 ${sorted.length}건 | 현금 ${formatNumber(sumCash)}원 | 카드 ${formatNumber(sumCard)}원 | 합계 ${formatNumber(sumTotal)}원`],
      [],
      ['No.', '월', '날짜', '계정과목', '적요 (상세내역)', '결제수단', '할부(개월)', '금액(원)', '비고']
    ];

    sorted.forEach((r, idx) => {
      ledgerAoA.push([
        idx + 1,
        `${r.month}월`,
        r.date,
        r.account,
        r.desc,
        r.method,
        r.installment && r.installment >= 2 ? `${r.installment}개월` : '일시불',
        r.amount,
        r.note || ''
      ]);
    });

    ledgerAoA.push([
      '합계',
      '',
      '',
      '',
      `총 ${sorted.length}건`,
      `현금 ${formatNumber(sumCash)} / 카드 ${formatNumber(sumCard)}`,
      '',
      sumTotal,
      ''
    ]);

    const ws = XLSX.utils.aoa_to_sheet(ledgerAoA);
    ws['!cols'] = [
      { wch: 6 },  // No.
      { wch: 8 },  // 월
      { wch: 12 }, // 날짜
      { wch: 16 }, // 계정과목
      { wch: 34 }, // 적요
      { wch: 10 }, // 결제수단
      { wch: 12 }, // 할부
      { wch: 15 }, // 금액
      { wch: 22 }  // 비고
    ];

    const sheetName = state.ledgerFilter.month !== 'ALL'
      ? `${state.ledgerFilter.month}월_원장명세표`
      : '원장명세표_조회결과';
    XLSX.utils.book_append_sheet(wb, ws, sheetName);

    const fileNameMonth = state.ledgerFilter.month !== 'ALL' ? `_${state.ledgerFilter.month}월` : '';
    const fileName = `가계부_원장명세표_${state.selectedYear}년${fileNameMonth}_(${sorted.length}건).xlsx`;
    XLSX.writeFile(wb, fileName);
    showToast(`조회된 원장 명세표 (${sorted.length}건)가 엑셀로 다운로드되었습니다.`);
    return;
  }

  // [1페이지에서 다운로드 시]: 기존 월별 지출현황 요약 + 전체 원장 다운로드
  const wb = XLSX.utils.book_new();

  const isAnnual = state.selectedMonth === 0;
  const targetM = isAnnual ? 10 : state.selectedMonth;
  const monthRows = state.rows.filter(
    (r) => getYearFromDate(r.date) === state.selectedYear && r.month === targetM
  );

  const summaryAoA = [
    [`${state.selectedYear}년 ${targetM}월 계정별 지출 및 소진율 현황`],
    ['번호', '계정과목', '월 한도', '현금 지출', '카드 지출', '당월 합계', '과부족(남은금액)', '소진율(%)']
  ];

  state.accounts.forEach((acc) => {
    const rowsAcc = monthRows.filter((r) => r.account === acc.name);
    let cash = 0;
    let card = 0;
    rowsAcc.forEach((r) => {
      if (r.method === '현금') cash += Number(r.amount) || 0;
      else card += Number(r.amount) || 0;
    });
    const spent = cash + card;
    const diff = acc.limit - spent;
    const rate = acc.limit > 0 ? Number(((spent / acc.limit) * 100).toFixed(1)) : 0;
    summaryAoA.push([acc.no, acc.name, acc.limit, cash, card, spent, diff, rate]);
  });

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryAoA);
  XLSX.utils.book_append_sheet(wb, wsSummary, `${targetM}월_지출현황`);

  const ledgerAoA = [
    ['no.', '월', '날짜', '계정', '적요', '결제수단', '할부', '금액', '비고']
  ];
  const sortedAsc = [...state.rows].sort((a, b) => a.date.localeCompare(b.date));
  sortedAsc.forEach((r, idx) => {
    ledgerAoA.push([
      idx + 1,
      r.month,
      r.date,
      r.account,
      r.desc,
      r.method,
      r.installment || '',
      r.amount,
      r.note || ''
    ]);
  });

  const wsLedger = XLSX.utils.aoa_to_sheet(ledgerAoA);
  XLSX.utils.book_append_sheet(wb, wsLedger, '자료입력_전체');

  XLSX.writeFile(wb, `가계부_지출현황_${state.selectedYear}년_${targetM}월.xlsx`);
  showToast(`가계부_지출현황_${state.selectedYear}년_${targetM}월.xlsx 파일이 다운로드되었습니다.`);
}

function downloadUploadTemplate() {
  if (typeof XLSX === 'undefined') {
    showToast('엑셀 라이브러리를 불러오는 중입니다. 잠시 후 다시 시도해주세요.');
    return;
  }

  const wb = XLSX.utils.book_new();

  // [사용자 지정 양식]: 1~3행 공백, 4행에 컬럼 헤더 배치
  // ,,,날짜,계정,적요,,결제수단,할부개월,금액,비고
  const templateAoA = [
    [],
    [],
    [],
    ['', '', '', '날짜', '계정', '적요', '세부적요(선택)', '결제수단', '할부개월', '금액', '비고'],
    ['', '', '', '2026-11-01', '식대', '구내식당', '점심식사', '카드', 0, 9000, '예시 데이터입니다.'],
    ['', '', '', '2026-11-02', '교통비', '지하철', '대중교통', '카드', 0, 1500, ''],
    ['', '', '', '2026-11-03', '쇼핑', '무신사', '겨울외투', '카드', 3, 150000, '3개월 할부'],
    ['', '', '', '2026-11-04', '식자재', '이마트', '과일 및 채소', '카드', 0, 32400, ''],
    ['', '', '', '2026-11-05', '공과금', '아파트관리비', '10월분', '카드', 0, 174570, ''],
    ['', '', '', '2026-11-06', '기타', '세탁소', '드라이클리닝', '현금', 0, 15000, '']
  ];

  const ws = XLSX.utils.aoa_to_sheet(templateAoA);

  // 깔끔한 열 너비 자동 설정 (전문가 스타일)
  ws['!cols'] = [
    { wch: 4 },  // A
    { wch: 4 },  // B
    { wch: 4 },  // C
    { wch: 14 }, // D: 날짜
    { wch: 16 }, // E: 계정
    { wch: 22 }, // F: 적요
    { wch: 18 }, // G: 세부적요(선택)
    { wch: 12 }, // H: 결제수단
    { wch: 10 }, // I: 할부개월
    { wch: 14 }, // J: 금액
    { wch: 20 }  // K: 비고
  ];

  XLSX.utils.book_append_sheet(wb, ws, '자료입력');

  // 계정과목 목록 안내 시트 (현재 등록된 계정과목 및 월 한도 참고용)
  const guideAoA = [
    ['계정번호', '계정과목명', '설정된 월 한도(원)', '안내사항'],
    ...state.accounts.map((a) => [a.no, a.name, a.limit, '가계부 시스템 등록 계정']),
    [],
    ['💡 팁', '새로운 계정명을 입력해도 업로드 시 시스템에 자동으로 신규 등록됩니다.', '', '']
  ];
  const wsGuide = XLSX.utils.aoa_to_sheet(guideAoA);
  wsGuide['!cols'] = [{ wch: 10 }, { wch: 18 }, { wch: 18 }, { wch: 50 }];
  XLSX.utils.book_append_sheet(wb, wsGuide, '계정과목_안내');

  XLSX.writeFile(wb, '가계부_업로드양식.xlsx');
  showToast('📥 엑셀 업로드양식(가계부_업로드양식.xlsx)이 다운로드되었습니다.');
}

function setupLimitModal() {
  const modal = document.getElementById('limitModal');
  const btnOpen = document.getElementById('btnOpenLimitModal');
  const btnClose = document.getElementById('btnCloseLimitModal');
  const btnSave = document.getElementById('btnSaveLimits');
  const body = document.getElementById('limitModalBody');
  const startDayInput = document.getElementById('settingCardStartDay');
  const endDayInput = document.getElementById('settingCardEndDay');
  const previewText = document.getElementById('cardPeriodPreviewText');
  const newAccNameInput = document.getElementById('newAccountNameInput');
  const newAccLimitInput = document.getElementById('newAccountLimitInput');
  const btnAddAcc = document.getElementById('btnAddNewAccount');

  function updatePreviewText() {
    const sDay = Math.min(31, Math.max(1, parseInt(startDayInput.value, 10) || 3));
    const eDay = Math.min(31, Math.max(1, parseInt(endDayInput.value, 10) || 2));
    const curM = state.selectedMonth === 0 ? 10 : state.selectedMonth;
    const nextM = curM === 12 ? 1 : curM + 1;
    if (previewText) {
      previewText.textContent = `* 설정된 기간(예: ${curM}/${sDay} ~ ${nextM}/${eDay}) 내 카드 할부 이용분은 다음달(${nextM}월) 카드결제일로 집계됩니다.`;
    }
  }

  startDayInput.addEventListener('input', () => {
    const sDay = Math.min(31, Math.max(1, parseInt(startDayInput.value, 10) || 1));
    endDayInput.value = sDay === 1 ? 31 : sDay - 1;
    updatePreviewText();
  });

  endDayInput.addEventListener('input', () => {
    updatePreviewText();
  });

  // 새 계정 한도 입력칸 천단위 콤마 자동 포맷팅
  if (newAccLimitInput) {
    newAccLimitInput.addEventListener('input', () => {
      const raw = newAccLimitInput.value.replace(/[^\d]/g, '');
      newAccLimitInput.value = raw ? parseInt(raw, 10).toLocaleString('ko-KR') : '';
    });
  }

  function syncCurrentLimitInputsToState() {
    body.querySelectorAll('.limit-edit-input').forEach((inp) => {
      const idx = parseInt(inp.dataset.idx, 10);
      if (state.accounts[idx]) {
        const raw = String(inp.value).replace(/[^\d]/g, '');
        state.accounts[idx].limit = Math.max(0, parseInt(raw, 10) || 0);
      }
    });
  }

  function renumberAccounts() {
    state.accounts.forEach((acc, i) => {
      acc.no = i + 1;
    });
  }

  function getFallbackAccountName(excludeIdx) {
    const etcAcc = state.accounts.find((a, i) => i !== excludeIdx && a.name === '기타');
    if (etcAcc) return etcAcc.name;
    const firstAvailable = state.accounts.find((a, i) => i !== excludeIdx);
    return firstAvailable ? firstAvailable.name : '기타';
  }

  function updateModalLimitTotal() {
    const totalEl = document.getElementById('modalLimitTotalAmount');
    if (!totalEl) return;
    let sum = 0;
    const inputs = body.querySelectorAll('.limit-edit-input');
    if (inputs.length > 0) {
      inputs.forEach((inp) => {
        const raw = inp.value.replace(/[^\d]/g, '');
        sum += parseInt(raw, 10) || 0;
      });
    } else {
      sum = state.accounts.reduce((acc, a) => acc + (parseInt(a.limit, 10) || 0), 0);
    }
    totalEl.textContent = `${sum.toLocaleString('ko-KR')}원`;
  }

  function renderLimitModalAccounts() {
    const modalTitle = document.getElementById('modalAccountHeaderTitle');
    if (modalTitle) {
      modalTitle.textContent =
        state.accounts.length > 0
          ? `⚙️ 계정별 월 한도 설정 (1~${state.accounts.length}번 계정)`
          : `⚙️ 계정별 월 한도 설정 (0개 계정)`;
    }

    if (state.accounts.length === 0) {
      body.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 36px 16px; color: var(--text-muted); font-weight: 600; background: #f8fafc; border-radius: 10px; border: 1px dashed #cbd5e1;">
          등록된 계정과목이 없습니다.<br>위 <strong>[➕ 새 계정과목 추가]</strong>에서 계정을 등록하거나 상단 <strong>[📂 데이터 복원]</strong>으로 백업 자료를 불러오세요.
        </div>
      `;
      updateModalLimitTotal();
      return;
    }

    body.innerHTML = state.accounts
      .map((acc, idx) => {
        const usedCount = state.rows.filter((r) => r.account === acc.name).length;
        const escapedName = String(acc.name).replace(/"/g, '&quot;');
        const fallbackName = getFallbackAccountName(idx);

        return `
          <div class="form-group modal-acc-item" data-idx="${idx}">
            <div class="modal-acc-label-row">
              <label>
                <span>${acc.no}. ${acc.name} / 월 한도 (원)</span>
              </label>
              <div class="modal-acc-actions">
                <button type="button" class="btn-acc-mini" data-action="start-rename" data-idx="${idx}" title="계정명 수정 (원장 내역 자동 연동)">✏️ 수정</button>
                <button type="button" class="btn-acc-mini btn-acc-del" data-action="start-delete" data-idx="${idx}" title="계정 삭제">🗑️ 삭제</button>
              </div>
            </div>

            <!-- 인라인 계정명 수정 영역 -->
            <div class="acc-inline-box" id="renameBox_${idx}" style="display:none;">
              <input type="text" class="form-control acc-rename-input" id="renameInput_${idx}" value="${escapedName}" placeholder="새 계정명 입력">
              <button type="button" class="btn-acc-confirm" data-action="confirm-rename" data-idx="${idx}">변경</button>
              <button type="button" class="btn-acc-cancel" data-action="cancel-box" data-idx="${idx}">취소</button>
            </div>

            <!-- 인라인 계정 삭제 확인 영역 -->
            <div class="acc-inline-box acc-del-box" id="deleteBox_${idx}" style="display:none;">
              <div class="del-warn-text">
                ${
                  usedCount > 0
                    ? `⚠️ 등록된 지출 내역 <strong>${usedCount}건</strong>이 <strong>'${fallbackName}'</strong> 계정으로 자동 이동됩니다. 삭제할까요?`
                    : `등록된 지출 내역이 없습니다. '${acc.name}' 계정을 삭제할까요?`
                }
              </div>
              <div class="del-btn-group">
                <button type="button" class="btn-acc-confirm-del" data-action="confirm-delete" data-idx="${idx}">삭제 확인</button>
                <button type="button" class="btn-acc-cancel" data-action="cancel-box" data-idx="${idx}">취소</button>
              </div>
            </div>

            <input type="text" inputmode="numeric" class="form-control limit-edit-input" data-idx="${idx}" value="${formatNumber(acc.limit)}">
          </div>
        `;
      })
      .join('');

    updateModalLimitTotal();
  }

  // 모달 내부 입력 및 버튼 이벤트 위임
  body.addEventListener('input', (e) => {
    const target = e.target;
    if (target.classList.contains('limit-edit-input')) {
      const raw = target.value.replace(/[^\d]/g, '');
      target.value = raw ? parseInt(raw, 10).toLocaleString('ko-KR') : '';
      updateModalLimitTotal();
    }
  });

  body.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const idx = parseInt(btn.dataset.idx, 10);
    if (isNaN(idx) || !state.accounts[idx]) return;

    if (action === 'start-rename') {
      const rBox = document.getElementById(`renameBox_${idx}`);
      const dBox = document.getElementById(`deleteBox_${idx}`);
      if (dBox) dBox.style.display = 'none';
      if (rBox) {
        rBox.style.display = 'flex';
        const inp = document.getElementById(`renameInput_${idx}`);
        if (inp) {
          inp.focus();
          inp.select();
        }
      }
    } else if (action === 'start-delete') {
      if (state.accounts.length <= 1) {
        showToast('최소 1개의 계정과목은 유지되어야 합니다.');
        return;
      }
      const rBox = document.getElementById(`renameBox_${idx}`);
      const dBox = document.getElementById(`deleteBox_${idx}`);
      if (rBox) rBox.style.display = 'none';
      if (dBox) dBox.style.display = 'flex';
    } else if (action === 'cancel-box') {
      const rBox = document.getElementById(`renameBox_${idx}`);
      const dBox = document.getElementById(`deleteBox_${idx}`);
      if (rBox) rBox.style.display = 'none';
      if (dBox) dBox.style.display = 'none';
    } else if (action === 'confirm-rename') {
      syncCurrentLimitInputsToState();
      const inp = document.getElementById(`renameInput_${idx}`);
      const newName = (inp ? inp.value : '').trim();
      const oldName = state.accounts[idx].name;

      if (!newName) {
        showToast('변경할 계정명을 입력해주세요.');
        return;
      }
      if (newName === oldName) {
        const rBox = document.getElementById(`renameBox_${idx}`);
        if (rBox) rBox.style.display = 'none';
        return;
      }
      if (state.accounts.some((a, i) => i !== idx && a.name === newName)) {
        showToast(`'${newName}' 계정이 이미 존재합니다.`);
        return;
      }

      // 1) 계정명 변경
      state.accounts[idx].name = newName;
      // 2) 기존 원장 내역(state.rows)의 계정명 일괄 자동 업데이트
      let updatedCount = 0;
      state.rows.forEach((r) => {
        if (r.account === oldName) {
          r.account = newName;
          updatedCount++;
        }
      });
      if (state.ledgerFilter.account === oldName) {
        state.ledgerFilter.account = newName;
      }

      saveState();
      populateAccountSelects();
      renderLimitModalAccounts();
      renderDashboard();
      renderLedger();
      renderBriefingPage();
      showToast(`계정명이 '${oldName}' → '${newName}'(으)로 변경되었습니다. (원장 ${updatedCount}건 자동 연동)`);
    } else if (action === 'confirm-delete') {
      if (state.accounts.length <= 1) {
        showToast('최소 1개의 계정과목은 유지되어야 합니다.');
        return;
      }
      syncCurrentLimitInputsToState();
      const deletedAcc = state.accounts[idx];
      const fallbackName = getFallbackAccountName(idx);

      // 기존 원장 내역이 있으면 대체 계정(기타 등)으로 안전하게 이동
      let migratedCount = 0;
      state.rows.forEach((r) => {
        if (r.account === deletedAcc.name) {
          r.account = fallbackName;
          migratedCount++;
        }
      });
      if (state.ledgerFilter.account === deletedAcc.name) {
        state.ledgerFilter.account = 'ALL';
      }

      state.accounts.splice(idx, 1);
      renumberAccounts();
      saveState();
      populateAccountSelects();
      renderLimitModalAccounts();
      renderDashboard();
      renderLedger();
      renderBriefingPage();

      if (migratedCount > 0) {
        showToast(`'${deletedAcc.name}' 계정이 삭제되었으며, 기존 ${migratedCount}건의 내역이 '${fallbackName}' 계정으로 안전하게 이동되었습니다.`);
      } else {
        showToast(`'${deletedAcc.name}' 계정이 삭제되었습니다.`);
      }
    }
  });

  // 새 계정과목 추가 기능
  function handleAddNewAccount() {
    if (!newAccNameInput) return;
    syncCurrentLimitInputsToState();

    const newName = newAccNameInput.value.trim();
    if (!newName) {
      showToast('추가할 계정명을 입력해주세요.');
      newAccNameInput.focus();
      return;
    }
    if (state.accounts.some((a) => a.name === newName)) {
      showToast(`'${newName}' 계정이 이미 존재합니다.`);
      newAccNameInput.focus();
      return;
    }

    const rawLimit = newAccLimitInput ? newAccLimitInput.value.replace(/[^\d]/g, '') : '0';
    const newLimit = Math.max(0, parseInt(rawLimit, 10) || 0);
    const tpl = DEFAULT_ACCOUNTS[state.accounts.length % DEFAULT_ACCOUNTS.length];

    state.accounts.push({
      no: state.accounts.length + 1,
      name: newName,
      limit: newLimit,
      patternType: tpl.patternType,
      bgColor: tpl.bgColor,
      fgColor: tpl.fgColor
    });

    newAccNameInput.value = '';
    if (newAccLimitInput) newAccLimitInput.value = '';

    saveState();
    populateAccountSelects();
    renderLimitModalAccounts();
    renderDashboard();
    renderLedger();
    renderBriefingPage();

    body.scrollTop = body.scrollHeight;
    showToast(`'${state.accounts.length}. ${newName}' 계정이 추가되었습니다.`);
  }

  if (btnAddAcc) {
    btnAddAcc.addEventListener('click', handleAddNewAccount);
  }
  if (newAccNameInput) {
    newAccNameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleAddNewAccount();
      }
    });
  }
  if (newAccLimitInput) {
    newAccLimitInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleAddNewAccount();
      }
    });
  }

  function openModal() {
    startDayInput.value = state.settings?.cardStartDay || 3;
    endDayInput.value = state.settings?.cardEndDay || 2;
    updatePreviewText();
    renderLimitModalAccounts();
    modal.classList.add('open');
  }

  btnOpen.addEventListener('click', openModal);
  btnClose.addEventListener('click', () => modal.classList.remove('open'));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.remove('open');
  });

  btnSave.addEventListener('click', () => {
    state.settings.cardStartDay = Math.min(31, Math.max(1, parseInt(startDayInput.value, 10) || 3));
    state.settings.cardEndDay = Math.min(31, Math.max(1, parseInt(endDayInput.value, 10) || 2));

    syncCurrentLimitInputsToState();
    saveState();
    populateAccountSelects();
    renderDashboard();
    renderBriefingPage();
    modal.classList.remove('open');
    showToast('카드 이용기간 및 계정별 월 한도 설정이 저장되었습니다.');
  });
}

function setupViewModeToggle() {
  const btnSplit = document.getElementById('btnViewSplit');
  const btnCards = document.getElementById('btnViewCards');
  const splitGrid = document.getElementById('analysisSplitGrid');
  const cardsGrid = document.getElementById('accountsGrid');

  btnSplit.addEventListener('click', () => {
    state.viewMode = 'split';
    btnSplit.classList.add('active');
    btnCards.classList.remove('active');
    splitGrid.style.display = 'grid';
    cardsGrid.style.display = 'none';
  });

  btnCards.addEventListener('click', () => {
    state.viewMode = 'cards';
    btnCards.classList.add('active');
    btnSplit.classList.remove('active');
    splitGrid.style.display = 'none';
    cardsGrid.style.display = 'grid';
  });
}

/* ========================================================
   PAGE 3: 💡 아껴야 산다 (월별 소비 패턴 비교 분석 & 브리핑)
   ======================================================== */
function getRowsForYearMonth(y, m) {
  return state.rows.filter((r) => getYearFromDate(r.date) === y && r.month === m);
}

function renderBriefingPage() {
  const targetYear = state.selectedYear;
  const targetMonth = state.selectedMonth === 0 ? 10 : state.selectedMonth;

  // 1. 년도 드롭다운 및 월 선택 버튼 렌더링
  const briefYearSelect = document.getElementById('briefYearSelect');
  if (briefYearSelect) {
    const years = getAvailableYears();
    briefYearSelect.innerHTML = years
      .map((y) => `<option value="${y}" ${y === targetYear ? 'selected' : ''}>${y}년</option>`)
      .join('');
  }

  const briefMonthContainer = document.getElementById('briefMonthSelector');
  if (briefMonthContainer) {
    const yearRows = state.rows.filter((r) => getYearFromDate(r.date) === targetYear);
    const monthsWithData = new Set(yearRows.map((r) => r.month));
    let mHtml = '';
    for (let m = 1; m <= 12; m++) {
      const activeClass = targetMonth === m ? 'active' : '';
      const hasDataClass = monthsWithData.has(m) ? 'has-data' : '';
      mHtml += `<button type="button" class="month-btn ${activeClass} ${hasDataClass}" data-brief-month="${m}">${m}월</button>`;
    }
    briefMonthContainer.innerHTML = mHtml;
    briefMonthContainer.querySelectorAll('[data-brief-month]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedMonth = parseInt(btn.dataset.briefMonth, 10);
        renderBriefingPage();
      });
    });
  }

  // 2. 당월, 전월, 최근 3개월 데이터 집계
  const currRows = getRowsForYearMonth(targetYear, targetMonth);

  let prevY = targetYear;
  let prevM = targetMonth - 1;
  if (prevM < 1) {
    prevM = 12;
    prevY -= 1;
  }
  const prevRows = getRowsForYearMonth(prevY, prevM);

  // 최근 3개월 (M-1, M-2, M-3)
  const past3List = [];
  for (let offset = 1; offset <= 3; offset++) {
    let py = targetYear;
    let pm = targetMonth - offset;
    while (pm < 1) {
      pm += 12;
      py -= 1;
    }
    const rows = getRowsForYearMonth(py, pm);
    past3List.push({ y: py, m: pm, rows });
  }
  const activePast3 = past3List.filter((p) => p.rows.length > 0);
  const past3Divisor = activePast3.length > 0 ? activePast3.length : 1;

  const totalLimit = state.accounts.reduce((s, a) => s + (Number(a.limit) || 0), 0);
  let currTotal = 0;
  let currCash = 0;
  let currCard = 0;
  let prevTotal = 0;
  let past3SumTotal = 0;

  const accountComparisons = state.accounts.map((acc) => {
    const cRows = currRows.filter((r) => r.account === acc.name);
    const pRows = prevRows.filter((r) => r.account === acc.name);

    let cCash = 0;
    let cCard = 0;
    let topTx = null;

    cRows.forEach((r) => {
      const amt = Number(r.amount) || 0;
      if (r.method === '현금') cCash += amt;
      else cCard += amt;
      if (!topTx || amt > Number(topTx.amount)) {
        topTx = r;
      }
    });

    const cSpent = cCash + cCard;
    const pSpent = pRows.reduce((s, r) => s + (Number(r.amount) || 0), 0);

    let p3Sum = 0;
    activePast3.forEach((p) => {
      const mSpent = p.rows
        .filter((r) => r.account === acc.name)
        .reduce((s, r) => s + (Number(r.amount) || 0), 0);
      p3Sum += mSpent;
    });
    const avg3Spent = Math.round(p3Sum / past3Divisor);

    currTotal += cSpent;
    currCash += cCash;
    currCard += cCard;
    prevTotal += pSpent;
    past3SumTotal += avg3Spent;

    const limit = Number(acc.limit) || 0;
    const diffPrev = cSpent - pSpent;
    const diffAvg3 = cSpent - avg3Spent;
    const diffLimit = cSpent - limit; // 양수면 한도초과

    return {
      ...acc,
      limit,
      cSpent,
      cCash,
      cCard,
      cCount: cRows.length,
      pSpent,
      avg3Spent,
      diffPrev,
      diffAvg3,
      diffLimit,
      topTx
    };
  });

  const avg3Total = past3SumTotal;
  const totalDiffPrev = currTotal - prevTotal;
  const totalDiffAvg3 = currTotal - avg3Total;
  const pctPrev = prevTotal > 0 ? ((totalDiffPrev / prevTotal) * 100).toFixed(1) : '0.0';
  const pctAvg3 = avg3Total > 0 ? ((totalDiffAvg3 / avg3Total) * 100).toFixed(1) : '0.0';

  // 타이틀 & 상단 배지 업데이트
  document.getElementById('briefingMainTitle').textContent =
    `💡 ${targetYear}년 ${targetMonth}월 [아껴야 산다] 소비 패턴 비교 브리핑`;

  const statusBadge = document.getElementById('briefingStatusBadge');
  if (currTotal > totalLimit && currTotal > prevTotal) {
    statusBadge.className = 'badge badge-danger';
    statusBadge.textContent = '🚨 지출 급증 · 집중 관리 필요';
  } else if (currTotal > totalLimit || currTotal > avg3Total) {
    statusBadge.className = 'badge badge-warn';
    statusBadge.textContent = '⚠️ 예산 초과 주의';
  } else {
    statusBadge.className = 'badge badge-safe';
    statusBadge.textContent = '✅ 절약 양호';
  }

  // KPI 1: 당월 vs 전월
  const kpi1Val = document.getElementById('briefKpi1Val');
  kpi1Val.textContent = `${totalDiffPrev >= 0 ? '+' : '-'}${formatNumber(Math.abs(totalDiffPrev))}원`;
  kpi1Val.style.color = totalDiffPrev > 0 ? 'var(--red)' : 'var(--green)';
  document.getElementById('briefKpi1Badge').textContent =
    `${prevM}월 대비 ${totalDiffPrev >= 0 ? '▲' : '▼'} ${Math.abs(Number(pctPrev))}%`;
  document.getElementById('briefKpi1Sub').textContent =
    `당월 ${formatNumber(currTotal)}원 vs ${prevM}월 ${formatNumber(prevTotal)}원`;

  // KPI 2: 최근 3개월 평균 대비
  const kpi2Val = document.getElementById('briefKpi2Val');
  kpi2Val.textContent = `${totalDiffAvg3 >= 0 ? '+' : '-'}${formatNumber(Math.abs(totalDiffAvg3))}원`;
  kpi2Val.style.color = totalDiffAvg3 > 0 ? 'var(--red)' : 'var(--green)';
  document.getElementById('briefKpi2Badge').textContent =
    `3개월 평균 대비 ${totalDiffAvg3 >= 0 ? '▲' : '▼'} ${Math.abs(Number(pctAvg3))}%`;
  document.getElementById('briefKpi2Sub').textContent =
    `최근 ${activePast3.length}개월 월평균 ${formatNumber(avg3Total)}원`;

  // 비교 기준에 따른 정렬 ('prev' vs 'avg3')
  const isComparePrev = state.briefCompareMode === 'prev';
  const compareLabel = isComparePrev ? `지난달(${prevM}월)` : `최근 ${activePast3.length}개월 평균`;

  const sortedByIncrease = [...accountComparisons].sort((a, b) =>
    isComparePrev ? b.diffPrev - a.diffPrev : b.diffAvg3 - a.diffAvg3
  );
  const topWorst = sortedByIncrease[0];
  const topBest = [...accountComparisons].sort((a, b) =>
    isComparePrev ? a.diffPrev - b.diffPrev : a.diffAvg3 - b.diffAvg3
  )[0];

  // KPI 3: 최대 급증 계정
  const kpi3Val = document.getElementById('briefKpi3Val');
  const kpi3Sub = document.getElementById('briefKpi3Sub');
  const worstDiff = topWorst ? (isComparePrev ? topWorst.diffPrev : topWorst.diffAvg3) : 0;
  if (topWorst && worstDiff > 0) {
    kpi3Val.textContent = `${topWorst.name} (+${formatNumber(worstDiff)}원)`;
    kpi3Sub.textContent = `${compareLabel} ${formatNumber(isComparePrev ? topWorst.pSpent : topWorst.avg3Spent)}원 → 당월 ${formatNumber(topWorst.cSpent)}원`;
  } else {
    kpi3Val.textContent = '급증 계정 없음';
    kpi3Sub.textContent = `${compareLabel} 대비 모든 계정 안정`;
  }

  // KPI 4: 추천 절약 목표액 (급증 상위 3개 계정 증가분의 50% 또는 당월 지출의 20%)
  const top3Increased = sortedByIncrease.filter((a) => (isComparePrev ? a.diffPrev : a.diffAvg3) > 0).slice(0, 3);
  const savingTargetAmt = top3Increased.reduce((s, a) => s + Math.round(a.cSpent * 0.2), 0);
  document.getElementById('briefKpi4Val').textContent = `${formatNumber(savingTargetAmt)}원`;
  document.getElementById('briefKpi4Sub').textContent =
    top3Increased.length > 0
      ? `급증 상위 ${top3Increased.length}개 계정(${top3Increased.map((a) => a.name).join('·')}) 20% 감축 시`
      : '현재 소비 수준 유지 시 예산 안정';

  // 3. 요일별 지출 집계 (월=1, 화=2, 수=3, 목=4, 금=5, 토=6, 일=0)
  const weekdayOrder = [1, 2, 3, 4, 5, 6, 0];
  const weekdayNames = ['일', '월', '화', '수', '목', '금', '토'];
  const currByDow = [0, 0, 0, 0, 0, 0, 0];
  const prevByDow = [0, 0, 0, 0, 0, 0, 0];

  currRows.forEach((r) => {
    const parts = String(r.date).split('-');
    if (parts.length === 3) {
      const dt = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
      if (!isNaN(dt.getTime())) {
        currByDow[dt.getDay()] += Number(r.amount) || 0;
      }
    }
  });

  prevRows.forEach((r) => {
    const parts = String(r.date).split('-');
    if (parts.length === 3) {
      const dt = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
      if (!isNaN(dt.getTime())) {
        prevByDow[dt.getDay()] += Number(r.amount) || 0;
      }
    }
  });

  const weekendSpent = currByDow[0] + currByDow[6];
  const weekdaySpent = currTotal - weekendSpent;
  const weekendShare = currTotal > 0 ? ((weekendSpent / currTotal) * 100).toFixed(1) : '0.0';

  let peakDow = 1;
  weekdayOrder.forEach((d) => {
    if (currByDow[d] > currByDow[peakDow]) peakDow = d;
  });

  // 가장 빈번하게 결제한 계정 (습관성 소액 지출)
  const mostFrequentAcc = [...accountComparisons].sort((a, b) => b.cCount - a.cCount)[0];
  const overLimitAccounts = accountComparisons.filter((a) => a.limit > 0 && a.cSpent > a.limit);
  const cardShare = currTotal > 0 ? ((currCard / currTotal) * 100).toFixed(1) : '0.0';

  // 4. 좌측: 종합 소비 패턴 브리핑 리포트 생성
  document.getElementById('briefingPeriodTag').textContent =
    `${targetYear}년 ${targetMonth}월 vs ${compareLabel}`;

  const insightsEl = document.getElementById('briefingInsightsList');
  const compareDiff = isComparePrev ? totalDiffPrev : totalDiffAvg3;
  const compareBase = isComparePrev ? prevTotal : avg3Total;
  const comparePct = compareBase > 0 ? ((compareDiff / compareBase) * 100).toFixed(1) : '0.0';

  insightsEl.innerHTML = `
    <div class="insight-item ${compareDiff > 0 ? 'danger' : 'good'}">
      <div class="insight-icon">${compareDiff > 0 ? '📈' : '📉'}</div>
      <div class="insight-body">
        <div class="insight-title">
          1. 전체 소비 규모: ${compareLabel} 대비 ${formatNumber(Math.abs(compareDiff))}원 (${Math.abs(Number(comparePct))}%) ${compareDiff >= 0 ? '증가 ▲' : '절감 ▼'}
        </div>
        <div class="insight-desc">
          ${targetMonth}월 총 지출은 <strong>${formatNumber(currTotal)}원</strong>으로, 지난달(${prevM}월 ${formatNumber(prevTotal)}원) 및 최근 3개월 평균(${formatNumber(avg3Total)}원)과 비교했을 때 ${compareDiff > 0 ? '지출이 확대된 흐름입니다. 초과 계정을 중심으로 지출 속도 조절이 필요합니다.' : '안정적으로 지출을 줄여나가고 있습니다!'}
        </div>
      </div>
    </div>

    <div class="insight-item ${overLimitAccounts.length >= 4 ? 'warn' : 'good'}">
      <div class="insight-icon">🎯</div>
      <div class="insight-body">
        <div class="insight-title">
          2. 예산 한도 진단: ${state.accounts.length}개 계정 중 한도 초과 <strong>${overLimitAccounts.length}개</strong> (총 예산 대비 ${totalLimit > 0 ? ((currTotal / totalLimit) * 100).toFixed(1) : 0}% 소진)
        </div>
        <div class="insight-desc">
          ${overLimitAccounts.length > 0
            ? `한도 초과 계정: <strong>${overLimitAccounts.map((a) => `${a.name}(+${formatNumber(a.diffLimit)}원)`).slice(0, 4).join(', ')}</strong> 등입니다.`
            : '모든 계정이 설정된 월 한도 이내에서 모범적으로 관리되고 있습니다.'}
        </div>
      </div>
    </div>

    <div class="insight-item">
      <div class="insight-icon">💳</div>
      <div class="insight-body">
        <div class="insight-title">
          3. 결제수단 패턴: 카드 비중 <strong>${cardShare}%</strong> (${formatNumber(currCard)}원) · 현금 <strong>${(100 - Number(cardShare)).toFixed(1)}%</strong> (${formatNumber(currCash)}원)
        </div>
        <div class="insight-desc">
          ${Number(cardShare) >= 75
            ? '카드 결제 의존도가 높은 편입니다. 할부 및 고정비 외 변동 지출은 체크카드나 현금 예산 한도를 병행하면 과소비를 줄일 수 있습니다.'
            : '현금과 카드 결제가 균형 있게 사용되고 있습니다.'}
        </div>
      </div>
    </div>

    <div class="insight-item">
      <div class="insight-icon">📅</div>
      <div class="insight-body">
        <div class="insight-title">
          4. 요일별 소비 습관: <strong>${weekdayNames[peakDow]}요일</strong> 지출 최다 (${formatNumber(currByDow[peakDow])}원) · 주말 지출 비중 <strong>${weekendShare}%</strong>
        </div>
        <div class="insight-desc">
          평일(월~금) 지출은 ${formatNumber(weekdaySpent)}원, 주말(토·일) 지출은 ${formatNumber(weekendSpent)}원입니다. 지출이 집중되는 <strong>${weekdayNames[peakDow]}요일</strong>에 충동구매가 없는지 점검해 보세요.
        </div>
      </div>
    </div>

    <div class="insight-item ${mostFrequentAcc && mostFrequentAcc.cCount >= 10 ? 'warn' : ''}">
      <div class="insight-icon">☕</div>
      <div class="insight-body">
        <div class="insight-title">
          5. 최다 빈도(습관성) 지출: <strong>${mostFrequentAcc ? mostFrequentAcc.name : '-'}</strong> (당월 <strong>${mostFrequentAcc ? mostFrequentAcc.cCount : 0}건</strong> · 총 ${formatNumber(mostFrequentAcc ? mostFrequentAcc.cSpent : 0)}원)
        </div>
        <div class="insight-desc">
          소액이라도 결제 횟수가 잦은 계정(담배·간식·식대 등)의 주당 결제 횟수를 1~2회만 줄여도 체감 절약 효과가 가장 빠르게 나타납니다.
        </div>
      </div>
    </div>
  `;

  // 5. 우측: 아껴야 산다 집중 관리 TOP 3 & 가장 잘 아낀 계정 칭찬 카드
  const targetsEl = document.getElementById('savingTargetsWrap');
  let targetsHtml = '';

  if (top3Increased.length === 0) {
    targetsHtml += `
      <div class="saving-target-item praise">
        <div class="saving-target-top">
          <span class="saving-target-name">🎉 ${compareLabel} 대비 급증한 계정이 없습니다!</span>
        </div>
        <div class="saving-target-meta">모든 계정이 비교 기간 이하로 훌륭하게 관리되었습니다.</div>
      </div>
    `;
  } else {
    top3Increased.forEach((item, idx) => {
      const diffVal = isComparePrev ? item.diffPrev : item.diffAvg3;
      const baseVal = isComparePrev ? item.pSpent : item.avg3Spent;
      const cut20 = Math.round(item.cSpent * 0.2);
      const topTxDesc = item.topTx
        ? `${item.topTx.desc} (${formatNumber(item.topTx.amount)}원)`
        : '내역 없음';

      targetsHtml += `
        <div class="saving-target-item">
          <div class="saving-target-top">
            <div class="saving-target-name">
              <span class="badge badge-danger">감축 ${idx + 1}순위</span>
              <span>${item.no}. ${item.name}</span>
            </div>
            <span class="saving-target-diff" style="color: var(--red);">
              +${formatNumber(diffVal)}원 증가 ▲
            </span>
          </div>
          <div class="saving-target-meta">
            <span>${compareLabel}: ${formatNumber(baseVal)}원 ➔ <strong>당월: ${formatNumber(item.cSpent)}원</strong> (${item.cCount}건)</span>
            <span>월 한도: ${formatNumber(item.limit)}원</span>
          </div>
          <div class="saving-target-tip">
            💡 최대 지출건: <strong>${topTxDesc}</strong> · 20% 절약 시 월 <strong>${formatNumber(cut20)}원</strong> 세이브!
          </div>
        </div>
      `;
    });
  }

  // 가장 많이 절약한 칭찬 계정 추가
  const bestDiff = topBest ? (isComparePrev ? topBest.diffPrev : topBest.diffAvg3) : 0;
  if (topBest && bestDiff < 0) {
    const baseVal = isComparePrev ? topBest.pSpent : topBest.avg3Spent;
    targetsHtml += `
      <div class="saving-target-item praise">
        <div class="saving-target-top">
          <div class="saving-target-name">
            <span class="badge badge-safe">👏 절약 1위 칭찬</span>
            <span>${topBest.no}. ${topBest.name}</span>
          </div>
          <span class="saving-target-diff" style="color: var(--green);">
            ${formatNumber(bestDiff)}원 절감 ▼
          </span>
        </div>
        <div class="saving-target-meta">
          <span>${compareLabel}: ${formatNumber(baseVal)}원 ➔ <strong>당월: ${formatNumber(topBest.cSpent)}원</strong></span>
          <span>월 한도: ${formatNumber(topBest.limit)}원</span>
        </div>
        <div class="saving-target-tip">
          👍 ${compareLabel} 대비 <strong>${formatNumber(Math.abs(bestDiff))}원</strong>을 성공적으로 아꼈습니다! 이 추세를 유지해 보세요.
        </div>
      </div>
    `;
  }

  targetsEl.innerHTML = targetsHtml;

  // 6. 월별 지출 추이 차트 & 요일별 패턴 차트 그리기
  drawMonthlyTrendChart(targetYear, targetMonth, totalLimit);
  drawWeekdayPatternChart(currByDow, prevByDow, targetMonth, prevM, weekdaySpent, weekendSpent);

  // 7. 하단 계정별 정밀 비교 테이블 렌더링
  const tbody = document.getElementById('briefCompareTableBody');
  if (accountComparisons.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="10" style="text-align:center; padding: 36px 16px; color: var(--text-muted); font-weight: 600;">
          등록된 계정과목 및 지출 내역이 없습니다.
        </td>
      </tr>
    `;
  } else {
    tbody.innerHTML = accountComparisons
      .map((item) => {
        const topTxLabel = item.topTx
          ? `${item.topTx.desc} (${formatNumber(item.topTx.amount)}원)`
          : '-';

        let statusBadgeHtml = '<span class="badge badge-neutral">➖ 평균 유지</span>';
        if (item.cSpent === 0 && item.pSpent === 0) {
          statusBadgeHtml = '<span class="badge badge-neutral">지출 없음</span>';
        } else if (item.limit > 0 && item.cSpent > item.limit && item.diffPrev > 0) {
          statusBadgeHtml = '<span class="badge badge-danger">🚨 한도초과·급증</span>';
        } else if (item.diffPrev > 30000 || (item.avg3Spent > 0 && item.diffAvg3 > 30000)) {
          statusBadgeHtml = '<span class="badge badge-warn">⚠️ 지출 증가</span>';
        } else if (item.diffPrev < 0) {
          statusBadgeHtml = '<span class="badge badge-safe">✅ 절약 성공</span>';
        }

        return `
          <tr>
            <td><strong>${item.no}</strong></td>
            <td><strong>${item.name}</strong></td>
            <td>${formatNumber(item.limit)}원</td>
            <td>${formatNumber(item.pSpent)}원</td>
            <td>${formatNumber(item.avg3Spent)}원</td>
            <td><strong>${formatNumber(item.cSpent)}원</strong></td>
            <td style="color:${item.diffPrev > 0 ? 'var(--red)' : item.diffPrev < 0 ? 'var(--green)' : 'var(--text-sub)'}; font-weight:700;">
              ${item.diffPrev > 0 ? '+' : ''}${formatNumber(item.diffPrev)}원
            </td>
            <td style="color:${item.diffAvg3 > 0 ? 'var(--red)' : item.diffAvg3 < 0 ? 'var(--green)' : 'var(--text-sub)'}; font-weight:700;">
              ${item.diffAvg3 > 0 ? '+' : ''}${formatNumber(item.diffAvg3)}원
            </td>
            <td style="text-align:left; font-size:0.8rem; color:var(--text-sub);">${topTxLabel}</td>
            <td style="text-align:center;">${statusBadgeHtml}</td>
          </tr>
        `;
      })
      .join('');
  }

  document.getElementById('briefCompareTableFoot').innerHTML = `
    <tr>
      <td colspan="2">합계 (${state.accounts.length}개 계정)</td>
      <td>${formatNumber(totalLimit)}원</td>
      <td>${formatNumber(prevTotal)}원</td>
      <td>${formatNumber(avg3Total)}원</td>
      <td>${formatNumber(currTotal)}원</td>
      <td style="color:${totalDiffPrev > 0 ? 'var(--red)' : 'var(--green)'}">
        ${totalDiffPrev > 0 ? '+' : ''}${formatNumber(totalDiffPrev)}원
      </td>
      <td style="color:${totalDiffAvg3 > 0 ? 'var(--red)' : 'var(--green)'}">
        ${totalDiffAvg3 > 0 ? '+' : ''}${formatNumber(totalDiffAvg3)}원
      </td>
      <td colspan="2" style="text-align:right;">
        추천 절약 목표(20% 감축): <strong style="color:var(--green);">${formatNumber(savingTargetAmt)}원</strong>
      </td>
    </tr>
  `;
}

function drawMonthlyTrendChart(targetYear, targetMonth, totalLimit) {
  const canvas = document.getElementById('monthlyTrendCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rectW = canvas.parentElement.clientWidth || 560;
  const rectH = 225;
  canvas.width = rectW * dpr;
  canvas.height = rectH * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, rectW, rectH);

  const monthlyTotals = [];
  for (let m = 1; m <= 12; m++) {
    const rows = getRowsForYearMonth(targetYear, m);
    const sum = rows.reduce((s, r) => s + (Number(r.amount) || 0), 0);
    monthlyTotals.push(sum);
  }

  const maxVal = Math.max(totalLimit * 1.15, ...monthlyTotals, 100000);
  const padL = 56;
  const padR = 16;
  const padT = 24;
  const padB = 30;
  const chartW = rectW - padL - padR;
  const chartH = rectH - padT - padB;

  // 가로 그리드 선
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.fillStyle = '#64748b';
  ctx.font = '600 11px sans-serif';
  ctx.textAlign = 'right';

  for (let i = 0; i <= 4; i++) {
    const val = (maxVal / 4) * i;
    const y = padT + chartH - (val / maxVal) * chartH;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(rectW - padR, y);
    ctx.stroke();
    ctx.fillText(`${Math.round(val / 10000)}만`, padL - 6, y + 4);
  }

  // 막대 그리기 (1~12월)
  const slotW = chartW / 12;
  const barW = Math.min(28, slotW * 0.58);

  monthlyTotals.forEach((val, idx) => {
    const m = idx + 1;
    const x = padL + idx * slotW + (slotW - barW) / 2;
    const barH = (val / maxVal) * chartH;
    const y = padT + chartH - barH;

    if (m === targetMonth) {
      ctx.fillStyle = val > totalLimit ? '#ef4444' : '#2563eb';
    } else if (m === targetMonth - 1) {
      ctx.fillStyle = '#64748b';
    } else {
      ctx.fillStyle = '#cbd5e1';
    }

    if (val > 0) {
      ctx.beginPath();
      ctx.roundRect(x, y, barW, barH, [4, 4, 0, 0]);
      ctx.fill();

      if (m === targetMonth || m === targetMonth - 1) {
        ctx.fillStyle = m === targetMonth ? '#1e293b' : '#475569';
        ctx.font = '700 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${Math.round(val / 10000)}만`, x + barW / 2, Math.max(12, y - 5));
      }
    }

    ctx.fillStyle = m === targetMonth ? '#2563eb' : '#475569';
    ctx.font = m === targetMonth ? '800 11px sans-serif' : '600 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${m}월`, x + barW / 2, rectH - 8);
  });

  // 월 예산 한도 기준선 (점선)
  if (totalLimit > 0) {
    const limitY = padT + chartH - (totalLimit / maxVal) * chartH;
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(padL, limitY);
    ctx.lineTo(rectW - padR, limitY);
    ctx.stroke();
    ctx.fillStyle = '#059669';
    ctx.font = '700 11px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`월 한도 ${Math.round(totalLimit / 10000)}만`, rectW - padR - 4, limitY - 5);
    ctx.restore();
  }

  const activeMonths = monthlyTotals.filter((v) => v > 0);
  const yearAvg = activeMonths.length > 0
    ? Math.round(activeMonths.reduce((a, b) => a + b, 0) / activeMonths.length)
    : 0;

  const noteEl = document.getElementById('monthlyTrendNote');
  if (noteEl) {
    noteEl.innerHTML = `
      <span>🟢 초록 점선: 월 예산 한도(${formatNumber(totalLimit)}원)</span>
      <span>연간 월평균 지출: <strong>${formatNumber(yearAvg)}원</strong></span>
    `;
  }
}

function drawWeekdayPatternChart(currByDow, prevByDow, targetMonth, prevMonth, weekdaySpent, weekendSpent) {
  const canvas = document.getElementById('weekdayPatternCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rectW = canvas.parentElement.clientWidth || 560;
  const rectH = 225;
  canvas.width = rectW * dpr;
  canvas.height = rectH * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, rectW, rectH);

  const order = [1, 2, 3, 4, 5, 6, 0]; // 월~일
  const labels = ['월', '화', '수', '목', '금', '토', '일'];
  const cVals = order.map((d) => currByDow[d] || 0);
  const pVals = order.map((d) => prevByDow[d] || 0);

  const maxVal = Math.max(...cVals, ...pVals, 50000) * 1.15;
  const padL = 54;
  const padR = 16;
  const padT = 24;
  const padB = 30;
  const chartW = rectW - padL - padR;
  const chartH = rectH - padT - padB;

  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.fillStyle = '#64748b';
  ctx.font = '600 11px sans-serif';
  ctx.textAlign = 'right';

  for (let i = 0; i <= 4; i++) {
    const val = (maxVal / 4) * i;
    const y = padT + chartH - (val / maxVal) * chartH;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(rectW - padR, y);
    ctx.stroke();
    ctx.fillText(`${Math.round(val / 10000)}만`, padL - 6, y + 4);
  }

  const slotW = chartW / 7;
  const barW = Math.min(20, slotW * 0.34);

  order.forEach((dow, idx) => {
    const pVal = pVals[idx];
    const cVal = cVals[idx];
    const centerX = padL + idx * slotW + slotW / 2;

    // 지난달 막대 (좌측 회색)
    const pH = (pVal / maxVal) * chartH;
    const pY = padT + chartH - pH;
    ctx.fillStyle = '#cbd5e1';
    if (pVal > 0) {
      ctx.beginPath();
      ctx.roundRect(centerX - barW - 2, pY, barW, pH, [3, 3, 0, 0]);
      ctx.fill();
    }

    // 당월 막대 (우측 파란색/주말 보라색)
    const cH = (cVal / maxVal) * chartH;
    const cY = padT + chartH - cH;
    const isWeekend = dow === 0 || dow === 6;
    ctx.fillStyle = isWeekend ? '#7c3aed' : '#3b82f6';
    if (cVal > 0) {
      ctx.beginPath();
      ctx.roundRect(centerX + 2, cY, barW, cH, [3, 3, 0, 0]);
      ctx.fill();

      ctx.fillStyle = '#1e293b';
      ctx.font = '700 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.round(cVal / 10000)}만`, centerX + 2 + barW / 2, Math.max(12, cY - 5));
    }

    ctx.fillStyle = isWeekend ? '#dc2626' : '#334155';
    ctx.font = '700 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${labels[idx]}요일`, centerX, rectH - 8);
  });

  const noteEl = document.getElementById('weekdayPatternNote');
  if (noteEl) {
    noteEl.innerHTML = `
      <span>⬜ 회색: ${prevMonth}월 지출 · 🟦 파랑/보라: ${targetMonth}월 지출</span>
      <span>평일: <strong>${formatNumber(weekdaySpent)}원</strong> vs 주말: <strong>${formatNumber(weekendSpent)}원</strong></span>
    `;
  }
}

function setupBriefingPage() {
  const briefYearSelect = document.getElementById('briefYearSelect');
  if (briefYearSelect) {
    briefYearSelect.addEventListener('change', (e) => {
      state.selectedYear = parseInt(e.target.value, 10);
      renderBriefingPage();
    });
  }

  const compareTabs = document.getElementById('briefCompareModeTabs');
  if (compareTabs) {
    compareTabs.querySelectorAll('[data-compare]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.briefCompareMode = btn.dataset.compare;
        compareTabs.querySelectorAll('[data-compare]').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        renderBriefingPage();
      });
    });
  }
}

function setupRightSidebar() {
  document.querySelectorAll('[data-side-nav]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.sideNav));
  });

  const sideBtnSettings = document.getElementById('sideBtnOpenSettings');
  if (sideBtnSettings) {
    sideBtnSettings.addEventListener('click', () => {
      document.getElementById('btnOpenLimitModal')?.click();
    });
  }

  const sideBtnExport = document.getElementById('sideBtnExportExcel');
  if (sideBtnExport) {
    sideBtnExport.addEventListener('click', exportToExcel);
  }

  const sideBtnBackup = document.getElementById('sideBtnBackupData');
  if (sideBtnBackup) {
    sideBtnBackup.addEventListener('click', () => {
      document.getElementById('btnBackupData')?.click();
    });
  }

  const sideBtnRestore = document.getElementById('sideBtnRestoreData');
  if (sideBtnRestore) {
    sideBtnRestore.addEventListener('click', () => {
      document.getElementById('btnRestoreData')?.click();
    });
  }

  const sideBtnHelp = document.getElementById('sideBtnOpenHelp');
  if (sideBtnHelp) {
    sideBtnHelp.addEventListener('click', () => {
      document.getElementById('btnOpenHelpModal')?.click();
    });
  }

  const sideBtnTop = document.getElementById('sideBtnScrollTop');
  if (sideBtnTop) {
    sideBtnTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      const chartLegend = document.getElementById('chartLegendContainer');
      if (chartLegend) chartLegend.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadState();
  populateAccountSelects();

  document.getElementById('entryDate').value = '2026-10-31';

  const yearSelect = document.getElementById('yearSelect');
  yearSelect.addEventListener('change', (e) => {
    state.selectedYear = parseInt(e.target.value, 10);
    renderDashboard();
  });

  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.target));
  });

  const dropzone = document.getElementById('uploadDropzone');
  const fileInput = document.getElementById('excelFileInput');

  dropzone.addEventListener('click', () => fileInput.click());
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });
  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('dragover');
  });
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleExcelFile(e.dataTransfer.files[0]);
    }
  });
  fileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files.length > 0) {
      handleExcelFile(e.target.files[0]);
      fileInput.value = '';
    }
  });

  const btnDownloadTemplate = document.getElementById('btnDownloadTemplate');
  if (btnDownloadTemplate) {
    btnDownloadTemplate.addEventListener('click', downloadUploadTemplate);
  }

  const ledgerYearSelect = document.getElementById('ledgerYearFilter');
  ledgerYearSelect.addEventListener('change', (e) => {
    state.ledgerFilter.year = e.target.value;
    state.ledgerFilter.limitCount = 100;
    renderLedger();
  });

  document.getElementById('ledgerAccountFilter').addEventListener('change', (e) => {
    state.ledgerFilter.account = e.target.value;
    state.ledgerFilter.limitCount = 100;
    renderLedger();
  });

  document.getElementById('ledgerMonthFilter').addEventListener('change', (e) => {
    state.ledgerFilter.month = e.target.value;
    state.ledgerFilter.limitCount = 100;
    renderLedger();
  });

  document.getElementById('ledgerSearchInput').addEventListener('input', (e) => {
    state.ledgerFilter.search = e.target.value;
    state.ledgerFilter.limitCount = 100;
    renderLedger();
  });

  document.getElementById('filterStartDate').addEventListener('change', (e) => {
    state.ledgerFilter.startDate = e.target.value;
    state.ledgerFilter.limitCount = 100;
    renderLedger();
  });

  document.getElementById('filterEndDate').addEventListener('change', (e) => {
    state.ledgerFilter.endDate = e.target.value;
    state.ledgerFilter.limitCount = 100;
    renderLedger();
  });

  document.getElementById('btnResetPeriod').addEventListener('click', () => {
    state.ledgerFilter.startDate = '';
    state.ledgerFilter.endDate = '';
    state.ledgerFilter.year = 'ALL';
    state.ledgerFilter.month = 'ALL';
    state.ledgerFilter.account = 'ALL';
    state.ledgerFilter.search = '';
    document.getElementById('filterStartDate').value = '';
    document.getElementById('filterEndDate').value = '';
    document.getElementById('ledgerYearFilter').value = 'ALL';
    document.getElementById('ledgerMonthFilter').value = 'ALL';
    document.getElementById('ledgerAccountFilter').value = 'ALL';
    document.getElementById('ledgerSearchInput').value = '';
    renderLedger();
  });

  document.getElementById('btnLoadMore').addEventListener('click', () => {
    state.ledgerFilter.limitCount += 100;
    renderLedger();
  });

  document.getElementById('btnExportExcel').addEventListener('click', exportToExcel);
  document.getElementById('btnLedgerDirectExport')?.addEventListener('click', exportToExcel);

  // 데이터 백업 및 데이터 복원 이벤트 연결
  const btnBackupData = document.getElementById('btnBackupData');
  const btnRestoreData = document.getElementById('btnRestoreData');
  const backupFileInput = document.getElementById('backupFileInput');

  if (btnBackupData) {
    btnBackupData.addEventListener('click', backupAllData);
  }
  if (btnRestoreData && backupFileInput) {
    btnRestoreData.addEventListener('click', () => backupFileInput.click());
    backupFileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length > 0) {
        restoreAllDataFromFile(e.target.files[0]);
        backupFileInput.value = '';
      }
    });
  }

  setupEntryForm();
  handleLedgerInlineEvents();
  setupLimitModal();
  setupViewModeToggle();
  setupBriefingPage();
  setupParkingPage();
  setupRightSidebar();
  setupResetAllAndRestoreModals();
  setupHelpModal();

  renderDashboard();
  renderLedger();
  renderBriefingPage();
  renderParkingPage();

  // 윈도우 프로그램 실행 환경일 때 주기적 하트비트 및 창 종료 시 안전한 디스크 동기화 보장
  if (typeof location !== 'undefined' && /^https?:$/i.test(location.protocol)) {
    setInterval(() => {
      fetch('/api/heartbeat', { method: 'POST', keepalive: true }).catch(() => {});
    }, 4000);

    window.addEventListener('beforeunload', () => {
      try {
        if (navigator.sendBeacon) {
          const payload = JSON.stringify({
            version: '2.0',
            updatedAt: new Date().toISOString(),
            settings: state.settings,
            accounts: state.accounts,
            rows: state.rows,
            parking: state.parking,
            selectedYear: state.selectedYear,
            selectedMonth: state.selectedMonth
          });
          navigator.sendBeacon('/api/data', payload);
        }
      } catch (e) {
        // Ignore
      }
    });
  }
});

/* ========================================================
   PAGE 4: 🏦 통장최소금액 (파킹통장 관리 내역 & 고정비·카드값 기반 월별 통장최소금액)
   ======================================================== */
function formatDashOrNum(num) {
  const n = Math.round(Number(num) || 0);
  if (n === 0) return '-';
  return n.toLocaleString('ko-KR');
}

function getParkingSubAccountStats() {
  if (!state.parking) return { list: [], sumBase: 0, sumDeposit: 0, sumWithdraw: 0, sumBalance: 0 };

  // rows에 등장하는 계정이 subAccounts에 없으면 자동 등록
  const existingNames = new Set(state.parking.subAccounts.map((a) => a.name));
  state.parking.rows.forEach((r) => {
    const accName = String(r.account || '').trim();
    if (accName && !existingNames.has(accName)) {
      state.parking.subAccounts.push({ name: accName, note: '' });
      existingNames.add(accName);
    }
  });

  let sumBase = 0;
  let sumDeposit = 0;
  let sumWithdraw = 0;
  let sumBalance = 0;

  const list = state.parking.subAccounts.map((subAcc) => {
    let base = 0;
    let deposit = 0;
    let withdraw = 0;

    state.parking.rows.forEach((r) => {
      if (r.account !== subAcc.name) return;
      const amt = Number(r.amount) || 0;
      if (r.type === '기초') base += amt;
      else if (r.type === '입금') deposit += amt;
      else if (r.type === '출금') withdraw += amt;
    });

    const balance = base + deposit - withdraw;
    sumBase += base;
    sumDeposit += deposit;
    sumWithdraw += withdraw;
    sumBalance += balance;

    return {
      name: subAcc.name,
      note: subAcc.note || '',
      base,
      deposit,
      withdraw,
      balance
    };
  });

  return { list, sumBase, sumDeposit, sumWithdraw, sumBalance };
}

function getFixedTransferSum() {
  if (!state.parking || !Array.isArray(state.parking.fixedTransfers)) return 0;
  return state.parking.fixedTransfers.reduce((s, item) => s + (Number(item.amount) || 0), 0);
}

function getMonthCardSum(m) {
  if (!state.parking || !state.parking.monthlyCardBills) return 0;
  const bills = state.parking.monthlyCardBills[m] || {};
  return state.parking.cardCompanies.reduce((s, comp) => s + (Number(bills[comp]) || 0), 0);
}

function updateParkingKpiAndTotalsOnly() {
  if (!state.parking) return;
  const stats = getParkingSubAccountStats();
  const fixedSum = getFixedTransferSum();
  const selMonth = state.parking.selectedMonth || 10;
  const dueDay = state.parking.targetDueDay || 11;
  const selMonthCardSum = getMonthCardSum(selMonth);
  const selMonthMinBal = selMonthCardSum + fixedSum;

  const actualBal = Number(state.parking.actualBankBalance) || 0;
  const diffBal = actualBal - stats.sumBalance;

  // 1) 상단 KPI 4개 업데이트
  const subAccBadge = document.getElementById('pkKpiSubAccCountBadge');
  if (subAccBadge) subAccBadge.textContent = `${stats.list.length}개 파킹계정`;

  const bookBalEl = document.getElementById('pkKpiBookBal');
  if (bookBalEl) bookBalEl.textContent = `${formatNumber(stats.sumBalance)}원`;

  const livingAcc = stats.list.find((a) => a.name === '생활비');
  const emergAcc = stats.list.find((a) => a.name === '비상금');
  const bookSubEl = document.getElementById('pkKpiBookSub');
  if (bookSubEl) {
    bookSubEl.textContent = `생활비 ${formatNumber(livingAcc ? livingAcc.balance : 0)}원 · 비상금 ${formatNumber(emergAcc ? emergAcc.balance : 0)}원`;
  }

  const actualBalEl = document.getElementById('pkKpiActualBal');
  if (actualBalEl) actualBalEl.textContent = `${formatNumber(actualBal)}원`;

  const diffBadgeEl = document.getElementById('pkKpiDiffBadge');
  if (diffBadgeEl) {
    diffBadgeEl.className = diffBal >= 0 ? 'badge badge-safe' : 'badge badge-danger';
    diffBadgeEl.textContent = `차액 ${diffBal >= 0 ? '+' : ''}${formatNumber(diffBal)}원`;
  }
  const actualSubEl = document.getElementById('pkKpiActualSub');
  if (actualSubEl) {
    actualSubEl.textContent =
      diffBal === 0
        ? '장부 합계 잔액과 100% 일치합니다'
        : `장부 잔액(${formatNumber(stats.sumBalance)}원) 대비 ${diffBal > 0 ? '+' : ''}${formatNumber(diffBal)}원 차이`;
  }

  const fixedSumEl = document.getElementById('pkKpiFixedSum');
  if (fixedSumEl) fixedSumEl.textContent = `${formatNumber(fixedSum)}원`;

  const activeFixedItems = state.parking.fixedTransfers.filter((f) => (Number(f.amount) || 0) > 0);
  const fixedSubEl = document.getElementById('pkKpiFixedSub');
  if (fixedSubEl) {
    fixedSubEl.textContent =
      activeFixedItems.length > 0
        ? activeFixedItems.map((f) => `${f.dayLabel}(${formatNumber(f.amount)})`).join(' · ')
        : '등록된 고정비 이체 내역 없음';
  }

  const minTitleEl = document.getElementById('pkKpiMinTitle');
  if (minTitleEl) minTitleEl.textContent = `${selMonth}월 통장최소금액 (${dueDay}일)`;

  const minValEl = document.getElementById('pkKpiMinVal');
  if (minValEl) minValEl.textContent = `${formatNumber(selMonthMinBal)}원`;

  const minSubEl = document.getElementById('pkKpiMinSub');
  if (minSubEl) {
    minSubEl.textContent = `${selMonth}월 카드값 ${formatNumber(selMonthCardSum)}원 + 고정비 ${formatNumber(fixedSum)}원`;
  }

  const minBadgeEl = document.getElementById('pkKpiMinBadge');
  const livingBal = livingAcc ? livingAcc.balance : stats.sumBalance;
  const shortageVsLiving = livingBal - selMonthMinBal;
  const shortageVsTotal = stats.sumBalance - selMonthMinBal;

  if (minBadgeEl) {
    if (shortageVsLiving >= 0) {
      minBadgeEl.className = 'badge badge-safe';
      minBadgeEl.textContent = `생활비 여유 (+${formatNumber(shortageVsLiving)}원)`;
    } else if (shortageVsTotal >= 0) {
      minBadgeEl.className = 'badge badge-warn';
      minBadgeEl.textContent = `생활비 부족 (${formatNumber(shortageVsLiving)}원)`;
    } else {
      minBadgeEl.className = 'badge badge-danger';
      minBadgeEl.textContent = `잔액 부족 (${formatNumber(shortageVsTotal)}원)`;
    }
  }

  // 상단 헤더 상태 배지 업데이트
  const headerBadge = document.getElementById('pkHeaderStatusBadge');
  if (headerBadge) {
    if (shortageVsLiving >= 0) {
      headerBadge.className = 'badge badge-safe';
      headerBadge.textContent = `✅ ${selMonth}월 결제일(${dueDay}일) 생활비 잔액 충분`;
    } else {
      headerBadge.className = 'badge badge-warn';
      headerBadge.textContent = `⚠️ ${selMonth}월 최소금액 대비 생활비 ${formatNumber(Math.abs(shortageVsLiving))}원 보충 권장`;
    }
  }

  // 2) 고정비 합계 셀 업데이트
  const ftTotalCell = document.getElementById('fixedTransferTotalCell');
  if (ftTotalCell) ftTotalCell.textContent = formatDashOrNum(fixedSum);

  // 3) 카드사용내역 표의 월별 합계(계), 월별 통장최소금액, 연간 합계(tfoot) 실시간 업데이트
  const compTotals = state.parking.cardCompanies.map(() => 0);
  let annualCardSum = 0;
  let annualMinBalSum = 0;

  for (let m = 1; m <= 12; m++) {
    const bills = state.parking.monthlyCardBills[m] || {};
    let mCardSum = 0;
    state.parking.cardCompanies.forEach((comp, cIdx) => {
      const v = Number(bills[comp]) || 0;
      mCardSum += v;
      compTotals[cIdx] += v;
    });
    const mMinBal = mCardSum + fixedSum;
    annualCardSum += mCardSum;
    annualMinBalSum += mMinBal;

    const sumCell = document.getElementById(`cardMonthSum_${m}`);
    if (sumCell) sumCell.textContent = formatDashOrNum(mCardSum);

    const minCell = document.getElementById(`cardMonthMinBal_${m}`);
    if (minCell) minCell.textContent = formatDashOrNum(mMinBal);
  }

  compTotals.forEach((cTot, cIdx) => {
    const cFoot = document.getElementById(`cardCompSum_${cIdx}`);
    if (cFoot) cFoot.textContent = formatDashOrNum(cTot);
  });

  const annualCardCell = document.getElementById('cardAnnualSumCell');
  if (annualCardCell) annualCardCell.textContent = formatDashOrNum(annualCardSum);

  const annualMinCell = document.getElementById('cardAnnualMinBalCell');
  if (annualMinCell) annualMinCell.textContent = formatDashOrNum(annualMinBalSum);

  // 4) 통장금액 대사 차액 셀 실시간 업데이트
  const diffCellEl = document.getElementById('pkReconcileDiffText');
  if (diffCellEl) {
    diffCellEl.innerHTML = `<span class="${diffBal >= 0 ? 'pk-diff-plus' : 'pk-diff-minus'}">${diffBal > 0 ? '+' : ''}${formatNumber(diffBal)}원</span>`;
  }

  // 5) 좌측 하단 잔액 구성 가이드 업데이트
  renderParkingBalanceGuide(stats, selMonth, dueDay, selMonthMinBal);
}

function renderParkingBalanceGuide(stats, selMonth, dueDay, selMonthMinBal) {
  const guideEl = document.getElementById('parkingBalanceGuide');
  if (!guideEl) return;

  const livingAcc = stats.list.find((a) => a.name === '생활비');
  const livingBal = livingAcc ? livingAcc.balance : 0;
  const diffLiving = livingBal - selMonthMinBal;

  const positiveAccs = stats.list.filter((a) => a.balance > 0);
  const colors = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#db2777', '#0891b2'];

  const barSegments = positiveAccs
    .map((a, i) => {
      const pct = stats.sumBalance > 0 ? ((a.balance / stats.sumBalance) * 100).toFixed(1) : 0;
      const col = colors[i % colors.length];
      return `<div class="pk-bal-seg" style="width:${pct}%; background:${col};" title="${a.name}: ${formatNumber(a.balance)}원 (${pct}%)"></div>`;
    })
    .join('');

  const legendItems = positiveAccs
    .map((a, i) => {
      const pct = stats.sumBalance > 0 ? ((a.balance / stats.sumBalance) * 100).toFixed(1) : 0;
      const col = colors[i % colors.length];
      return `<span class="pk-bal-legend-item"><i style="background:${col};"></i>${a.name} <strong>${formatNumber(a.balance)}원</strong> (${pct}%)</span>`;
    })
    .join('');

  guideEl.innerHTML = `
    <div class="pk-guide-top">
      <span class="pk-guide-title">📊 파킹통장 보유 잔액 구성 및 <strong>${selMonth}월(${dueDay}일)</strong> 결제 대사 진단</span>
      <span class="pk-guide-status ${diffLiving >= 0 ? 'ok' : 'short'}">
        ${
          diffLiving >= 0
            ? `✅ ${selMonth}월 통장최소금액(${formatNumber(selMonthMinBal)}원) 대비 생활비 잔액 <strong>+${formatNumber(diffLiving)}원</strong> 여유`
            : `⚠️ ${selMonth}월 통장최소금액(${formatNumber(selMonthMinBal)}원) 대비 생활비 잔액 <strong>${formatNumber(Math.abs(diffLiving))}원</strong> 부족 (충전 필요)`
        }
      </span>
    </div>
    <div class="pk-bal-bar-track">${barSegments}</div>
    <div class="pk-bal-legend-row">${legendItems}</div>
  `;
}

function renderParkingPage() {
  if (!state.parking) return;

  const selMonth = state.parking.selectedMonth || 10;
  const dueDay = state.parking.targetDueDay || 11;

  // 1. 상단 기준 월 버튼 (1~12월) 렌더링
  const monthContainer = document.getElementById('pkMonthSelector');
  if (monthContainer) {
    let mHtml = '';
    for (let m = 1; m <= 12; m++) {
      const cSum = getMonthCardSum(m);
      const activeClass = selMonth === m ? 'active' : '';
      const hasDataClass = cSum > 0 ? 'has-data' : '';
      mHtml += `<button type="button" class="month-btn ${activeClass} ${hasDataClass}" data-pk-month="${m}">${m}월</button>`;
    }
    monthContainer.innerHTML = mHtml;
    monthContainer.querySelectorAll('[data-pk-month]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.parking.selectedMonth = parseInt(btn.dataset.pkMonth, 10);
        saveState();
        renderParkingPage();
      });
    });
  }

  // 2. 좌측 캡처1: 파킹통장 계정별 관리 내역 (기초 | 입금 | 출금 | 잔액 | 비고)
  const stats = getParkingSubAccountStats();
  const summaryTbody = document.getElementById('parkingSummaryTbody');
  if (summaryTbody) {
    if (stats.list.length === 0) {
      summaryTbody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align:center; padding: 24px 12px; color: var(--text-muted); font-weight: 600;">
            등록된 파킹계정이 없습니다. 상단 [+ 계정 추가]로 추가해 주세요.
          </td>
        </tr>
      `;
    } else {
      summaryTbody.innerHTML = stats.list
        .map((item, idx) => {
          const escapedNote = String(item.note || '').replace(/"/g, '&quot;');
          const canDelete = item.base === 0 && item.deposit === 0 && item.withdraw === 0 && stats.list.length >= 1;
          return `
            <tr>
              <td class="pk-acc-name-cell">
                <div class="pk-acc-name-inner">
                  <span>${item.name}</span>
                  ${
                    canDelete
                      ? `<button type="button" class="pk-subacc-del-btn" data-del-subacc="${idx}" title="사용 내역 없는 계정 삭제">×</button>`
                      : ''
                  }
                </div>
              </td>
              <td class="num-cell">${formatDashOrNum(item.base)}</td>
              <td class="num-cell">${formatDashOrNum(item.deposit)}</td>
              <td class="num-cell">${formatDashOrNum(item.withdraw)}</td>
              <td class="num-cell num-bold">${formatDashOrNum(item.balance)}</td>
              <td class="note-cell" style="word-break: break-all;">
                <textarea class="excel-cell-input pk-subacc-note-input" data-subacc-idx="${idx}" rows="1">${escapedNote}</textarea>
              </td>
            </tr>
          `;
        })
        .join('');

      summaryTbody.querySelectorAll('.pk-subacc-note-input').forEach((ta) => {
        ta.style.height = 'auto';
        if (ta.scrollHeight > 26) {
          ta.style.height = `${ta.scrollHeight}px`;
        }
      });
    }
  }

  const actualBal = Number(state.parking.actualBankBalance) || 0;
  const diffBal = actualBal - stats.sumBalance;

  const summaryTfoot = document.getElementById('parkingSummaryTfoot');
  if (summaryTfoot) {
    summaryTfoot.innerHTML = `
      <tr class="pk-sum-row">
        <td>합계</td>
        <td class="num-cell num-bold">${formatDashOrNum(stats.sumBase)}</td>
        <td class="num-cell num-bold">${formatDashOrNum(stats.sumDeposit)}</td>
        <td class="num-cell num-bold">${formatDashOrNum(stats.sumWithdraw)}</td>
        <td class="num-cell num-bold pk-total-bal-cell">${formatDashOrNum(stats.sumBalance)}</td>
        <td></td>
      </tr>
      <tr class="pk-reconcile-row">
        <td colspan="2" style="text-align:center; font-weight:800; color:var(--text-main); background:#f8fafc; font-size:0.79rem; white-space:nowrap;">
          🏦 실제 통장금액
        </td>
        <td colspan="2" style="background:#fff;">
          <input type="text" id="inputActualBankBal" class="excel-cell-input pk-actual-bal-input" inputmode="numeric" value="${formatNumber(actualBal)}" title="실제 파킹통장 잔액을 입력하면 장부 합계와의 차액이 자동 계산됩니다." />
        </td>
        <td style="text-align:center; font-weight:800; color:var(--text-sub); background:#f8fafc; font-size:0.75rem; white-space:nowrap;">
          차액(통장-장부)
        </td>
        <td id="pkReconcileDiffText" style="text-align:right; font-weight:800; padding-right:8px; background:#f8fafc; white-space:nowrap;">
          <span class="${diffBal >= 0 ? 'pk-diff-plus' : 'pk-diff-minus'}">${diffBal > 0 ? '+' : ''}${formatNumber(diffBal)}원</span>
        </td>
      </tr>
    `;
  }

  // 3. 우측 상단 캡처2-1: 매월 나가는 고정비 (예적금 이체 금액)
  const fixedSum = getFixedTransferSum();
  const ftList = state.parking.fixedTransfers || [];
  const ftThead = document.getElementById('fixedTransferThead');
  const ftTbody = document.getElementById('fixedTransferTbody');

  if (ftThead && ftTbody) {
    if (ftList.length === 0) {
      ftThead.innerHTML = `
        <tr>
          <th rowspan="2" style="width: 38px;">구분</th>
          <th>정기 이체금액</th>
          <th rowspan="2" style="width: 68px;">합계</th>
        </tr>
        <tr>
          <th style="color: #64748b; font-weight: 600;">등록된 이체일 없음 (+ 이체일 칸 추가)</th>
        </tr>
      `;
      ftTbody.innerHTML = `
        <tr>
          <td style="text-align:center; font-weight:800; background:#f8fafc;">금액</td>
          <td style="text-align:center; color:#94a3b8;">-</td>
          <td id="fixedTransferTotalCell" class="num-cell num-bold" style="background:#f8fafc;">-</td>
        </tr>
      `;
    } else {
      const colSpan = Math.max(1, ftList.length);
      const dayHeadersHtml = ftList
        .map((ft, idx) => {
          const escapedLabel = String(ft.dayLabel || '').replace(/"/g, '&quot;');
          return `
            <th class="${ft.highlight ? 'highlight-pink-th' : ''}">
              <div class="ft-header-cell-wrap">
                <input type="text" class="ft-day-label-input" data-ft-idx="${idx}" value="${escapedLabel}" title="이체일 또는 고정비 항목명 수정" />
                <div class="ft-header-tools">
                  <button type="button" class="ft-star-btn ${ft.highlight ? 'active' : ''}" data-ft-star="${idx}" title="분홍색 강조 배경 토글">★</button>
                  ${
                    ftList.length >= 1
                      ? `<button type="button" class="ft-del-btn" data-ft-del="${idx}" title="이체일 칸 삭제">×</button>`
                      : ''
                  }
                </div>
              </div>
            </th>
          `;
        })
        .join('');

      ftThead.innerHTML = `
        <tr>
          <th rowspan="2" style="width: 38px;">구분</th>
          <th colspan="${colSpan}">정기 이체금액</th>
          <th rowspan="2" style="width: 68px;">합계</th>
        </tr>
        <tr>
          ${dayHeadersHtml}
        </tr>
      `;

      const amountCellsHtml = ftList
        .map((ft, idx) => {
          const val = Number(ft.amount) || 0;
          return `
            <td class="${ft.highlight ? 'highlight-pink-td' : ''}">
              <input type="text" class="excel-cell-input ft-amount-input" inputmode="numeric" data-ft-idx="${idx}" value="${val > 0 ? formatNumber(val) : ''}" placeholder="-" />
            </td>
          `;
        })
        .join('');

      ftTbody.innerHTML = `
        <tr>
          <td style="text-align:center; font-weight:800; background:#f8fafc;">금액</td>
          ${amountCellsHtml}
          <td id="fixedTransferTotalCell" class="num-cell num-bold" style="background:#f8fafc;">${formatDashOrNum(fixedSum)}</td>
        </tr>
      `;
    }
  }

  // 4. 우측 하단 캡처2-2: 카드사용내역 및 월별 통장최소금액(11일)
  const dueDayInput = document.getElementById('inputTargetDueDay');
  if (dueDayInput) dueDayInput.value = dueDay;

  const companies = state.parking.cardCompanies || [];
  const cardThead = document.getElementById('cardMinBalThead');
  const cardTbody = document.getElementById('cardMinBalTbody');
  const cardTfoot = document.getElementById('cardMinBalTfoot');

  if (cardThead && cardTbody && cardTfoot) {
    const compHeadersHtml = companies
      .map((comp, cIdx) => {
        return `
          <th class="card-comp-col-th">
            <div class="card-comp-th-wrap">
              <span>${comp}</span>
              ${
                companies.length > 1
                  ? `<button type="button" class="card-comp-del-btn" data-del-comp="${cIdx}" title="'${comp}' 카드사 열 삭제">×</button>`
                  : ''
              }
            </div>
          </th>
        `;
      })
      .join('');

    cardThead.innerHTML = `
      <tr>
        <th style="width: 38px;">월</th>
        ${compHeadersHtml}
        <th class="card-sum-col-th" style="width: 112px;">계</th>
        <th style="width: 114px;" id="cardMinBalHeaderTh">통장최소금액(${dueDay}일)</th>
      </tr>
    `;

    let rowsHtml = '';
    for (let m = 1; m <= 12; m++) {
      const bills = state.parking.monthlyCardBills[m] || {};
      let mCardSum = 0;

      const compInputsHtml = companies
        .map((comp) => {
          const val = Number(bills[comp]) || 0;
          mCardSum += val;
          return `
            <td>
              <input type="text" class="excel-cell-input card-bill-input" inputmode="numeric" data-month="${m}" data-company="${comp}" value="${val > 0 ? formatNumber(val) : ''}" placeholder="" />
            </td>
          `;
        })
        .join('');

      const mMinBal = mCardSum + fixedSum;
      const isSelectedRow = m === selMonth;

      rowsHtml += `
        <tr class="${isSelectedRow ? 'pk-active-month-row' : ''}" data-card-month-row="${m}">
          <td class="card-month-label-cell" data-select-month="${m}" title="클릭하여 ${m}월을 상단 KPI 기준 월로 선택">
            ${m}월
          </td>
          ${compInputsHtml}
          <td id="cardMonthSum_${m}" class="num-cell num-bold card-sum-td">${formatDashOrNum(mCardSum)}</td>
          <td id="cardMonthMinBal_${m}" class="num-cell num-bold min-bal-red-td">${formatDashOrNum(mMinBal)}</td>
        </tr>
      `;
    }
    cardTbody.innerHTML = rowsHtml;

    const footCompCells = companies
      .map((_, cIdx) => `<td id="cardCompSum_${cIdx}" class="num-cell num-bold">-</td>`)
      .join('');

    cardTfoot.innerHTML = `
      <tr class="pk-sum-row">
        <td style="text-align:center;">계</td>
        ${footCompCells}
        <td id="cardAnnualSumCell" class="num-cell num-bold card-sum-td">0</td>
        <td id="cardAnnualMinBalCell" class="num-cell num-bold" style="color:#0f172a;">0</td>
      </tr>
    `;

    // 선택된 월의 행을 스크롤 영역 안에서 자연스럽게 표시
    setTimeout(() => {
      const activeRow = cardTbody.querySelector(`.pk-active-month-row`);
      if (activeRow && activeRow.scrollIntoView) {
        activeRow.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }, 20);
  }

  // 5. 파킹통장 입력폼 계정 드롭다운 & 필터 드롭다운 업데이트
  const pkEntryAccount = document.getElementById('pkEntryAccount');
  if (pkEntryAccount) {
    const prevVal = pkEntryAccount.value;
    if (state.parking.subAccounts.length === 0) {
      pkEntryAccount.innerHTML = `<option value="">파킹계정 없음 (+ 계정 추가)</option>`;
    } else {
      pkEntryAccount.innerHTML = state.parking.subAccounts
        .map((a) => `<option value="${a.name}">${a.name}</option>`)
        .join('');
      if (state.parking.subAccounts.some((a) => a.name === prevVal)) {
        pkEntryAccount.value = prevVal;
      }
    }
  }

  const pkFilterAccount = document.getElementById('pkFilterAccount');
  if (pkFilterAccount) {
    const currFilterAcc = state.parkingFilter.account || 'ALL';
    pkFilterAccount.innerHTML =
      `<option value="ALL">전체 파킹계정 (${state.parking.subAccounts.length}개)</option>` +
      state.parking.subAccounts.map((a) => `<option value="${a.name}">${a.name}</option>`).join('');
    pkFilterAccount.value = state.parking.subAccounts.some((a) => a.name === currFilterAcc)
      ? currFilterAcc
      : 'ALL';
  }

  // 6. 상단 KPI 및 합계 업데이트
  updateParkingKpiAndTotalsOnly();

  // 7. 하단 파킹통장 입출금 상세 원장 렌더링
  renderParkingLedgerTable();
}

function getFilteredParkingRows() {
  if (!state.parking || !Array.isArray(state.parking.rows)) return [];
  const { month, type, account, search } = state.parkingFilter;
  const q = (search || '').trim().toLowerCase();

  return state.parking.rows.filter((r) => {
    if (month !== 'ALL') {
      const rm = getMonthFromDate(r.date);
      if (String(rm) !== String(month)) return false;
    }
    if (type !== 'ALL' && r.type !== type) return false;
    if (account !== 'ALL' && r.account !== account) return false;
    if (q) {
      const hay = `${r.desc || ''} ${r.account || ''} ${r.note || ''} ${r.type || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderParkingLedgerTable() {
  const tbody = document.getElementById('parkingLedgerTbody');
  if (!tbody || !state.parking) return;

  const filtered = getFilteredParkingRows();
  // 최신순 또는 입력순 정렬 (엑셀 원본 순서 및 날짜 역순 보기 좋게 정렬: 최신 날짜가 위로 오되 같은 날짜는 id 역순)
  const sorted = [...filtered].sort((a, b) => {
    if (b.date !== a.date) return String(b.date).localeCompare(String(a.date));
    return (b.id || 0) - (a.id || 0);
  });

  const countEl = document.getElementById('parkingLedgerCount');
  if (countEl) countEl.textContent = `${sorted.length}건`;

  let fBase = 0;
  let fDep = 0;
  let fWith = 0;
  sorted.forEach((r) => {
    const amt = Number(r.amount) || 0;
    if (r.type === '기초') fBase += amt;
    else if (r.type === '입금') fDep += amt;
    else if (r.type === '출금') fWith += amt;
  });

  const sumTextEl = document.getElementById('pkFilteredSummaryText');
  if (sumTextEl) {
    sumTextEl.innerHTML = `기초 <strong>${formatNumber(fBase)}원</strong> · 입금 <strong style="color:var(--primary);">${formatNumber(fDep)}원</strong> · 출금 <strong style="color:var(--red);">${formatNumber(fWith)}원</strong> (잔액 <strong>${formatNumber(fBase + fDep - fWith)}원</strong>)`;
  }

  const accOptions = state.parking.subAccounts.map((a) => a.name);

  if (sorted.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center; padding: 36px 16px; color: var(--text-muted); font-weight: 600;">
          등록된 파킹통장 입출금 내역이 없습니다.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = sorted
    .map((r, idx) => {
      const escapedDesc = String(r.desc || '').replace(/"/g, '&quot;');
      const escapedNote = String(r.note || '').replace(/"/g, '&quot;');
      const typeColor =
        r.type === '입금' ? 'var(--primary)' : r.type === '출금' ? 'var(--red)' : 'var(--text-main)';

      const accOptsHtml = accOptions
        .map((accName) => `<option value="${accName}" ${r.account === accName ? 'selected' : ''}>${accName}</option>`)
        .join('');

      return `
        <tr data-pk-row-id="${r.id}">
          <td>
            <div class="col-month-badge">${sorted.length - idx}</div>
          </td>
          <td>
            <div class="date-cell-wrap">
              <input type="date" class="row-input row-date-input pk-row-date" data-id="${r.id}" value="${r.date || ''}" />
            </div>
          </td>
          <td>
            <select class="row-select pk-row-type" data-id="${r.id}" style="width: 82px; text-align:center; text-align-last:center; font-weight:700; color:${typeColor};">
              <option value="기초" ${r.type === '기초' ? 'selected' : ''}>기초</option>
              <option value="입금" ${r.type === '입금' ? 'selected' : ''}>입금</option>
              <option value="출금" ${r.type === '출금' ? 'selected' : ''}>출금</option>
            </select>
          </td>
          <td>
            <select class="row-select row-account-select pk-row-account" data-id="${r.id}">
              ${accOptsHtml}
            </select>
          </td>
          <td>
            <input type="text" inputmode="numeric" class="row-input row-amount-input pk-row-amount" data-id="${r.id}" value="${formatNumber(r.amount)}" style="color:${typeColor};" />
          </td>
          <td>
            <input type="text" class="row-input row-desc-input pk-row-desc" data-id="${r.id}" value="${escapedDesc}" />
          </td>
          <td>
            <div style="display:flex; align-items:center; justify-content:center; gap:6px;">
              <input type="text" class="row-input row-note-input pk-row-note" data-id="${r.id}" value="${escapedNote}" />
              <button type="button" class="btn-delete-row pk-row-del" data-id="${r.id}" title="내역 삭제">✕</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

function setupParkingPage() {
  const pkEntryDate = document.getElementById('pkEntryDate');
  if (pkEntryDate && !pkEntryDate.value) {
    pkEntryDate.value = '2026-10-26';
  }

  const pkEntryAmount = document.getElementById('pkEntryAmount');
  if (pkEntryAmount) {
    pkEntryAmount.addEventListener('input', () => {
      const raw = pkEntryAmount.value.replace(/[^\d]/g, '');
      pkEntryAmount.value = raw ? parseInt(raw, 10).toLocaleString('ko-KR') : '';
    });
  }

  // 1) 좌측 요약표 인라인 이벤트 (비고 수정, 실제 통장금액 수정, 파킹계정 삭제)
  const summaryTable = document.getElementById('parkingSummaryTable');
  if (summaryTable) {
    summaryTable.addEventListener('input', (e) => {
      const target = e.target;
      if (target.classList.contains('pk-subacc-note-input')) {
        target.style.height = 'auto';
        if (target.scrollHeight > 26) {
          target.style.height = `${target.scrollHeight}px`;
        }
        const idx = parseInt(target.dataset.subaccIdx, 10);
        if (state.parking.subAccounts[idx]) {
          state.parking.subAccounts[idx].note = target.value;
          saveState();
        }
      } else if (target.id === 'inputActualBankBal') {
        const raw = target.value.replace(/[^\d]/g, '');
        const num = parseInt(raw, 10) || 0;
        state.parking.actualBankBalance = num;
        target.value = raw ? num.toLocaleString('ko-KR') : '';
        saveState();
        updateParkingKpiAndTotalsOnly();
      }
    });

    summaryTable.addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-del-subacc]');
      if (delBtn) {
        const idx = parseInt(delBtn.dataset.delSubacc, 10);
        const subAcc = state.parking.subAccounts[idx];
        if (!subAcc) return;
        state.parking.subAccounts.splice(idx, 1);
        saveState();
        renderParkingPage();
        showToast(`'${subAcc.name}' 파킹계정이 삭제되었습니다.`);
      }
    });
  }

  // 새 파킹계정 추가
  const btnAddSubAcc = document.getElementById('btnAddParkingSubAcc');
  const newSubAccInput = document.getElementById('newParkingSubAccInput');
  function handleAddParkingSubAcc() {
    if (!newSubAccInput) return;
    const name = newSubAccInput.value.trim();
    if (!name) {
      showToast('추가할 파킹계정명을 입력해주세요.');
      newSubAccInput.focus();
      return;
    }
    if (state.parking.subAccounts.some((a) => a.name === name)) {
      showToast(`'${name}' 파킹계정이 이미 존재합니다.`);
      return;
    }
    state.parking.subAccounts.push({ name, note: '' });
    newSubAccInput.value = '';
    saveState();
    renderParkingPage();
    showToast(`'${name}' 파킹계정이 추가되었습니다.`);
  }
  if (btnAddSubAcc) btnAddSubAcc.addEventListener('click', handleAddParkingSubAcc);
  if (newSubAccInput) {
    newSubAccInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleAddParkingSubAcc();
      }
    });
  }

  // 2) 우측 상단: 고정비(예적금 이체 금액) 테이블 이벤트
  const fixedTable = document.getElementById('fixedTransferTable');
  if (fixedTable) {
    fixedTable.addEventListener('input', (e) => {
      const target = e.target;
      if (target.classList.contains('ft-day-label-input')) {
        const idx = parseInt(target.dataset.ftIdx, 10);
        if (state.parking.fixedTransfers[idx]) {
          state.parking.fixedTransfers[idx].dayLabel = target.value;
          saveState();
          updateParkingKpiAndTotalsOnly();
        }
      } else if (target.classList.contains('ft-amount-input')) {
        const idx = parseInt(target.dataset.ftIdx, 10);
        if (state.parking.fixedTransfers[idx]) {
          const raw = target.value.replace(/[^\d]/g, '');
          const num = parseInt(raw, 10) || 0;
          state.parking.fixedTransfers[idx].amount = num;
          target.value = raw ? num.toLocaleString('ko-KR') : '';
          saveState();
          updateParkingKpiAndTotalsOnly();
        }
      }
    });

    fixedTable.addEventListener('click', (e) => {
      const starBtn = e.target.closest('[data-ft-star]');
      if (starBtn) {
        const idx = parseInt(starBtn.dataset.ftStar, 10);
        if (state.parking.fixedTransfers[idx]) {
          state.parking.fixedTransfers[idx].highlight = !state.parking.fixedTransfers[idx].highlight;
          saveState();
          renderParkingPage();
        }
        return;
      }

      const delBtn = e.target.closest('[data-ft-del]');
      if (delBtn) {
        const idx = parseInt(delBtn.dataset.ftDel, 10);
        if (state.parking.fixedTransfers.length <= 1) {
          showToast('최소 1개의 고정비 이체 칸은 유지되어야 합니다.');
          return;
        }
        const removed = state.parking.fixedTransfers.splice(idx, 1)[0];
        saveState();
        renderParkingPage();
        showToast(`'${removed.dayLabel || '고정비'}' 칸이 삭제되었습니다.`);
      }
    });
  }

  const btnAddFixedTransfer = document.getElementById('btnAddFixedTransfer');
  if (btnAddFixedTransfer) {
    btnAddFixedTransfer.addEventListener('click', () => {
      state.parking.fixedTransfers.push({
        id: 'ft_' + Date.now(),
        dayLabel: '신규이체일',
        amount: 0,
        highlight: false
      });
      saveState();
      renderParkingPage();
      showToast('새 고정비(예적금 이체일) 칸이 추가되었습니다.');
    });
  }

  // 3) 우측 하단: 카드사용내역 & 월별 통장최소금액 테이블 이벤트
  const dueDayInput = document.getElementById('inputTargetDueDay');
  if (dueDayInput) {
    dueDayInput.addEventListener('input', () => {
      const d = Math.min(31, Math.max(1, parseInt(dueDayInput.value, 10) || 11));
      state.parking.targetDueDay = d;
      const th = document.getElementById('cardMinBalHeaderTh');
      if (th) th.textContent = `통장최소금액(${d}일)`;
      saveState();
      updateParkingKpiAndTotalsOnly();
    });
  }

  const btnAddCardComp = document.getElementById('btnAddCardCompany');
  const newCardCompInput = document.getElementById('newCardCompanyInput');
  function handleAddCardCompany() {
    if (!newCardCompInput) return;
    const comp = newCardCompInput.value.trim();
    if (!comp) {
      showToast('추가할 카드사명을 입력해주세요.');
      newCardCompInput.focus();
      return;
    }
    if (state.parking.cardCompanies.includes(comp)) {
      showToast(`'${comp}' 카드사가 이미 등록되어 있습니다.`);
      return;
    }
    state.parking.cardCompanies.push(comp);
    newCardCompInput.value = '';
    saveState();
    renderParkingPage();
    showToast(`'${comp}' 카드사 열이 추가되었습니다.`);
  }
  if (btnAddCardComp) btnAddCardComp.addEventListener('click', handleAddCardCompany);
  if (newCardCompInput) {
    newCardCompInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleAddCardCompany();
      }
    });
  }

  const cardTable = document.getElementById('cardMinBalanceTable');
  if (cardTable) {
    cardTable.addEventListener('input', (e) => {
      const target = e.target;
      if (target.classList.contains('card-bill-input')) {
        const m = parseInt(target.dataset.month, 10);
        const comp = target.dataset.company;
        if (!state.parking.monthlyCardBills[m]) {
          state.parking.monthlyCardBills[m] = {};
        }
        const raw = target.value.replace(/[^\d]/g, '');
        const num = parseInt(raw, 10) || 0;
        state.parking.monthlyCardBills[m][comp] = num;
        target.value = raw ? num.toLocaleString('ko-KR') : '';
        saveState();
        updateParkingKpiAndTotalsOnly();
      }
    });

    cardTable.addEventListener('click', (e) => {
      const monthCell = e.target.closest('[data-select-month]');
      if (monthCell) {
        const m = parseInt(monthCell.dataset.selectMonth, 10);
        state.parking.selectedMonth = m;
        saveState();
        renderParkingPage();
        return;
      }

      const delCompBtn = e.target.closest('[data-del-comp]');
      if (delCompBtn) {
        const cIdx = parseInt(delCompBtn.dataset.delComp, 10);
        const compName = state.parking.cardCompanies[cIdx];
        if (!compName) return;
        if (state.parking.cardCompanies.length <= 1) {
          showToast('최소 1개의 카드사 열은 유지되어야 합니다.');
          return;
        }
        if (!confirm(`'${compName}' 카드사 열을 삭제하시겠습니까?`)) return;
        state.parking.cardCompanies.splice(cIdx, 1);
        saveState();
        renderParkingPage();
        showToast(`'${compName}' 카드사 열이 삭제되었습니다.`);
      }
    });
  }

  // 4) 하단 파킹통장 입출금 단건 추가 폼
  const pkForm = document.getElementById('parkingEntryForm');
  if (pkForm) {
    pkForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const dateVal = document.getElementById('pkEntryDate').value;
      const typeVal = document.getElementById('pkEntryType').value;
      const accVal = document.getElementById('pkEntryAccount').value;
      const rawAmt = document.getElementById('pkEntryAmount').value.replace(/[^\d]/g, '');
      const amtVal = parseInt(rawAmt, 10) || 0;
      const descVal = document.getElementById('pkEntryDesc').value.trim();
      const noteVal = document.getElementById('pkEntryNote').value.trim();

      if (!dateVal || amtVal <= 0) {
        showToast('날짜와 올바른 금액을 입력해주세요.');
        return;
      }

      const nextId = state.parking.rows.reduce((max, r) => Math.max(max, r.id || 0), 0) + 1;
      state.parking.rows.push({
        id: nextId,
        date: dateVal,
        type: typeVal,
        account: accVal,
        amount: amtVal,
        desc: descVal || `${accVal} ${typeVal}`,
        note: noteVal
      });

      document.getElementById('pkEntryAmount').value = '';
      document.getElementById('pkEntryDesc').value = '';
      document.getElementById('pkEntryNote').value = '';

      saveState();
      renderParkingPage();
      showToast(`파킹통장 [${typeVal}] ${accVal} ${formatNumber(amtVal)}원 내역이 추가되었습니다.`);
    });
  }

  // 5) 하단 파킹통장 원장 필터 및 인라인 수정/삭제
  document.getElementById('pkFilterMonth')?.addEventListener('change', (e) => {
    state.parkingFilter.month = e.target.value;
    renderParkingLedgerTable();
  });
  document.getElementById('pkFilterType')?.addEventListener('change', (e) => {
    state.parkingFilter.type = e.target.value;
    renderParkingLedgerTable();
  });
  document.getElementById('pkFilterAccount')?.addEventListener('change', (e) => {
    state.parkingFilter.account = e.target.value;
    renderParkingLedgerTable();
  });
  document.getElementById('pkFilterSearch')?.addEventListener('input', (e) => {
    state.parkingFilter.search = e.target.value;
    renderParkingLedgerTable();
  });

  const pkLedgerTbody = document.getElementById('parkingLedgerTbody');
  if (pkLedgerTbody) {
    pkLedgerTbody.addEventListener('input', (e) => {
      const target = e.target;
      if (target.classList.contains('pk-row-amount')) {
        const raw = target.value.replace(/[^\d]/g, '');
        target.value = raw ? parseInt(raw, 10).toLocaleString('ko-KR') : '';
      }
    });

    pkLedgerTbody.addEventListener('change', (e) => {
      const target = e.target;
      const id = parseInt(target.dataset.id, 10);
      const row = state.parking.rows.find((r) => r.id === id);
      if (!row) return;

      if (target.classList.contains('pk-row-date')) {
        row.date = target.value;
      } else if (target.classList.contains('pk-row-type')) {
        row.type = target.value;
      } else if (target.classList.contains('pk-row-account')) {
        row.account = target.value;
      } else if (target.classList.contains('pk-row-amount')) {
        const raw = target.value.replace(/[^\d]/g, '');
        row.amount = parseInt(raw, 10) || 0;
      } else if (target.classList.contains('pk-row-desc')) {
        row.desc = target.value.trim();
      } else if (target.classList.contains('pk-row-note')) {
        row.note = target.value.trim();
      }

      saveState();
      renderParkingPage();
      showToast('파킹통장 내역이 수정되어 상단 요약표에 자동 반영되었습니다.');
    });

    pkLedgerTbody.addEventListener('click', (e) => {
      const delBtn = e.target.closest('.pk-row-del');
      if (!delBtn) return;
      const id = parseInt(delBtn.dataset.id, 10);
      const idx = state.parking.rows.findIndex((r) => r.id === id);
      if (idx === -1) return;
      const removed = state.parking.rows.splice(idx, 1)[0];
      saveState();
      renderParkingPage();
      showToast(`파킹통장 [${removed.account} ${formatNumber(removed.amount)}원] 내역이 삭제되었습니다.`);
    });
  }

  document.getElementById('btnExportParkingExcel')?.addEventListener('click', exportParkingToExcel);
}

function exportParkingToExcel() {
  if (typeof XLSX === 'undefined') {
    showToast('엑셀 라이브러리를 불러오는 중입니다.');
    return;
  }
  if (!state.parking) return;

  const wb = XLSX.utils.book_new();
  const stats = getParkingSubAccountStats();
  const fixedSum = getFixedTransferSum();
  const actualBal = Number(state.parking.actualBankBalance) || 0;
  const diffBal = actualBal - stats.sumBalance;
  const dueDay = state.parking.targetDueDay || 11;

  // 시트 1: 파킹통장 관리 내역 및 원장
  const sheet1AoA = [
    ['파킹통장 계정별 관리 내역'],
    ['구분', '기초', '입금', '출금', '잔액', '비고']
  ];
  stats.list.forEach((item) => {
    sheet1AoA.push([item.name, item.base, item.deposit, item.withdraw, item.balance, item.note || '']);
  });
  sheet1AoA.push(['합계', stats.sumBase, stats.sumDeposit, stats.sumWithdraw, stats.sumBalance, '']);
  sheet1AoA.push(['통장금액', actualBal, '차액(통장-장부)', diffBal, '', '']);
  sheet1AoA.push([]);
  sheet1AoA.push(['파킹통장 입출금 상세 원장']);
  sheet1AoA.push(['No.', '날짜', '구분', '계정', '금액', '적요', '비고']);

  state.parking.rows.forEach((r, idx) => {
    sheet1AoA.push([idx + 1, r.date, r.type, r.account, r.amount, r.desc || '', r.note || '']);
  });

  const ws1 = XLSX.utils.aoa_to_sheet(sheet1AoA);
  ws1['!cols'] = [{ wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 16 }, { wch: 28 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, ws1, '파킹통장_관리내역');

  // 시트 2: 예적금 고정비 & 카드사용내역 & 월별 통장최소금액
  const ftList = state.parking.fixedTransfers || [];
  const companies = state.parking.cardCompanies || [];

  const sheet2AoA = [
    ['정기 이체금액 (매월 고정비)'],
    ['구분', ...ftList.map((f) => f.dayLabel), '합계'],
    ['금액', ...ftList.map((f) => Number(f.amount) || 0), fixedSum],
    [],
    ['* 카드사용내역 및 월별 통장최소금액'],
    ['월', ...companies, '계', `통장최소금액(${dueDay}일)`]
  ];

  const compTotals = companies.map(() => 0);
  let annualCardSum = 0;
  let annualMinBalSum = 0;

  for (let m = 1; m <= 12; m++) {
    const bills = state.parking.monthlyCardBills[m] || {};
    let mCardSum = 0;
    const rowVals = companies.map((comp, cIdx) => {
      const v = Number(bills[comp]) || 0;
      mCardSum += v;
      compTotals[cIdx] += v;
      return v;
    });
    const mMinBal = mCardSum + fixedSum;
    annualCardSum += mCardSum;
    annualMinBalSum += mMinBal;
    sheet2AoA.push([`${m}월`, ...rowVals, mCardSum, mMinBal]);
  }

  sheet2AoA.push(['계', ...compTotals, annualCardSum, annualMinBalSum]);

  const ws2 = XLSX.utils.aoa_to_sheet(sheet2AoA);
  ws2['!cols'] = [{ wch: 10 }, ...companies.map(() => ({ wch: 14 })), { wch: 16 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, ws2, '통장최소금액_카드고정비');

  XLSX.writeFile(wb, `가계부_파킹통장_및_통장최소금액_${state.selectedYear}년.xlsx`);
  showToast('파킹통장 및 통장최소금액 엑셀 파일이 다운로드되었습니다.');
}

/* ========================================================
   [전체 데이터 백업 & 데이터 복원 & 전체 자료 초기화]
   ======================================================== */
let pendingRestorePayload = null;

function createBackupPayload() {
  const now = new Date();
  return {
    appName: '어디갔지? (스마트 가계부)',
    backupVersion: 1,
    exportedAt: now.toISOString(),
    selectedYear: state.selectedYear,
    selectedMonth: state.selectedMonth,
    settings: JSON.parse(JSON.stringify(state.settings || { cardStartDay: 3, cardEndDay: 2 })),
    accounts: JSON.parse(JSON.stringify(state.accounts || [])),
    rows: JSON.parse(JSON.stringify(state.rows || [])),
    parking: JSON.parse(JSON.stringify(state.parking || {}))
  };
}

function backupAllData() {
  try {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const dateStr = `${yyyy}-${mm}-${dd}`;

    const backupPayload = createBackupPayload();

    const jsonString = JSON.stringify(backupPayload, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `어디갔지_데이터백업_${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast(
      `💾 전체 데이터 백업 완료! (계정 ${state.accounts.length}개 · 지출원장 ${state.rows.length}건 · 파킹원장 ${state.parking?.rows?.length || 0}건)`
    );
  } catch (err) {
    console.error('Data backup error:', err);
    showToast('❌ 데이터 백업 중 오류가 발생했습니다.');
  }
}

function resetFilterDomInputs() {
  const elMap = {
    filterStartDate: '',
    filterEndDate: '',
    ledgerYearFilter: 'ALL',
    ledgerMonthFilter: 'ALL',
    ledgerAccountFilter: 'ALL',
    ledgerSearchInput: '',
    pkFilterMonth: 'ALL',
    pkFilterType: 'ALL',
    pkFilterAccount: 'ALL',
    pkFilterSearch: ''
  };
  Object.entries(elMap).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  });
}

function executeFullDataReset() {
  const nowMonth = new Date().getMonth() + 1;
  const nowYear = new Date().getFullYear();

  state.settings = {
    cardStartDay: 3,
    cardEndDay: 2
  };
  state.accounts = [];
  state.rows = [];
  state.selectedYear = nowYear;
  state.selectedMonth = nowMonth;

  state.parking = {
    subAccounts: [],
    actualBankBalance: 0,
    targetDueDay: 11,
    selectedMonth: nowMonth,
    fixedTransfers: [],
    cardCompanies: [],
    monthlyCardBills: {},
    rows: []
  };

  state.ledgerFilter = {
    year: 'ALL',
    account: 'ALL',
    search: '',
    startDate: '',
    endDate: '',
    month: 'ALL',
    limitCount: 100
  };
  state.parkingFilter = {
    month: 'ALL',
    type: 'ALL',
    account: 'ALL',
    search: ''
  };

  resetFilterDomInputs();
  saveState();
  populateAccountSelects();
  renderDashboard();
  renderLedger();
  renderBriefingPage();
  renderParkingPage();

  showToast('🗑️ 입력된 데이터, 계정, 한도, 파킹통장 등 모든 자료가 초기화되었습니다.');
}

function applyRestoredData(parsed) {
  if (!parsed) return false;

  if (parsed.settings && typeof parsed.settings === 'object') {
    state.settings = {
      cardStartDay: Math.min(31, Math.max(1, parseInt(parsed.settings.cardStartDay, 10) || 3)),
      cardEndDay: Math.min(31, Math.max(1, parseInt(parsed.settings.cardEndDay, 10) || 2))
    };
  }

  if (Array.isArray(parsed.accounts)) {
    state.accounts = JSON.parse(JSON.stringify(parsed.accounts));
  }

  if (Array.isArray(parsed.rows)) {
    state.rows = parsed.rows.map((r) => ({
      ...r,
      month: r.month || getMonthFromDate(r.date)
    }));
  }

  if (parsed.parking && typeof parsed.parking === 'object') {
    state.parking = JSON.parse(JSON.stringify(parsed.parking));
    if (!Array.isArray(state.parking.subAccounts)) state.parking.subAccounts = [];
    if (!Array.isArray(state.parking.fixedTransfers)) state.parking.fixedTransfers = [];
    if (!Array.isArray(state.parking.cardCompanies)) state.parking.cardCompanies = [];
    if (!state.parking.monthlyCardBills || typeof state.parking.monthlyCardBills !== 'object') {
      state.parking.monthlyCardBills = {};
    }
    if (!Array.isArray(state.parking.rows)) state.parking.rows = [];
  }

  const years = state.rows.map((r) => getYearFromDate(r.date));
  if (parsed.selectedYear) {
    state.selectedYear = Number(parsed.selectedYear) || 2026;
  } else if (years.length > 0) {
    state.selectedYear = Math.max(...years);
  }

  if (parsed.selectedMonth !== undefined) {
    state.selectedMonth = Number(parsed.selectedMonth);
  } else {
    const yearRows = state.rows.filter((r) => getYearFromDate(r.date) === state.selectedYear);
    const monthsWithData = new Set(yearRows.map((r) => r.month));
    for (let m = 12; m >= 1; m--) {
      if (monthsWithData.has(m)) {
        state.selectedMonth = m;
        break;
      }
    }
  }

  state.ledgerFilter = {
    year: 'ALL',
    account: 'ALL',
    search: '',
    startDate: '',
    endDate: '',
    month: 'ALL',
    limitCount: 100
  };
  state.parkingFilter = {
    month: 'ALL',
    type: 'ALL',
    account: 'ALL',
    search: ''
  };

  resetFilterDomInputs();
  saveState();
  populateAccountSelects();
  renderDashboard();
  renderLedger();
  renderBriefingPage();
  renderParkingPage();

  showToast(
    `📂 데이터 복원 완료! (계정 ${state.accounts.length}개 · 지출원장 ${state.rows.length}건 · 파킹원장 ${state.parking?.rows?.length || 0}건 복원됨)`
  );
  return true;
}

function restoreAllDataFromFile(file) {
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const parsed = JSON.parse(e.target.result);

      if (!parsed || (!Array.isArray(parsed.rows) && !parsed.parking && !Array.isArray(parsed.accounts))) {
        showToast('❌ 올바른 [어디갔지?] 데이터 백업 파일(.json)이 아닙니다.');
        return;
      }

      const ledgerCount = Array.isArray(parsed.rows) ? parsed.rows.length : 0;
      const accCount = Array.isArray(parsed.accounts) ? parsed.accounts.length : 0;
      const totalLimitSum = Array.isArray(parsed.accounts)
        ? parsed.accounts.reduce((s, a) => s + (Number(a.limit) || 0), 0)
        : 0;
      const pkSubAccCount = Array.isArray(parsed.parking?.subAccounts) ? parsed.parking.subAccounts.length : 0;
      const pkCount = Array.isArray(parsed.parking?.rows) ? parsed.parking.rows.length : 0;
      const exportedDateStr = parsed.exportedAt
        ? new Date(parsed.exportedAt).toLocaleString('ko-KR')
        : '알 수 없음';

      const restoreModal = document.getElementById('restoreConfirmModal');
      const summaryBox = document.getElementById('restoreModalSummaryBox');

      if (restoreModal && summaryBox) {
        pendingRestorePayload = parsed;
        summaryBox.innerHTML = `
          <div style="font-weight: 800; font-size: 0.96rem; color: #1e3a8a; margin-bottom: 10px;">
            선택한 백업 파일로 모든 자료를 복원하시겠습니까?
          </div>
          <div style="display: flex; flex-direction: column; gap: 5px; background: #fff; padding: 10px 12px; border-radius: 8px; border: 1px solid #dbeafe; margin-bottom: 10px;">
            <div>• <strong>백업 일시:</strong> ${exportedDateStr}</div>
            <div>• <strong>계정과목 및 월 한도:</strong> ${accCount}개 계정 (총 한도 ${formatNumber(totalLimitSum)}원)</div>
            <div>• <strong>지출 원장 내역:</strong> ${formatNumber(ledgerCount)}건</div>
            <div>• <strong>파킹통장 및 통장최소금액:</strong> ${pkSubAccCount}개 파킹계정 · 원장 ${formatNumber(pkCount)}건</div>
          </div>
          <div style="font-size: 0.8rem; color: #64748b;">
            ※ <strong>[예, 백업 파일로 복원합니다]</strong> 버튼을 누르면 백업 파일의 모든 데이터·계정·한도가 즉시 복구됩니다.
          </div>
        `;
        restoreModal.classList.add('open');
      } else {
        applyRestoredData(parsed);
      }
    } catch (err) {
      console.error('Data restore error:', err);
      showToast('❌ 백업 파일을 읽는 중 오류가 발생했습니다. 파일 형식을 확인해주세요.');
    }
  };
  reader.readAsText(file, 'utf-8');
}

function setupResetAllAndRestoreModals() {
  const btnResetAll = document.getElementById('btnResetAllData');
  const resetModal = document.getElementById('resetAllModal');
  const headerTitle = document.getElementById('resetModalHeaderTitle');
  const step1 = document.getElementById('resetModalStep1');
  const step2 = document.getElementById('resetModalStep2');
  const summaryBox = document.getElementById('resetTargetSummaryBox');

  const btnClose = document.getElementById('btnCloseResetModal');
  const btnBackupNow = document.getElementById('btnResetModalBackupNow');
  const btnCancel1 = document.getElementById('btnResetModalCancel1');
  const btnNextStep = document.getElementById('btnResetModalNextStep');
  const btnCancel2 = document.getElementById('btnResetModalCancel2');
  const btnConfirmYes = document.getElementById('btnResetModalConfirmYes');

  function openResetModal() {
    if (!resetModal) return;
    const totalLimit = state.accounts.reduce((s, a) => s + (Number(a.limit) || 0), 0);
    const pkSubCount = state.parking?.subAccounts?.length || 0;
    const pkRowCount = state.parking?.rows?.length || 0;

    if (summaryBox) {
      summaryBox.innerHTML = `
        <div><span>• 입력된 지출 원장 내역</span><strong>${formatNumber(state.rows.length)}건 삭제</strong></div>
        <div><span>• 계정과목 및 월 한도 설정</span><strong>${state.accounts.length}개 계정 (한도 ${formatNumber(totalLimit)}원) 초기화</strong></div>
        <div><span>• 파킹통장 계정 및 입출금 원장</span><strong>${pkSubCount}개 계정 · ${formatNumber(pkRowCount)}건 초기화</strong></div>
        <div><span>• 정기 이체금액 및 월별 카드값</span><strong>전체 초기화 (0원)</strong></div>
      `;
    }

    if (headerTitle) headerTitle.textContent = '🚨 전체 자료 초기화 경고 (1/2단계)';
    if (step1) step1.style.display = 'flex';
    if (step2) step2.style.display = 'none';
    resetModal.classList.add('open');
  }

  function closeResetModal() {
    if (resetModal) resetModal.classList.remove('open');
  }

  if (btnResetAll) btnResetAll.addEventListener('click', openResetModal);
  if (btnClose) btnClose.addEventListener('click', closeResetModal);
  if (btnCancel1) btnCancel1.addEventListener('click', closeResetModal);
  if (btnCancel2) btnCancel2.addEventListener('click', closeResetModal);

  if (resetModal) {
    resetModal.addEventListener('click', (e) => {
      if (e.target === resetModal) closeResetModal();
    });
  }

  if (btnBackupNow) {
    btnBackupNow.addEventListener('click', () => {
      backupAllData();
    });
  }

  if (btnNextStep) {
    btnNextStep.addEventListener('click', () => {
      if (headerTitle) headerTitle.textContent = '🚨 최종 초기화 확인 (2/2단계)';
      if (step1) step1.style.display = 'none';
      if (step2) step2.style.display = 'flex';
    });
  }

  if (btnConfirmYes) {
    btnConfirmYes.addEventListener('click', () => {
      executeFullDataReset();
      closeResetModal();
    });
  }

  // 데이터 복원 모달 이벤트
  const restoreModal = document.getElementById('restoreConfirmModal');
  const btnCloseRestore = document.getElementById('btnCloseRestoreModal');
  const btnCancelRestore = document.getElementById('btnRestoreModalCancel');
  const btnConfirmRestore = document.getElementById('btnRestoreModalConfirmYes');

  function closeRestoreModal() {
    pendingRestorePayload = null;
    if (restoreModal) restoreModal.classList.remove('open');
  }

  if (btnCloseRestore) btnCloseRestore.addEventListener('click', closeRestoreModal);
  if (btnCancelRestore) btnCancelRestore.addEventListener('click', closeRestoreModal);
  if (restoreModal) {
    restoreModal.addEventListener('click', (e) => {
      if (e.target === restoreModal) closeRestoreModal();
    });
  }
  if (btnConfirmRestore) {
    btnConfirmRestore.addEventListener('click', () => {
      if (pendingRestorePayload) {
        applyRestoredData(pendingRestorePayload);
      }
      closeRestoreModal();
    });
  }
}

function setupHelpModal() {
  const modal = document.getElementById('helpModal');
  const btnOpen = document.getElementById('btnOpenHelpModal');
  const btnClose = document.getElementById('btnCloseHelpModal');
  const btnBottomClose = document.getElementById('btnBottomCloseHelpModal');

  function openHelp() {
    if (modal) modal.classList.add('open');
  }

  function closeHelp() {
    if (modal) modal.classList.remove('open');
  }

  if (btnOpen) btnOpen.addEventListener('click', openHelp);
  if (btnClose) btnClose.addEventListener('click', closeHelp);
  if (btnBottomClose) btnBottomClose.addEventListener('click', closeHelp);

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeHelp();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && modal.classList.contains('open')) {
      closeHelp();
    }
  });
}




