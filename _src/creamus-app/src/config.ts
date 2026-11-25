/* ─────────────────────────────────────────────
   크림어스 가게 기본 정보 (손님 화면에 그대로 보여요)
   여기를 고치고 다시 올리면 모든 손님 휴대폰에 반영돼요.
   ───────────────────────────────────────────── */
export const SHOP = {
  name: '크림어스',
  nameEn: 'Creamus',
  address: '부산 수영구 광안로41번길 14 1층',
  phone: '0507-1302-1431',
  kakaoChatUrl: 'http://pf.kakao.com/_dwzxhX/chat',
  instagram: '',
  /** 입금 계좌 — 비워 두면 "상담 후 안내"로 나가요 */
  bank: { name: '', account: '', holder: '' },
  /** 정기 휴무 요일 (0=일 ~ 6=토). 예: [1] = 매주 월요일 */
  weeklyHolidays: [] as number[],
  /** 픽업 시간 */
  pickupStart: '12:00',
  pickupEnd: '19:30',
  pickupStepMin: 30,
  /** 오늘부터 며칠 뒤부터 예약 가능한지 (1 = 내일부터) */
  minLeadDays: 1,
  /** 몇 달 뒤까지 달력에 보여줄지 */
  maxMonthsAhead: 2,
  /** 사장님 화면 기본 PIN */
  defaultPin: '1234',
  maxPhotos: 3,
  letterLimit: 15,
  letterOverFee: 1000
};
