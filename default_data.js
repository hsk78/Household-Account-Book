// 배포용 초기 빈 데이터 (모든 개인 입력 자료·계정·한도 초기화 상태)
window.INITIAL_LEDGER_DATA = [];

window.INITIAL_PARKING_DATA = {
  subAccounts: [],
  actualBankBalance: 0,
  targetDueDay: 11,
  selectedMonth: new Date().getMonth() + 1,
  fixedTransfers: [],
  cardCompanies: [],
  monthlyCardBills: {},
  rows: []
};
