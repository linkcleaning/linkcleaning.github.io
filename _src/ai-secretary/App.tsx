import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Sun,
  Cloud,
  CloudRain,
  CloudSun,
  CloudFog,
  CloudSnow,
  CloudLightning,
  CloudDrizzle,
  Droplets,
  Umbrella,
  Wind,
  RefreshCw,
  CircleCheck,
  Circle,
  Plus,
  Trash2,
  Pencil,
  X,
  Search,
  Sparkles,
  Copy,
  Settings,
  Flame,
  ClipboardList,
  Newspaper,
  KeyRound,
  StickyNote,
  Check,
  TriangleAlert,
  ExternalLink,
  ChevronUp,
  ChevronDown,
  Save,
  Volume2,
  Square,
  Mic,
  MicOff,
  Smartphone,
  Wallet,
  Wrench,
  Phone,
  LayoutGrid,
  Play,
  Download,
  TrendingUp,
  ArrowLeft,
  ClipboardCheck,
  type LucideIcon,
} from 'lucide-react';
import BuildingView from './office3d/BuildingView';

/* =========================================================
 *  타입 정의
 * ========================================================= */
type Tab = 'brief' | 'approve' | 'routine' | 'sales' | 'keyword' | 'memo' | 'siri' | 'health';
type CityKey = 'jeju' | 'seogwipo';
type PlaceKey = CityKey | 'here'; // here = 휴대폰 현재 위치
interface HerePos {
  lat: number;
  lon: number;
  name: string;
  at: number;
}
type WeatherKind = 'rain' | 'humid' | 'clear';
type Season = 'spring' | 'summer' | 'autumn' | 'winter';

interface Weather {
  place: PlaceKey;
  placeName: string;
  temp: number;
  feels: number;
  humidity: number;
  code: number;
  wind: number; // m/s
  popNow: number; // 현재 시간대 강수확률
  popRest: number; // 오늘 남은 시간 중 최고 강수확률
  popMax: number; // 오늘 하루 최고 강수확률
  tMax: number;
  tMin: number;
  fetchedAt: number;
}

interface Routine {
  id: string;
  category: string;
  title: string;
  emoji: string;
  subs: string[]; // 예: ['아침','점심','저녁'] — 비어 있으면 단일 체크
}

interface RoutineDay {
  date: string;
  checks: Record<string, boolean>;
}

type History = Record<string, { done: number; total: number }>;

interface Keyword {
  id: string;
  text: string;
}

interface RankRec {
  place?: number; // (구버전) 플레이스 수동 기록 — 0 = 권외
  blog?: number; // 블로그 검색 순위 — 0 = 권외
  web?: number; // 홈페이지(웹문서) 검색 순위 — 0 = 권외
  auto?: Partial<Record<RankField, boolean>>; // 자동 체크로 들어간 값 표시
}
type RankField = 'place' | 'blog' | 'web';
const RANK_FIELDS: { key: RankField; label: string; where: string }[] = [
  { key: 'blog', label: '블로그', where: 'm_blog' },
  { key: 'web', label: '홈페이지', where: 'm_web' },
];
const rankLabel = (f: RankField) => RANK_FIELDS.find((x) => x.key === f)?.label ?? '플레이스';

interface AutoRankResult {
  ok: boolean;
  error?: string;
  blog?: { rank: number; title?: string; link?: string } | null;
  web?: { rank: number; title?: string; link?: string } | null;
}
type RankBook = Record<string, Record<string, RankRec>>; // [날짜][키워드ID]
type GoldenMode = 'local' | 'ai' | 'data';

interface GoldenKeyword {
  kw: string;
  reason: string;
  total?: number; // 월간 검색수 (PC+모바일) — 데이터 추천일 때만
  pc?: number;
  mobile?: number;
  comp?: string; // 경쟁 정도: 낮음 | 중간 | 높음
  regional?: boolean;
}
interface GoldenTitle {
  title: string;
  intro: string;
}
interface Golden {
  date: string;
  source: 'ai' | 'local' | 'data' | 'agent';
  keywords: GoldenKeyword[];
  titles: GoldenTitle[];
  pool?: GoldenKeyword[]; // 데이터 추천 후보 TOP (점수순)
  titleBy?: 'ai' | 'local';
}

interface Memo {
  id: string;
  text: string;
  tag: string;
  done: boolean;
  createdAt: number;
}

interface AppSettings {
  geminiKey: string;
  geminiModel: string;
  company: string;
  years: number;
  defaultCity: CityKey;
  iconStyle?: IconStyle;
  rankWorkerUrl?: string; // 네이버 순위 자동 체크 중계 서버(Cloudflare Worker) 주소
  blogId?: string; // 내 네이버 블로그 ID 또는 주소
  siteDomain?: string; // 내 홈페이지 도메인
  monthlyTarget?: number; // 이번 달 매출 목표 (원)
  reviewUrl?: string; // 네이버 리뷰 작성 링크
  hubPin?: string; // 링크 허브(세무장부·순위노트·자동콜백) 읽기 비밀번호 — 코드에 넣지 않고 이 폰에만 저장
}

type IconStyle = 'vip' | 'emerald' | 'mono';

/* =========================================================
 *  기본값 & 상수
 * ========================================================= */
const CITIES: Record<CityKey, { name: string; lat: number; lon: number }> = {
  jeju: { name: '제주시', lat: 33.4996, lon: 126.5312 },
  seogwipo: { name: '서귀포시', lat: 33.2541, lon: 126.56 },
};

const DEFAULT_ROUTINES: Routine[] = [
  { id: 'r1', category: '오전 루틴', title: '출근 거울샷 촬영 완료', emoji: '📸', subs: [] },
  { id: 'r2', category: '건강 관리', title: '아침/점심/저녁 약 챙겨 먹기', emoji: '💊', subs: ['아침', '점심', '저녁'] },
  { id: 'r3', category: '마케팅 루틴', title: '네이버 블로그 포스팅 1건 작성', emoji: '✍️', subs: [] },
  { id: 'r4', category: '채널 관리', title: '스마트플레이스 새소식 / 당근마켓 소식 업데이트', emoji: '🥕', subs: [] },
  { id: 'r5', category: '현장 관리', title: '내일 청소 스케줄 확인 및 장비·약품 점검', emoji: '🛠️', subs: [] },
];

const DEFAULT_KEYWORDS: Keyword[] = [
  '제주청소업체',
  '제주입주청소',
  '제주이사청소',
  '서귀포입주청소',
  '서귀포청소업체',
  '제주상가청소',
].map((text, i) => ({ id: `k${i + 1}`, text }));

const DEFAULT_SETTINGS: AppSettings = {
  geminiKey: '',
  geminiModel: 'gemini-2.5-flash',
  company: '링크클린',
  years: 12,
  defaultCity: 'jeju',
  iconStyle: 'vip',
  rankWorkerUrl: '',
  blogId: '',
  siteDomain: 'linkclean.co.kr',
};

/** 중계 서버로 키워드 1개의 블로그·홈페이지 순위를 받아옴 */
async function fetchAutoRank(s: AppSettings, keyword: string): Promise<AutoRankResult> {
  const base = (s.rankWorkerUrl || '').trim().replace(/\/+$/, '');
  const qs = new URLSearchParams({ q: keyword });
  if (s.blogId?.trim()) qs.set('blog', s.blogId.trim());
  else if (s.company?.trim()) qs.set('name', s.company.trim());
  if (s.siteDomain?.trim()) qs.set('site', s.siteDomain.trim());
  const res = await fetch(`${base}/?${qs.toString()}`);
  let data: AutoRankResult;
  try {
    data = (await res.json()) as AutoRankResult;
  } catch {
    throw new Error(`중계 서버 응답 오류 (${res.status})`);
  }
  if (!res.ok || !data.ok) throw new Error(data.error || `중계 서버 오류 (${res.status})`);
  return data;
}

const MEMO_TAGS = [
  { key: '아이디어', cls: 'bg-cw/15 text-amber-200 border-cw/30' },
  { key: '고객', cls: 'bg-sky-400/15 text-sky-200 border-sky-400/30' },
  { key: '주문', cls: 'bg-emerald-400/15 text-emerald-200 border-emerald-400/30' },
  { key: '할 일', cls: 'bg-rose-400/15 text-rose-200 border-rose-400/30' },
];

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const SK = 'aisec:'; // localStorage 키 접두어

/* =========================================================
 *  유틸
 * ========================================================= */
const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (d: Date = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (s: string, n: number) => {
  const [y, m, d] = s.split('-').map(Number);
  return ymd(new Date(y, m - 1, d + n));
};
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36);

function hashStr(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function pickN<T>(arr: T[], n: number, r: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      return true;
    } catch {
      return false;
    }
  }
}

const naverSearchUrl = (q: string, where?: string) =>
  `https://m.search.naver.com/search.naver?${where ? `where=${where}&` : ''}query=${encodeURIComponent(q)}`;

/* =========================================================
 *  음성: TTS(speechSynthesis) & 받아쓰기(SpeechRecognition)
 * ========================================================= */
function speakKo(text: string, onEnd?: () => void) {
  const synth = window.speechSynthesis;
  if (!synth) return false;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ko-KR';
  u.rate = 1;
  u.pitch = 1;
  const voice = synth.getVoices().find((v) => (v.lang || '').replace('_', '-').toLowerCase().startsWith('ko'));
  if (voice) u.voice = voice;
  u.onend = () => onEnd?.();
  u.onerror = () => onEnd?.();
  synth.speak(u);
  return true;
}

interface SRResultEvent {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}
interface SRLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SRResultEvent) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
function getSpeechRecognition(): (new () => SRLike) | null {
  const w = window as unknown as Record<string, unknown>;
  return ((w.SpeechRecognition || w.webkitSpeechRecognition) as (new () => SRLike) | undefined) ?? null;
}

const STORAGE_KEYS = ['tab', 'settings', 'routines', 'routineDay', 'history', 'keywords', 'ranks', 'golden', 'memos', 'deals', 'agentDone'];

/* =========================================================
 *  훅: localStorage 동기화 / 오늘 날짜 감지
 * ========================================================= */
function useLocal<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(SK + key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(SK + key, JSON.stringify(value));
    } catch {
      /* 저장공간 부족 등은 무시 */
    }
  }, [key, value]);
  return [value, setValue] as const;
}

/** 자정이 지나면(또는 다음 날 앱을 다시 열면) 새 날짜를 돌려줌 */
function useToday() {
  const [today, setToday] = useState(ymd());
  useEffect(() => {
    const check = () => setToday(ymd());
    const timer = setInterval(check, 30_000);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
    };
  }, []);
  return today;
}

/* =========================================================
 *  날씨 (Open-Meteo, API 키 불필요)
 * ========================================================= */
/** 휴대폰 GPS로 현재 좌표 받기 (권한을 물어봄) */
function getPosition(): Promise<{ lat: number; lon: number }> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(new Error('unsupported'));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
      (e) => reject(e),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 },
    );
  });
}

/** 좌표 → '제주시 노형동' 같은 동네 이름 (키 없는 무료 서비스, 실패하면 '현재 위치') */
async function placeNameOf(lat: number, lon: number): Promise<string> {
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=ko`,
    );
    if (!res.ok) throw new Error();
    const d = (await res.json()) as { city?: string; locality?: string; principalSubdivision?: string };
    const city = (d.city || d.principalSubdivision || '').trim();
    const loc = (d.locality || '').trim();
    const name = loc && loc !== city ? `${city} ${loc}`.trim() : city;
    return name || '현재 위치';
  } catch {
    return '현재 위치';
  }
}

async function fetchWeather(place: PlaceKey, here?: HerePos | null): Promise<Weather> {
  const base = place === 'here' && here ? { lat: here.lat, lon: here.lon, name: here.name } : CITIES[place === 'here' ? 'jeju' : place];
  const { lat, lon } = base;
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
    `&hourly=precipitation_probability` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
    `&wind_speed_unit=ms&timezone=Asia%2FSeoul&forecast_days=1`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('weather fetch failed');
  const d = await res.json();

  const nowKey = String(d.current.time).slice(0, 13); // YYYY-MM-DDTHH
  const times: string[] = d.hourly?.time ?? [];
  const probs: (number | null)[] = d.hourly?.precipitation_probability ?? [];
  const idx = times.findIndex((t) => t.startsWith(nowKey));
  const popNow = idx >= 0 ? probs[idx] ?? 0 : 0;
  let popRest = popNow;
  if (idx >= 0) {
    for (let i = idx; i < probs.length; i++) popRest = Math.max(popRest, probs[i] ?? 0);
  }

  return {
    place,
    placeName: base.name,
    temp: Math.round(d.current.temperature_2m * 10) / 10,
    feels: Math.round(d.current.apparent_temperature * 10) / 10,
    humidity: Math.round(d.current.relative_humidity_2m),
    code: Number(d.current.weather_code),
    wind: Math.round(d.current.wind_speed_10m * 10) / 10,
    popNow,
    popRest,
    popMax: d.daily?.precipitation_probability_max?.[0] ?? popRest,
    tMax: Math.round(d.daily?.temperature_2m_max?.[0] ?? d.current.temperature_2m),
    tMin: Math.round(d.daily?.temperature_2m_min?.[0] ?? d.current.temperature_2m),
    fetchedAt: Date.now(),
  };
}

function weatherInfo(code: number): { label: string; Icon: LucideIcon } {
  if (code === 0) return { label: '맑음', Icon: Sun };
  if (code <= 2) return { label: '구름 조금', Icon: CloudSun };
  if (code === 3) return { label: '흐림', Icon: Cloud };
  if (code === 45 || code === 48) return { label: '안개', Icon: CloudFog };
  if (code >= 51 && code <= 57) return { label: '이슬비', Icon: CloudDrizzle };
  if (code >= 61 && code <= 67) return { label: '비', Icon: CloudRain };
  if (code >= 71 && code <= 77) return { label: '눈', Icon: CloudSnow };
  if (code >= 80 && code <= 82) return { label: '소나기', Icon: CloudRain };
  if (code === 85 || code === 86) return { label: '눈 소나기', Icon: CloudSnow };
  if (code >= 95) return { label: '뇌우', Icon: CloudLightning };
  return { label: '흐림', Icon: Cloud };
}

function weatherKind(w: Weather): WeatherKind {
  if (w.code >= 51 || w.popRest >= 60) return 'rain';
  if (w.humidity >= 75 || w.popRest >= 30) return 'humid';
  return 'clear';
}

const CONDITION: Record<WeatherKind, { label: string; desc: string; cls: string; dot: string }> = {
  clear: {
    label: '환기·건조 최적',
    desc: '창문 개방 환기, 외부 유리창·베란다 물청소, 침구 건조 작업에 좋은 날입니다.',
    cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40',
    dot: 'bg-emerald-400',
  },
  humid: {
    label: '습도 높음·제습/살균 추천',
    desc: '물기 마감이 늦어집니다. 제습기·송풍기 지참, 욕실·주방은 살균 마감까지 챙기세요.',
    cls: 'bg-yellow-500/15 text-yellow-200 border-yellow-400/40',
    dot: 'bg-yellow-400',
  },
  rain: {
    label: '우천·실내 곰팡이/케어 집중',
    desc: '외부 작업은 미루고 욕실 곰팡이, 주방 기름때, 실내 살균 위주로 동선을 재배치하세요.',
    cls: 'bg-rose-500/15 text-rose-300 border-rose-400/40',
    dot: 'bg-rose-400',
  },
};

function seasonOf(month: number): Season {
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

/* =========================================================
 *  오늘의 제주/시즌 이슈
 * ========================================================= */
const MONTH_ISSUES: Record<number, { title: string; desc: string }[]> = {
  1: [
    { title: '겨울 결로·곰팡이 집중 관리', desc: '실내외 온도차로 창틀·베란다 결로가 심한 시기. 결로 제거 + 곰팡이 방지 코팅 제안 타이밍입니다.' },
    { title: '봄 이사철 조기예약 문의 시작', desc: '2~3월 이사철 대비 입주·이사청소 예약 문의가 늘기 시작합니다. 조기예약 할인 공지를 추천드립니다.' },
  ],
  2: [
    { title: '이사철 입주청소 성수기 진입', desc: '졸업·입학·인사이동으로 입주/이사청소가 몰립니다. 일정 선점과 인력 배치를 미리 점검하세요.' },
    { title: '겨우내 생긴 곰팡이 제거 수요', desc: '창틀 실리콘·벽지 모서리 곰팡이 제거 문의가 많은 시기입니다.' },
  ],
  3: [
    { title: '봄 이사철 최대 성수기', desc: '입주·이사청소 문의 피크. 후기 포스팅과 스마트플레이스 예약 응대 속도가 순위를 좌우합니다.' },
    { title: '황사 시작 – 창틀·방충망 청소', desc: '미세먼지·황사로 창틀과 방충망 오염이 빠르게 쌓입니다. 창틀 패키지 홍보 적기입니다.' },
  ],
  4: [
    { title: '송화가루·황사 창틀 청소 시즌', desc: '제주는 4~5월 송화가루가 심합니다. 창틀·베란다·방충망 청소 콘텐츠를 집중 발행하세요.' },
    { title: '신축 입주 물량 체크', desc: '신축 빌라·타운하우스 준공 일정을 확인하고 입주청소 단체 견적을 준비하세요.' },
  ],
  5: [
    { title: '에어컨 청소 예약 오픈 타이밍', desc: '본격 더위 전 에어컨 분해청소 예약을 미리 받으면 7월 과부하를 줄일 수 있습니다.' },
    { title: '여름 성수기 전 숙소 대청소', desc: '펜션·독채·한달살기 숙소의 여름 오픈 전 정비 청소 수요가 늘어납니다.' },
  ],
  6: [
    { title: '장마 대비 곰팡이·습기 케어', desc: '욕실·드레스룸·신발장 곰팡이 예방 청소와 제습 관리 콘텐츠가 잘 읽히는 시기입니다.' },
    { title: '에어컨 분해청소 피크 시작', desc: '에어컨 냄새 문의 급증. 작업 전후 사진으로 블로그 후기를 쌓으세요.' },
  ],
  7: [
    { title: '에어컨·곰팡이 최대 성수기', desc: '현장 일정이 가장 빡빡한 시기. 약품·필터 재고와 작업자 컨디션을 매일 점검하세요.' },
    { title: '관광 성수기 숙소 회전청소', desc: '체크아웃–체크인 사이 숙소 회전청소 수요가 많습니다. 고정 거래처 확보 기회입니다.' },
  ],
  8: [
    { title: '태풍·폭우 후 습기/침수 청소', desc: '태풍 소식이 있으면 침수·누수 후 청소, 곰팡이 긴급 케어 문의에 대비하세요.' },
    { title: '욕실·주방 악취 관리', desc: '고온다습으로 배수구·하수구 냄새 문의가 늘어납니다.' },
  ],
  9: [
    { title: '추석 전 대청소 수요', desc: '명절 전 거주청소·부모님 댁 청소 선물 수요를 겨냥한 포스팅을 추천합니다.' },
    { title: '태풍 후 외부 유리창·베란다 청소', desc: '염분·흙탕물 얼룩이 남은 외창·베란다 청소 문의가 늘어납니다.' },
  ],
  10: [
    { title: '가을 이사철 입주·이사청소', desc: '봄 다음 가는 이사 성수기입니다. 입주청소 후기 포스팅 비중을 높이세요.' },
    { title: '에어컨 청소 후 보관 & 환절기 케어', desc: '여름 내 사용한 에어컨 내부 곰팡이 제거 후 보관 청소를 제안할 타이밍입니다.' },
    { title: '감귤 수확철 – 별장·세컨하우스 관리', desc: '서귀포권 별장·세컨하우스 정기관리 문의가 늘어납니다. 정기계약 상품을 안내하세요.' },
  ],
  11: [
    { title: '겨울 전 결로 예방 청소', desc: '창틀 실리콘·결로 취약부 점검과 곰팡이 예방 코팅 제안 시기입니다.' },
    { title: '연말 상가·사무실 대청소 영업', desc: '연말 결산 전 상가·사무실 대청소 견적 문의가 늘어납니다. 상가청소 키워드를 강화하세요.' },
  ],
  12: [
    { title: '연말 대청소·사무실 청소 피크', desc: '종무식 전 사무실·상가 대청소 수요가 몰립니다. 일정 선점이 핵심입니다.' },
    { title: '결로·곰팡이 본격 시즌', desc: '난방 시작으로 결로가 심해집니다. 베란다·북향 방 곰팡이 케어 콘텐츠를 준비하세요.' },
  ],
};

function todayIssues(month: number, w: Weather | null) {
  const list: { tag: string; title: string; desc: string; warn?: boolean }[] = [];
  if (w) {
    const k = weatherKind(w);
    if (k === 'rain')
      list.push({ tag: '오늘 날씨', title: '우천 – 실내 작업 위주로 재배치', desc: '외부 유리창·베란다 물청소는 연기하고, 욕실·주방 곰팡이와 실내 살균 위주로 동선을 짜세요. 장비 방수 커버를 챙기세요.', warn: true });
    if (k === 'humid')
      list.push({ tag: '오늘 날씨', title: '고습도 – 제습·살균 마감 필수', desc: '물기가 늦게 마르면 얼룩·냄새가 남습니다. 제습기·송풍기를 지참하고 마무리 건조 시간을 넉넉히 잡으세요.' });
    if (k === 'clear')
      list.push({ tag: '오늘 날씨', title: '건조·환기 최적 – 외부 작업 적기', desc: '유리창·외벽·베란다 물청소와 매트리스·침구 건조 작업에 최적입니다. 비포/애프터 사진 찍기 좋은 날입니다.' });
    if (w.temp >= 30) list.push({ tag: '안전', title: '폭염 – 작업자 온열질환 주의', desc: '물·이온음료를 충분히 챙기고, 한낮 고강도 작업은 오전으로 당기세요.', warn: true });
    if (w.temp <= 3) list.push({ tag: '안전', title: '한파 – 물청소 동결 주의', desc: '외부 물청소 후 결빙 위험. 바닥 미끄럼과 장비 동파를 조심하세요.', warn: true });
    if (w.wind >= 9) list.push({ tag: '안전', title: '강풍 – 고소·외부 작업 주의', desc: '제주 특유의 강풍입니다. 사다리·외창 작업은 반드시 2인 1조로 진행하세요.', warn: true });
  }
  (MONTH_ISSUES[month] ?? []).forEach((i) => list.push({ tag: `${month}월 시즌`, ...i }));
  return list;
}

/* =========================================================
 *  황금키워드 – 내장 스마트 추천 알고리즘
 * ========================================================= */
const SEASON_POOL: Record<Season, GoldenKeyword[]> = {
  spring: [
    { kw: '제주 입주청소', reason: '봄 이사철 성수기로 검색량이 연중 최고 수준입니다.' },
    { kw: '제주 이사청소 비용', reason: '이사 앞둔 고객이 견적 비교 단계에서 가장 많이 찾는 롱테일입니다.' },
    { kw: '송화가루 창틀청소', reason: '4~5월 제주 송화가루로 창틀 오염 검색이 급증합니다.' },
    { kw: '제주 베란다 청소', reason: '황사·꽃가루 시즌에 베란다·방충망 청소 수요가 함께 오릅니다.' },
    { kw: '서귀포 입주청소', reason: '서귀포 신축·이주 수요로 경쟁 대비 전환율이 높은 키워드입니다.' },
    { kw: '제주 새집증후군 청소', reason: '신축 입주 고객이 입주청소와 함께 검색하는 연관 키워드입니다.' },
  ],
  summer: [
    { kw: '제주 에어컨청소', reason: '여름 피크 키워드. 사용 직전·사용 중 냄새 문의가 폭증합니다.' },
    { kw: '제주 곰팡이제거', reason: '고온다습한 제주 여름, 욕실·벽지 곰팡이 검색이 급증합니다.' },
    { kw: '제주 습기 제거 청소', reason: '장마철 눅눅함 해결을 찾는 정보성 검색이 많습니다.' },
    { kw: '서귀포 에어컨청소', reason: '서귀포권은 업체 수가 적어 상위노출이 상대적으로 쉽습니다.' },
    { kw: '제주 펜션 청소', reason: '관광 성수기 숙소 회전청소 거래처 확보용 키워드입니다.' },
    { kw: '제주 한달살기 숙소 청소', reason: '한달살기 운영자·이용자 모두 찾는 제주 특화 키워드입니다.' },
  ],
  autumn: [
    { kw: '제주 이사청소', reason: '가을 이사철로 검색량이 다시 오르는 시기입니다.' },
    { kw: '제주 입주청소 후기', reason: '업체 선택 직전 단계의 고객이 후기를 비교하는 키워드입니다.' },
    { kw: '에어컨 청소 후 보관', reason: '여름 사용 후 곰팡이 걱정으로 환절기에 꾸준히 검색됩니다.' },
    { kw: '제주 별장관리', reason: '세컨하우스·별장 정기관리 수요가 늘어나는 제주 특화 키워드입니다.' },
    { kw: '제주 거주청소', reason: '추석·환절기 대청소 수요로 생활 청소 검색이 늘어납니다.' },
    { kw: '서귀포 이사청소', reason: '서귀포권 경쟁이 약해 블로그 상위노출 가능성이 높습니다.' },
  ],
  winter: [
    { kw: '제주 결로 곰팡이', reason: '난방 시작과 함께 결로·곰팡이 고민 검색이 늘어납니다.' },
    { kw: '제주 입주청소 비용', reason: '봄 이사철 대비 미리 견적을 알아보는 고객이 늘어납니다.' },
    { kw: '제주 상가청소', reason: '연말·연초 상가·사무실 대청소 수요 키워드입니다.' },
    { kw: '제주 사무실 청소', reason: '연말 종무식·신년 준비 대청소 B2B 수요입니다.' },
    { kw: '신축 입주청소 체크리스트', reason: '입주 앞둔 고객이 정보 탐색 단계에서 찾는 정보성 키워드입니다.' },
    { kw: '서귀포 청소업체', reason: '연중 꾸준한 지역 대표 키워드로 플레이스 순위 관리에 중요합니다.' },
  ],
};

const COND_POOL: Record<WeatherKind, GoldenKeyword[]> = {
  rain: [
    { kw: '제주 곰팡이 제거업체', reason: '비 오는 날은 곰팡이 고민이 즉시 검색으로 이어집니다.' },
    { kw: '욕실 곰팡이 청소', reason: '우천 시 실내에 머무는 고객이 욕실 상태를 체감하는 날입니다.' },
    { kw: '비오는날 집청소 팁', reason: '정보성 글로 유입을 늘리고 상담으로 연결하기 좋은 키워드입니다.' },
  ],
  humid: [
    { kw: '제주 살균소독 청소', reason: '습도가 높은 날 위생·살균 관심도가 올라갑니다.' },
    { kw: '드레스룸 곰팡이', reason: '습한 날 옷장·드레스룸 냄새로 검색이 늘어납니다.' },
    { kw: '제주 습기 냄새 제거', reason: '제주 특유의 눅눅함을 해결하려는 정보성 검색입니다.' },
  ],
  clear: [
    { kw: '제주 유리창 청소', reason: '맑은 날은 창문 얼룩이 눈에 잘 띄어 유리창 청소 검색이 늘어납니다.' },
    { kw: '제주 외벽 청소', reason: '건조한 날 외부 작업 문의 전환율이 높습니다.' },
    { kw: '베란다 물청소', reason: '빨리 마르는 날이라 셀프·업체 베란다 청소 검색이 늘어납니다.' },
  ],
};

interface TitleCtx {
  company: string;
  years: number;
  month: number;
  year: number;
  region: string;
  weatherWord: string;
}

const TITLE_TEMPLATES: ((kw: string, c: TitleCtx) => GoldenTitle)[] = [
  (kw, c) => ({
    title: `${kw}, 업체 고르기 전 꼭 확인할 5가지 (${c.years}년차 현장 기준)`,
    intro: `${c.region}에서 ${c.years}년째 청소 현장을 다니며 가장 많이 듣는 질문이 있습니다. "어디에 맡겨야 후회가 없을까요?" 오늘은 견적 받기 전에 꼭 체크해야 할 5가지를 실제 현장 사진과 함께 정리했습니다.`,
  }),
  (kw, c) => ({
    title: `오늘 같은 ${c.weatherWord} 날, ${kw} 이렇게 하면 두 번 일 안 합니다`,
    intro: `${c.month}월 ${c.region} 날씨, 오늘은 유난히 ${c.weatherWord} 편이죠. 이런 날 청소를 잘못하면 금방 얼룩과 냄새가 다시 올라옵니다. 저희 현장에서 실제로 쓰는 순서와 약품 선택법을 공개합니다.`,
  }),
  (kw, c) => ({
    title: `[비포&애프터] ${kw} 실제 현장 후기 – 소요시간·비용까지 공개`,
    intro: `말보다 사진이 정확합니다. 이번 주 ${c.company} 팀이 다녀온 ${c.region} 현장의 작업 전후를 그대로 보여드릴게요. 비슷한 구조의 집이라면 견적 감 잡는 데 큰 도움이 되실 겁니다.`,
  }),
  (kw, c) => ({
    title: `${c.month}월 ${c.region}, ${kw} 미루면 생기는 일 3가지`,
    intro: `"나중에 하지 뭐" 하다가 비용이 두 배가 되는 경우를 현장에서 정말 많이 봤습니다. 지금 이 시기에 꼭 챙겨야 하는 이유를 ${c.years}년 현장 경험으로 짚어드립니다.`,
  }),
  (kw, c) => ({
    title: `${kw} 비용, 평수별로 솔직하게 정리했습니다 (${c.year} 최신)`,
    intro: `견적 문의 전화의 절반이 "그래서 얼마예요?"입니다. 평수·구조·오염도에 따라 비용이 어떻게 달라지는지, ${c.company}의 실제 기준으로 투명하게 정리했습니다.`,
  }),
];

const WEATHER_WORD: Record<WeatherKind, string> = { rain: '비 오는', humid: '눅눅한', clear: '맑은' };

function makeLocalTitles(keywords: GoldenKeyword[], date: string, w: Weather | null, s: AppSettings, nonce: string): GoldenTitle[] {
  const month = Number(date.slice(5, 7));
  const kind: WeatherKind = w ? weatherKind(w) : seasonOf(month) === 'summer' ? 'humid' : 'clear';
  const r = rng(hashStr(date + '|t|' + nonce + '|' + keywords.map((k) => k.kw).join()));
  const tpls = pickN(TITLE_TEMPLATES, Math.min(keywords.length, TITLE_TEMPLATES.length), r);
  return keywords.map((k, i) =>
    tpls[i % tpls.length](k.kw, {
      company: s.company || '저희 업체',
      years: s.years || 1,
      month,
      year: Number(date.slice(0, 4)),
      region: regionOf(k.kw),
      weatherWord: WEATHER_WORD[kind],
    }),
  );
}

function localGolden(date: string, w: Weather | null, s: AppSettings, nonce: string): Golden {
  const month = Number(date.slice(5, 7));
  const season = seasonOf(month);
  const kind: WeatherKind = w ? weatherKind(w) : season === 'summer' ? 'humid' : 'clear';
  const r = rng(hashStr(date + '|' + nonce + '|' + kind));
  const seasonPicks = pickN(SEASON_POOL[season], 2, r);
  const condPick = pickN(
    COND_POOL[kind].filter((k) => !seasonPicks.some((p) => p.kw === k.kw)),
    1,
    r,
  );
  const keywords = [...seasonPicks, ...condPick];
  return { date, source: 'local', keywords, titles: makeLocalTitles(keywords, date, w, s, nonce) };
}

/* =========================================================
 *  황금키워드 – 실제 검색량 데이터 (네이버 검색광고 키워드 도구)
 * ========================================================= */
const JEJU_AREAS = [
  '제주', '서귀포', '애월', '노형', '연동', '아라', '이도', '일도', '삼도', '도남', '화북', '삼양', '조천', '함덕', '구좌', '성산',
  '표선', '남원', '중문', '대정', '안덕', '한림', '한경', '외도', '용담', '오라', '하귀', '영어교육도시', '위미', '신제주', '구제주',
];
const SERVICE_TERMS = [
  '청소', '곰팡이', '에어컨', '세척', '소독', '방역', '줄눈', '코팅', '입주', '이사', '폐기물', '정리수납', '하우스키핑', '유리창',
  '외벽', '계단', '새집', '탄성', '결로', '습기', '냄새', '왁스', '광택', '케어', '세탁기', '매트리스', '후드', '타일',
];
const DEFAULT_SEEDS: Record<Season, string[]> = {
  spring: ['제주입주청소', '제주이사청소', '제주창틀청소'],
  summer: ['제주에어컨청소', '제주곰팡이제거', '제주입주청소'],
  autumn: ['제주이사청소', '제주입주청소', '제주에어컨청소'],
  winter: ['제주곰팡이제거', '제주입주청소', '제주사무실청소'],
};

const regionOf = (kw: string) => JEJU_AREAS.find((a) => kw.includes(a)) ?? '제주';
const isRegional = (kw: string) => JEJU_AREAS.some((a) => kw.includes(a));

/** 검색량은 많고(로그 스케일) 경쟁은 낮고 제주 지역이 붙은 키워드일수록 높은 점수 */
function goldenScore(k: GoldenKeyword, tracked: Set<string>) {
  const total = k.total ?? 0;
  const compF = k.comp === '낮음' ? 1.6 : k.comp === '높음' ? 0.55 : 1;
  const regionF = isRegional(k.kw) ? 1.5 : 0.7;
  const fresh = tracked.has(k.kw.replace(/\s+/g, '')) ? 0.85 : 1;
  return Math.log10(total + 10) * compF * regionF * fresh;
}

function dataReason(k: GoldenKeyword) {
  const tip =
    k.comp === '낮음'
      ? '경쟁이 낮아 블로그 상위노출을 노리기 좋습니다.'
      : k.comp === '높음'
        ? '수요는 크지만 경쟁이 셉니다. 지역명을 더 붙인 제목으로 공략하세요.'
        : '수요와 경쟁이 균형 잡힌 키워드입니다.';
  return `${isRegional(k.kw) ? '지역명이 붙은 키워드라 실제 문의로 이어질 확률이 높습니다. ' : ''}${tip}`;
}

async function fetchKeywordData(s: AppSettings, hints: string[]): Promise<GoldenKeyword[]> {
  const base = (s.rankWorkerUrl || '').trim().replace(/\/+$/, '');
  if (!base) throw new Error('no-worker');
  const qs = new URLSearchParams({ mode: 'kw', hints: hints.slice(0, 5).join(',') });
  const res = await fetch(`${base}/?${qs.toString()}`);
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; items?: GoldenKeyword[] };
  if (!res.ok || !data.ok) throw new Error(data.error || `서버 오류 (${res.status})`);
  return data.items ?? [];
}

async function dataGolden(date: string, w: Weather | null, s: AppSettings, tracked: string[]): Promise<Golden> {
  const month = Number(date.slice(5, 7));
  const r = rng(hashStr(date + '|seed'));
  const trackedClean = tracked.map((t) => t.replace(/\s+/g, ''));
  // 기준 키워드: 계절 기본 2개 + 추적 키워드 중 날마다 돌아가며 3개
  const seeds = [...DEFAULT_SEEDS[seasonOf(month)].slice(0, 2), ...pickN(trackedClean, 3, r)];
  const hints = Array.from(new Set(seeds)).slice(0, 5);
  const items = await fetchKeywordData(s, hints);
  const trackedSet = new Set(trackedClean);
  const pool = items
    .filter((k) => k.kw && (k.total ?? 0) >= 20 && SERVICE_TERMS.some((t) => k.kw.includes(t)))
    .map((k) => ({ ...k, regional: isRegional(k.kw), reason: dataReason(k) }))
    .sort((a, b) => goldenScore(b, trackedSet) - goldenScore(a, trackedSet))
    .slice(0, 15);
  if (pool.length === 0) throw new Error('관련 키워드 데이터가 없습니다.');
  const keywords = pool.slice(0, 3);
  let titles: GoldenTitle[] = makeLocalTitles(keywords, date, w, s, 'data');
  let titleBy: 'ai' | 'local' = 'local';
  if (s.geminiKey.trim()) {
    try {
      const ai = await geminiGolden(date, w, s, tracked, keywords);
      titles = ai.titles;
      titleBy = 'ai';
    } catch {
      /* 내장 제목 유지 */
    }
  }
  return { date, source: 'data', keywords, titles, pool, titleBy };
}

/* =========================================================
 *  황금키워드 – Gemini AI (설정에 키가 있을 때)
 * ========================================================= */
async function geminiGolden(
  date: string,
  w: Weather | null,
  s: AppSettings,
  myKeywords: string[],
  fixed?: GoldenKeyword[],
): Promise<Golden> {
  const month = Number(date.slice(5, 7));
  const [y, m, d] = date.split('-').map(Number);
  const weekday = WEEKDAYS[new Date(y, m - 1, d).getDay()];
  const wText = w
    ? `${w.placeName} 기온 ${w.temp}℃, 습도 ${w.humidity}%, ${weatherInfo(w.code).label}, 오늘 최고 강수확률 ${w.popMax}%, 바람 ${w.wind}m/s`
    : '날씨 정보 없음';

  const prompt = `너는 제주 청소업체 '${s.company}'(제주 ${s.years}년차, 입주·이사·거주·상가·에어컨 청소)의 네이버 블로그 SEO 마케팅 전문가다.
오늘: ${date} (${month}월, ${weekday}요일)
제주 날씨: ${wText}
현재 관리 중인 핵심 키워드: ${myKeywords.join(', ')}

${
    fixed?.length
      ? `네이버 검색광고 실제 데이터로 고른 오늘의 황금키워드: ${fixed
          .map((k) => `${k.kw}(월 ${k.total ?? 0}회, 경쟁 ${k.comp || '-'})`)
          .join(', ')}

다음을 작성하라.
1) keywords에는 위 키워드 3개를 그대로 쓰고, reason에는 오늘 이 키워드로 글을 써야 하는 이유 1문장.
2) 위 키워드를 하나씩 제목 앞쪽에 정확히 넣은, 클릭을 부르는 네이버 블로그 제목 3개와 각각의 도입부(2~3문장, 대표가 직접 쓰는 친근하고 신뢰감 있는 말투).`
      : `다음을 작성하라.
1) 오늘 제주 지역 고객이 네이버에서 가장 많이 검색할 만한 청소 관련 '황금키워드' 3개. 경쟁이 너무 센 단일 키워드보다 '지역+서비스+상황' 조합의 롱테일 위주로. 각 키워드마다 오늘 추천하는 이유 1문장.
2) 클릭을 부르는 네이버 블로그 제목 3개와 각각의 도입부(2~3문장, 대표가 직접 쓰는 친근하고 신뢰감 있는 말투).`
  }

반드시 아래 JSON 형식으로만 답하라. 다른 설명은 쓰지 마라.
{"keywords":[{"kw":"","reason":""},{"kw":"","reason":""},{"kw":"","reason":""}],"titles":[{"title":"","intro":""},{"title":"","intro":""},{"title":"","intro":""}]}`;

  const model = encodeURIComponent((s.geminiModel || 'gemini-2.5-flash').trim());
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(s.geminiKey.trim())}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.9 },
      }),
    },
  );
  if (!res.ok) throw new Error(`Gemini ${res.status}`);
  const data = await res.json();
  const raw: string = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? '';
  const cleaned = raw.replace(/```json|```/g, '').trim();
  const parsed = JSON.parse(cleaned) as { keywords?: GoldenKeyword[]; titles?: GoldenTitle[] };
  const keywords = (parsed.keywords ?? []).filter((k) => k && k.kw).slice(0, 3);
  const titles = (parsed.titles ?? []).filter((t) => t && t.title).slice(0, 3);
  if (!keywords.length || !titles.length) throw new Error('empty');
  return { date, source: 'ai', keywords, titles };
}

/* =========================================================
 *  루틴 진행률 계산
 * ========================================================= */
const routineUnits = (r: Routine) => (r.subs.length ? r.subs.map((s) => `${r.id}:${s}`) : [r.id]);

function computeProgress(routines: Routine[], checks: Record<string, boolean>) {
  let done = 0;
  let total = 0;
  routines.forEach((r) =>
    routineUnits(r).forEach((u) => {
      total++;
      if (checks[u]) done++;
    }),
  );
  return { done, total };
}

const isComplete = (h?: { done: number; total: number }) => !!h && h.total > 0 && h.done >= h.total;

/* =========================================================
 *  순위 비교
 * ========================================================= */
function prevRank(book: RankBook, today: string, kwId: string, field: RankField): number | undefined {
  const dates = Object.keys(book)
    .filter((d) => d < today)
    .sort()
    .reverse();
  for (const d of dates) {
    const v = book[d]?.[kwId]?.[field];
    if (typeof v === 'number') return v;
  }
  return undefined;
}

function RankDiff({ cur, prev }: { cur?: number; prev?: number }) {
  if (cur === undefined) return null;
  if (prev === undefined) return <span className="text-[10px] text-slate-400">첫 기록</span>;
  if (cur === 0 && prev === 0) return <span className="text-[11px] text-slate-400">-</span>;
  if (cur === 0) return <span className="text-[11px] font-bold text-rose-400">▼이탈</span>;
  if (prev === 0) return <span className="text-[11px] font-bold text-emerald-400">▲진입</span>;
  const diff = prev - cur;
  if (diff > 0) return <span className="text-[11px] font-bold text-emerald-400">▲{diff}</span>;
  if (diff < 0) return <span className="text-[11px] font-bold text-rose-400">▼{Math.abs(diff)}</span>;
  return <span className="text-[11px] text-slate-400">-</span>;
}

/* ---------------------------------------------------------
 *  아이콘 디자인 엔진 — 512 좌표계에서 그린 뒤 원하는 크기로 축소
 * --------------------------------------------------------- */
const ICON_STYLES: { key: IconStyle; name: string; short: string; desc: string }[] = [
  { key: 'vip', name: '① 골드 VIP 배지', short: '골드 VIP', desc: '네이비·로얄블루 + 골드 방패, VIP 마크' },
  { key: 'emerald', name: '② 에메랄드 클린 배지', short: '에메랄드', desc: '딥 에메랄드 + 민트 방패, CLEAN 마크' },
  { key: 'mono', name: '③ 블랙 시크 모노그램', short: '블랙 시크', desc: '블랙 + 골드 왕관 모노그램, CEO 마크' },
];

type Ctx = CanvasRenderingContext2D;

function roundRectPath(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function shieldPath(ctx: Ctx, cx: number, top: number, w: number, h: number) {
  const hw = w / 2;
  ctx.beginPath();
  ctx.moveTo(cx, top);
  ctx.bezierCurveTo(cx + w * 0.16, top + h * 0.07, cx + w * 0.36, top + h * 0.1, cx + hw, top + h * 0.1);
  ctx.lineTo(cx + hw, top + h * 0.46);
  ctx.bezierCurveTo(cx + hw, top + h * 0.74, cx + w * 0.26, top + h * 0.9, cx, top + h);
  ctx.bezierCurveTo(cx - w * 0.26, top + h * 0.9, cx - hw, top + h * 0.74, cx - hw, top + h * 0.46);
  ctx.lineTo(cx - hw, top + h * 0.1);
  ctx.bezierCurveTo(cx - w * 0.36, top + h * 0.1, cx - w * 0.16, top + h * 0.07, cx, top);
  ctx.closePath();
}

function sparkle(ctx: Ctx, x: number, y: number, r: number, color: string, glow = true) {
  ctx.save();
  if (glow) {
    ctx.shadowColor = color;
    ctx.shadowBlur = r * 1.2;
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + r * 0.12, y - r * 0.12, x + r, y);
  ctx.quadraticCurveTo(x + r * 0.12, y + r * 0.12, x, y + r);
  ctx.quadraticCurveTo(x - r * 0.12, y + r * 0.12, x - r, y);
  ctx.quadraticCurveTo(x - r * 0.12, y - r * 0.12, x, y - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function crownPath(ctx: Ctx, cx: number, base: number, w: number, h: number) {
  const l = cx - w / 2;
  ctx.beginPath();
  ctx.moveTo(l, base);
  ctx.lineTo(l - w * 0.04, base - h * 0.78);
  ctx.lineTo(l + w * 0.27, base - h * 0.4);
  ctx.lineTo(cx, base - h);
  ctx.lineTo(l + w * 0.73, base - h * 0.4);
  ctx.lineTo(l + w * 1.04, base - h * 0.78);
  ctx.lineTo(l + w, base);
  ctx.closePath();
}

/** 자간을 준 텍스트 (Safari 구버전은 ctx.letterSpacing 미지원이라 직접 배치) */
function spacedText(ctx: Ctx, text: string, cx: number, y: number, spacing: number) {
  const chars = [...text];
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let x = cx - total / 2;
  ctx.textAlign = 'left';
  chars.forEach((c, i) => {
    ctx.fillText(c, x, y);
    x += widths[i] + spacing;
  });
}

function goldGradient(ctx: Ctx, x0: number, y0: number, x1: number, y1: number) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, '#fff6cf');
  g.addColorStop(0.35, '#f3cf62');
  g.addColorStop(0.65, '#b88a2c');
  g.addColorStop(1, '#f7dc8a');
  return g;
}

const SANS = '-apple-system, "SF Pro Display", "Helvetica Neue", Arial, sans-serif';
const SERIF = '"Didot", "Bodoni 72", Georgia, "Times New Roman", serif';

function drawVip(ctx: Ctx) {
  // 배경: 다크 네이비 → 로얄 블루
  const bg = ctx.createLinearGradient(0, 0, 512, 512);
  bg.addColorStop(0, '#13245c');
  bg.addColorStop(0.55, '#0a1640');
  bg.addColorStop(1, '#040a1f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);
  const glow = ctx.createRadialGradient(256, 200, 10, 256, 200, 300);
  glow.addColorStop(0, 'rgba(70,120,255,0.45)');
  glow.addColorStop(1, 'rgba(70,120,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 512);

  // 은은한 골드 테두리 (iOS 라운드 마스크 안쪽)
  ctx.save();
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 7;
  ctx.strokeStyle = goldGradient(ctx, 0, 0, 512, 512);
  roundRectPath(ctx, 34, 34, 444, 444, 96);
  ctx.stroke();
  ctx.globalAlpha = 0.3;
  ctx.lineWidth = 2;
  roundRectPath(ctx, 50, 50, 412, 412, 82);
  ctx.stroke();
  ctx.restore();

  // 골드 방패
  ctx.save();
  ctx.shadowColor = 'rgba(245,200,90,0.6)';
  ctx.shadowBlur = 40;
  shieldPath(ctx, 256, 92, 214, 250);
  ctx.fillStyle = goldGradient(ctx, 150, 92, 362, 342);
  ctx.fill();
  ctx.restore();
  // 방패 안쪽 네이비 + 에메랄드 체크
  shieldPath(ctx, 256, 116, 170, 200);
  const inner = ctx.createLinearGradient(0, 116, 0, 316);
  inner.addColorStop(0, '#16296a');
  inner.addColorStop(1, '#081233');
  ctx.fillStyle = inner;
  ctx.fill();
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 26;
  ctx.shadowColor = 'rgba(52,211,153,0.9)';
  ctx.shadowBlur = 24;
  const em = ctx.createLinearGradient(200, 180, 320, 280);
  em.addColorStop(0, '#a7f3d0');
  em.addColorStop(1, '#10b981');
  ctx.strokeStyle = em;
  ctx.beginPath();
  ctx.moveTo(205, 214);
  ctx.lineTo(244, 254);
  ctx.lineTo(312, 172);
  ctx.stroke();
  ctx.restore();

  // 스파클
  sparkle(ctx, 384, 112, 30, '#fff1b8');
  sparkle(ctx, 128, 300, 18, '#f3cf62');
  sparkle(ctx, 404, 250, 12, '#ffffff');

  // VIP
  ctx.save();
  ctx.font = `900 74px ${SANS}`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = goldGradient(ctx, 170, 380, 342, 440);
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  spacedText(ctx, 'VIP', 256, 440, 16);
  ctx.restore();
}

function drawEmerald(ctx: Ctx) {
  const bg = ctx.createLinearGradient(0, 0, 512, 512);
  bg.addColorStop(0, '#0b5747');
  bg.addColorStop(0.55, '#053a30');
  bg.addColorStop(1, '#021714');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);
  const glow = ctx.createRadialGradient(256, 210, 10, 256, 210, 280);
  glow.addColorStop(0, 'rgba(110,231,183,0.4)');
  glow.addColorStop(1, 'rgba(110,231,183,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 512);

  ctx.save();
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 6;
  const silver = ctx.createLinearGradient(0, 0, 512, 512);
  silver.addColorStop(0, '#f0fdf9');
  silver.addColorStop(0.5, '#86cdb6');
  silver.addColorStop(1, '#e6fff6');
  ctx.strokeStyle = silver;
  roundRectPath(ctx, 34, 34, 444, 444, 96);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.shadowColor = 'rgba(110,231,183,0.7)';
  ctx.shadowBlur = 40;
  shieldPath(ctx, 256, 92, 214, 250);
  const sh = ctx.createLinearGradient(150, 92, 362, 342);
  sh.addColorStop(0, '#d1fae5');
  sh.addColorStop(0.4, '#34d399');
  sh.addColorStop(1, '#047857');
  ctx.fillStyle = sh;
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 30;
  ctx.strokeStyle = '#ffffff';
  ctx.shadowColor = 'rgba(2,44,34,0.5)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.beginPath();
  ctx.moveTo(200, 214);
  ctx.lineTo(242, 256);
  ctx.lineTo(314, 170);
  ctx.stroke();
  ctx.restore();

  sparkle(ctx, 386, 110, 30, '#ffffff');
  sparkle(ctx, 126, 296, 18, '#a7f3d0');
  sparkle(ctx, 404, 250, 12, '#d1fae5');

  ctx.save();
  ctx.font = `800 62px ${SANS}`;
  ctx.fillStyle = '#ecfdf5';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  spacedText(ctx, 'CLEAN', 256, 438, 10);
  ctx.restore();
}

function drawMono(ctx: Ctx) {
  const bg = ctx.createRadialGradient(256, 200, 20, 256, 256, 380);
  bg.addColorStop(0, '#26262c');
  bg.addColorStop(1, '#050506');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  const gold = goldGradient(ctx, 0, 0, 512, 512);
  ctx.save();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 4;
  ctx.globalAlpha = 0.9;
  roundRectPath(ctx, 40, 40, 432, 432, 92);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.globalAlpha = 0.5;
  roundRectPath(ctx, 54, 54, 404, 404, 80);
  ctx.stroke();
  ctx.restore();

  // 왕관
  ctx.save();
  ctx.shadowColor = 'rgba(245,200,90,0.55)';
  ctx.shadowBlur = 22;
  crownPath(ctx, 256, 150, 112, 62);
  ctx.fillStyle = goldGradient(ctx, 200, 88, 312, 150);
  ctx.fill();
  ctx.restore();
  [[256 - 60, 101], [256, 86], [256 + 60, 101]].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#f7dc8a';
    ctx.fill();
  });

  // 모노그램
  ctx.save();
  ctx.font = `700 168px ${SERIF}`;
  ctx.textBaseline = 'alphabetic';
  const silverGold = ctx.createLinearGradient(0, 180, 0, 330);
  silverGold.addColorStop(0, '#ffffff');
  silverGold.addColorStop(0.5, '#E3E4E8');
  silverGold.addColorStop(1, '#a8997a');
  ctx.fillStyle = silverGold;
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  spacedText(ctx, 'AI', 256, 322, 6);
  ctx.restore();

  // 구분선 + CEO
  ctx.fillStyle = gold;
  ctx.fillRect(176, 352, 160, 3);
  ctx.save();
  ctx.font = `800 54px ${SANS}`;
  ctx.fillStyle = gold;
  spacedText(ctx, 'CEO', 256, 428, 22);
  ctx.restore();

  sparkle(ctx, 372, 196, 16, '#fff1b8');
  sparkle(ctx, 140, 230, 10, '#ffffff');
}

const ICON_DRAW: Record<IconStyle, (ctx: Ctx) => void> = { vip: drawVip, emerald: drawEmerald, mono: drawMono };

/** 원하는 크기의 PNG 캔버스 생성 (512로 그린 뒤 고품질 축소) */
function renderIconCanvas(style: IconStyle, size: number): HTMLCanvasElement {
  const master = document.createElement('canvas');
  master.width = master.height = 512;
  const mctx = master.getContext('2d');
  if (mctx) (ICON_DRAW[style] ?? drawVip)(mctx);
  if (size === 512) return master;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(master, 0, 0, size, size);
  }
  return c;
}

function iconDataUrl(style: IconStyle, size: number) {
  try {
    return renderIconCanvas(style, size).toDataURL('image/png');
  } catch {
    return '';
  }
}

/* =========================================================
 *  PWA: 홈 화면 추가용 메타태그·매니페스트·아이콘을 런타임에 주입
 * ========================================================= */
function usePwaSetup(iconStyle: IconStyle) {
  // 메타 태그 (한 번)
  useEffect(() => {
    const setMeta = (name: string, content: string) => {
      let el = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.name = name;
        document.head.appendChild(el);
      }
      el.content = content;
    };
    setMeta('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
    setMeta('theme-color', '#FFD233');
    setMeta('apple-mobile-web-app-capable', 'yes');
    setMeta('mobile-web-app-capable', 'yes');
    setMeta('apple-mobile-web-app-status-bar-style', 'black-translucent');
    setMeta('apple-mobile-web-app-title', '링크 미래전략실');
    setMeta('application-name', '링크 미래전략실');
    if (!document.title || document.title === 'Vite + React + TS') document.title = '링크 미래전략실';
  }, []);

  // 아이콘·매니페스트 (디자인이 바뀔 때마다 교체)
  useEffect(() => {
    const icon180 = iconDataUrl(iconStyle, 180);
    const icon192 = iconDataUrl(iconStyle, 192);
    const icon512 = iconDataUrl(iconStyle, 512);
    if (!icon180 || !icon512) return;

    const upsertLinks = (rel: string, href: string, sizes?: string) => {
      const found = Array.from(document.head.querySelectorAll<HTMLLinkElement>(`link[rel="${rel}"]`));
      // 기존 정적 아이콘이 여러 개면 하나만 남기고 정리 (사파리는 마지막/가장 맞는 것을 고름)
      found.slice(1).forEach((l) => l.remove());
      const link = found[0] ?? document.createElement('link');
      link.rel = rel;
      link.href = href;
      if (sizes) link.setAttribute('sizes', sizes);
      else link.removeAttribute('sizes');
      if (!found[0]) document.head.appendChild(link);
    };
    upsertLinks('apple-touch-icon', icon180, '180x180');
    upsertLinks('apple-touch-icon-precomposed', icon180, '180x180');
    upsertLinks('icon', icon192, '192x192');

    const base = location.origin + location.pathname;
    const manifest = {
      name: '링크 미래전략실',
      short_name: '링크 미래전략실',
      start_url: base,
      scope: base,
      display: 'standalone',
      background_color: '#F2F3F5',
      theme_color: '#FFD233',
      lang: 'ko',
      icons: [
        { src: icon192, sizes: '192x192', type: 'image/png' },
        { src: icon512, sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: icon512, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' }));
    let m = document.head.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    const prev = m?.href;
    if (!m) {
      m = document.createElement('link');
      m.rel = 'manifest';
      document.head.appendChild(m);
    }
    m.href = url;
    if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
  }, [iconStyle]);
}

/* =========================================================
 *  공통 UI
 * ========================================================= */
const card = 'rounded-[22px] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]';
const btnGhost = 'rounded-full bg-[#F2F3F5] px-3 py-2 text-sm font-semibold text-[#191919] active:scale-95 transition';
const input =
  'w-full rounded-xl border border-[#E9EAEE] bg-[#F2F3F5] px-3 py-3 text-base text-[#191919] placeholder:text-[#9aa5a6] outline-none focus:border-[#191919]';

function SectionTitle({ icon: Icon, title, right }: { icon: LucideIcon; title: string; right?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2.5 text-[17px] font-extrabold tracking-tight text-slate-50">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-cw">
          <Icon className="h-[18px] w-[18px] text-[#191919]" />
        </span>
        {title}
      </h2>
      {right}
    </div>
  );
}

function ProgressBar({ pct }: { pct: number }) {
  return (
    <div className="h-4 w-full overflow-hidden rounded-full bg-[#F2F3F5]">
      <div
        className={`h-full rounded-full transition-all duration-700 ${
          pct >= 100 ? 'bg-gradient-to-r from-emerald-400 to-cw' : 'bg-gradient-to-r from-cw to-yellow-300'
        }`}
        style={{ width: `${Math.min(100, pct)}%` }}
      />
    </div>
  );
}

function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 60 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 0.8,
        dur: 2.2 + Math.random() * 1.6,
        color: ['#f5d067', '#34d399', '#60a5fa', '#f472b6', '#fbbf24', '#ffffff'][i % 6],
        size: 6 + Math.random() * 8,
      })),
    [],
  );
  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="absolute top-0 block rounded-sm"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 0.5,
            background: p.color,
            animation: `aisec-fall ${p.dur}s ${p.delay}s ease-in forwards`,
          }}
        />
      ))}
      <div className="absolute inset-x-0 top-1/3 flex justify-center px-6">
        <div
          className="rounded-[14px] border border-cw/50 bg-white px-6 py-5 text-center"
          style={{ animation: 'aisec-pop 0.6s ease-out' }}
        >
          <p className="text-4xl">🏆</p>
          <p className="mt-2 text-lg font-extrabold text-amber-200">오늘 루틴 100% 완벽 달성!</p>
          <p className="mt-1 text-sm text-slate-300">대표님, 오늘도 훌륭하셨습니다.</p>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
 *  [탭 1] 브리핑
 * ========================================================= */
function BriefingTab(props: {
  city: PlaceKey;
  setCity: (c: PlaceKey) => void;
  hereName: string;
  locating: boolean;
  weather: Weather | null;
  loading: boolean;
  error: string;
  onRefresh: () => void;
  month: number;
  progress: { done: number; total: number };
  streak: number;
  golden: Golden | null;
  goTab: (t: Tab) => void;
  top?: React.ReactNode;
  bottom?: React.ReactNode;
}) {
  const { city, setCity, hereName, locating, weather: w, loading, error, onRefresh, month, progress, streak, golden, goTab, top, bottom } = props;
  const info = w ? weatherInfo(w.code) : null;
  const cond = w ? CONDITION[weatherKind(w)] : null;
  const issues = todayIssues(month, w);
  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <div className="space-y-2">
      {top}
      {/* 날씨 카드 — 12/21 접어 둠 */}
      <Section id="sec-weather" label="🌤 현장 날씨">
      <section className={card}>
        <SectionTitle
          icon={Umbrella}
          title="현장 날씨"
          right={
            <button onClick={onRefresh} className={btnGhost} aria-label="새로고침">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          }
        />
        <div className="mb-4 grid grid-cols-3 gap-1 rounded-2xl bg-[#F2F3F5] p-1">
          {(['here', ...Object.keys(CITIES)] as PlaceKey[]).map((c) => (
            <button
              key={c}
              onClick={() => setCity(c)}
              className={`rounded-xl py-3 text-sm font-bold transition ${city === c ? 'bg-cw text-[#191919]' : 'text-slate-300'}`}
            >
              {c === 'here' ? (locating ? '📍 찾는 중…' : '📍 내 위치') : CITIES[c].name}
            </button>
          ))}
        </div>
        {w && (
          <p className="-mt-2 mb-3 text-center text-xs text-slate-400">
            {w.place === 'here' ? `📍 ${hereName || w.placeName} 기준` : `${w.placeName} 기준`}
          </p>
        )}

        {!w && loading && <div className="h-40 animate-pulse rounded-2xl bg-[#F2F3F5]" />}
        {!w && !loading && error && (
          <div className="flex items-center gap-2 rounded-2xl bg-rose-500/10 p-4 text-sm text-rose-200">
            <TriangleAlert className="h-5 w-5 shrink-0" />
            {error}
          </div>
        )}

        {w && info && cond && (
          <>
            <div className="flex items-center gap-4">
              <info.Icon className="h-16 w-16 text-amber-300" strokeWidth={1.5} />
              <div>
                <p className="text-5xl font-num font-normal tracking-tight">
                  {w.temp}
                  <span className="text-2xl text-slate-400">℃</span>
                </p>
                <p className="text-sm text-slate-300">
                  {info.label} · 체감 {w.feels}℃ · 최고 {w.tMax}° / 최저 {w.tMin}°
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-2xl bg-[#F2F3F5] p-3">
                <Droplets className="mx-auto h-5 w-5 text-sky-300" />
                <p className="mt-1 text-xl font-bold">{w.humidity}%</p>
                <p className="text-[11px] text-slate-400">습도</p>
              </div>
              <div className="rounded-2xl bg-[#F2F3F5] p-3">
                <Umbrella className="mx-auto h-5 w-5 text-indigo-300" />
                <p className="mt-1 text-xl font-bold">{w.popNow}%</p>
                <p className="text-[11px] text-slate-400">강수확률 (오늘 최고 {w.popMax}%)</p>
              </div>
              <div className="rounded-2xl bg-[#F2F3F5] p-3">
                <Wind className="mx-auto h-5 w-5 text-teal-300" />
                <p className="mt-1 text-xl font-bold">{w.wind}</p>
                <p className="text-[11px] text-slate-400">바람 m/s</p>
              </div>
            </div>

            <div className={`mt-4 rounded-2xl border p-4 ${cond.cls}`}>
              <p className="flex items-center gap-2 text-base font-extrabold">
                <span className={`h-3 w-3 rounded-full ${cond.dot}`} />
                청소 현장 컨디션 · {cond.label}
              </p>
              <p className="mt-1 text-sm leading-relaxed opacity-90">{cond.desc}</p>
            </div>
            <p className="mt-3 text-right text-[11px] text-slate-500">
              업데이트 {new Date(w.fetchedAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })} · Open-Meteo
            </p>
          </>
        )}
      </section>
      </Section>

      {bottom}
    </div>
  );
}

/* =========================================================
 *  [탭 2] 데일리 루틴
 * ========================================================= */
function RoutineForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: Routine;
  onSave: (r: Omit<Routine, 'id'>) => void;
  onCancel: () => void;
}) {
  const [category, setCategory] = useState(initial?.category ?? '');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [emoji, setEmoji] = useState(initial?.emoji ?? '✅');
  const [subs, setSubs] = useState(initial?.subs.join(', ') ?? '');

  const save = () => {
    if (!title.trim()) return;
    onSave({
      category: category.trim() || '루틴',
      title: title.trim(),
      emoji: emoji.trim() || '✅',
      subs: subs
        .split(/[,，/]/)
        .map((s) => s.trim())
        .filter(Boolean),
    });
  };

  return (
    <div className="space-y-2 rounded-2xl border border-cw/30 bg-[#F2F3F5] p-4">
      <div className="flex gap-2">
        <input className={`${input} w-20 text-center`} value={emoji} onChange={(e) => setEmoji(e.target.value)} placeholder="😀" />
        <input className={input} value={category} onChange={(e) => setCategory(e.target.value)} placeholder="분류 (예: 건강 관리)" />
      </div>
      <input className={input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="루틴 내용 (예: 물 2L 마시기)" />
      <input
        className={input}
        value={subs}
        onChange={(e) => setSubs(e.target.value)}
        placeholder="개별 체크 항목 (쉼표 구분, 예: 아침, 점심, 저녁)"
      />
      <p className="text-[11px] text-slate-500">개별 체크 항목을 비워두면 한 번 터치로 완료되는 루틴이 됩니다.</p>
      <div className="flex gap-2 pt-1">
        <button onClick={save} className="flex-1 rounded-xl bg-cw py-3 font-bold text-[#191919] active:scale-95">
          저장
        </button>
        <button onClick={onCancel} className="flex-1 rounded-xl bg-[#F2F3F5] py-3 font-semibold text-slate-200 active:scale-95">
          취소
        </button>
      </div>
    </div>
  );
}

function RoutineTab(props: {
  today: string;
  routines: Routine[];
  setRoutines: React.Dispatch<React.SetStateAction<Routine[]>>;
  checks: Record<string, boolean>;
  toggle: (key: string) => void;
  progress: { done: number; total: number };
  streak: number;
  history: History;
}) {
  const { today, routines, setRoutines, checks, toggle, progress, streak, history } = props;
  const [editMode, setEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;

  const last7 = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));

  const move = (idx: number, dir: -1 | 1) => {
    setRoutines((list) => {
      const next = [...list];
      const j = idx + dir;
      if (j < 0 || j >= next.length) return list;
      [next[idx], next[j]] = [next[j], next[idx]];
      return next;
    });
  };

  return (
    <div className="space-y-4">
      <section className={card}>
        <div className="flex items-end justify-between">
          <div>
            <p className="text-sm text-slate-400">오늘의 루틴 달성률</p>
            <p className="text-5xl font-num font-normal text-amber-300">
              {pct}
              <span className="text-2xl">%</span>
            </p>
          </div>
          <div className="text-right">
            <p className="flex items-center justify-end gap-1 text-lg font-extrabold text-orange-300">
              <Flame className="h-5 w-5" />
              {streak}일 연속
            </p>
            <p className="text-xs text-slate-400">
              {progress.done}/{progress.total} 완료
            </p>
          </div>
        </div>
        <div className="mt-4">
          <ProgressBar pct={pct} />
        </div>
        {streak > 0 && (
          <p className="mt-3 text-center text-sm font-bold text-orange-200">🔥 {streak}일 연속 완벽 달성!</p>
        )}
        <div className="mt-4 grid grid-cols-7 gap-1 text-center">
          {last7.map((d) => {
            const h = d === today ? progress : history[d];
            const ok = isComplete(h);
            const partial = !!h && h.done > 0 && !ok;
            const [yy, mm, dd] = d.split('-').map(Number);
            return (
              <div key={d}>
                <div
                  className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                    ok ? 'bg-emerald-400 text-white' : partial ? 'bg-cw/30 text-amber-100' : 'bg-[#F2F3F5] text-slate-500'
                  } ${d === today ? 'ring-2 ring-cw' : ''}`}
                >
                  {ok ? <Check className="h-4 w-4" /> : dd}
                </div>
                <p className="mt-1 text-[10px] text-slate-500">{WEEKDAYS[new Date(yy, mm - 1, dd).getDay()]}</p>
              </div>
            );
          })}
        </div>
        {pct === 100 && (
          <div className="mt-4 rounded-2xl bg-emerald-400/15 p-3 text-center text-sm font-bold text-emerald-200">
            🎉 오늘 루틴을 모두 챙기셨습니다. 내일 00시에 새 체크리스트가 준비됩니다.
          </div>
        )}
      </section>

      <section className={card}>
        <SectionTitle
          icon={ClipboardList}
          title="데일리 루틴"
          right={
            <button
              onClick={() => {
                setEditMode((v) => !v);
                setEditingId(null);
                setAdding(false);
              }}
              className={`${btnGhost} ${editMode ? 'border-cw/60 text-amber-200' : ''}`}
            >
              {editMode ? '편집 완료' : '편집'}
            </button>
          }
        />
        <ul className="space-y-3">
          {routines.map((r, idx) => {
            if (editingId === r.id)
              return (
                <li key={r.id}>
                  <RoutineForm
                    initial={r}
                    onCancel={() => setEditingId(null)}
                    onSave={(v) => {
                      setRoutines((list) => list.map((x) => (x.id === r.id ? { ...x, ...v } : x)));
                      setEditingId(null);
                    }}
                  />
                </li>
              );

            const units = routineUnits(r);
            const allDone = units.every((u) => checks[u]);
            const single = r.subs.length === 0;

            return (
              <li
                key={r.id}
                className={`rounded-2xl border p-4 transition ${
                  allDone ? 'border-emerald-400/40 bg-emerald-400/10' : 'border-[#E9EAEE] bg-[#F2F3F5]'
                }`}
              >
                <div
                  className={`flex items-center gap-3 ${single && !editMode ? 'cursor-pointer' : ''}`}
                  onClick={() => single && !editMode && toggle(r.id)}
                >
                  <span className="text-3xl">{r.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold text-amber-300/90">[{r.category}]</p>
                    <p className={`text-base font-bold leading-snug ${allDone ? 'text-emerald-100 line-through decoration-emerald-400/60' : 'text-slate-50'}`}>
                      {r.title}
                    </p>
                  </div>
                  {!editMode && single && (
                    allDone ? <CircleCheck className="h-9 w-9 shrink-0 text-emerald-400" /> : <Circle className="h-9 w-9 shrink-0 text-slate-500" />
                  )}
                  {editMode && (
                    <div className="flex shrink-0 items-center gap-1">
                      <button onClick={() => move(idx, -1)} className="rounded-lg p-2 text-slate-300 active:bg-[#F2F3F5]" aria-label="위로">
                        <ChevronUp className="h-5 w-5" />
                      </button>
                      <button onClick={() => move(idx, 1)} className="rounded-lg p-2 text-slate-300 active:bg-[#F2F3F5]" aria-label="아래로">
                        <ChevronDown className="h-5 w-5" />
                      </button>
                      <button onClick={() => setEditingId(r.id)} className="rounded-lg p-2 text-sky-300 active:bg-[#F2F3F5]" aria-label="수정">
                        <Pencil className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`'${r.title}' 루틴을 삭제할까요?`)) setRoutines((list) => list.filter((x) => x.id !== r.id));
                        }}
                        className="rounded-lg p-2 text-rose-300 active:bg-[#F2F3F5]"
                        aria-label="삭제"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  )}
                </div>

                {!single && (
                  <div className="mt-3 grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(r.subs.length, 4)}, minmax(0,1fr))` }}>
                    {r.subs.map((s) => {
                      const key = `${r.id}:${s}`;
                      const on = !!checks[key];
                      return (
                        <button
                          key={s}
                          disabled={editMode}
                          onClick={() => toggle(key)}
                          className={`flex items-center justify-center gap-1 rounded-xl py-3 text-base font-bold transition active:scale-95 ${
                            on ? 'bg-emerald-400 text-white' : 'bg-white text-slate-200'
                          }`}
                        >
                          {on ? <Check className="h-4 w-4" /> : null}
                          {s}
                        </button>
                      );
                    })}
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <div className="mt-4">
          {adding ? (
            <RoutineForm
              onCancel={() => setAdding(false)}
              onSave={(v) => {
                setRoutines((list) => [...list, { id: uid(), ...v }]);
                setAdding(false);
              }}
            />
          ) : (
            <button
              onClick={() => setAdding(true)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-cw/40 py-4 font-bold text-amber-200 active:scale-[0.98]"
            >
              <Plus className="h-5 w-5" /> 루틴 추가
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

/* =========================================================
 *  [탭 3] 키워드 순위 & 황금키워드
 * ========================================================= */
function RankSheet({
  title,
  current,
  onPick,
  onClose,
}: {
  title: string;
  current?: number;
  onPick: (v: number | undefined) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/60" onClick={onClose}>
      <div
        className="w-full rounded-t-3xl border-t border-[#E9EAEE] bg-white p-5 pb-[calc(env(safe-area-inset-bottom)+20px)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <p className="text-lg font-bold">{title}</p>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-400">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mx-auto grid max-w-md grid-cols-5 gap-2">
          {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              onClick={() => onPick(n)}
              className={`rounded-xl py-3 text-lg font-bold active:scale-95 ${
                current === n ? 'bg-cw text-[#191919]' : 'bg-[#F2F3F5] text-slate-100'
              }`}
            >
              {n}
            </button>
          ))}
          <button
            onClick={() => onPick(0)}
            className={`col-span-3 rounded-xl py-3 font-bold active:scale-95 ${
              current === 0 ? 'bg-rose-400 text-white' : 'bg-rose-500/15 text-rose-200'
            }`}
          >
            권외 (순위 밖)
          </button>
          <button onClick={() => onPick(undefined)} className="col-span-2 rounded-xl bg-[#F2F3F5] py-3 font-semibold text-slate-300 active:scale-95">
            기록 지우기
          </button>
        </div>
      </div>
    </div>
  );
}

function KeywordTab(props: {
  today: string;
  keywords: Keyword[];
  setKeywords: React.Dispatch<React.SetStateAction<Keyword[]>>;
  ranks: RankBook;
  setRank: (kwId: string, field: RankField, v: number | undefined) => void;
  golden: Golden | null;
  gLoading: boolean;
  hasKey: boolean;
  onGenerate: (mode: GoldenMode) => void;
  toast: (m: string) => void;
  settings: AppSettings;
  applyAutoRanks: (kwId: string, r: AutoRankResult) => void;
  openSettings: () => void;
}) {
  const { today, keywords, setKeywords, ranks, setRank, golden, gLoading, hasKey, onGenerate, toast, settings, applyAutoRanks, openSettings } =
    props;
  const [newKw, setNewKw] = useState('');
  const [checking, setChecking] = useState<{ done: number; total: number } | null>(null);
  const autoReady = !!settings.rankWorkerUrl?.trim();
  const dataReady = autoReady;

  const runAutoCheck = async () => {
    if (!autoReady) {
      toast('⚙️ 설정에서 순위 자동 체크 서버 주소를 먼저 입력해 주세요.');
      openSettings();
      return;
    }
    if (checking) return;
    const list = [...keywords];
    let fail = 0;
    let lastErr = '';
    setChecking({ done: 0, total: list.length });
    for (let i = 0; i < list.length; i++) {
      try {
        const r = await fetchAutoRank(settings, list[i].text);
        applyAutoRanks(list[i].id, r);
      } catch (e) {
        fail++;
        lastErr = e instanceof Error ? e.message : String(e);
      }
      setChecking({ done: i + 1, total: list.length });
    }
    setChecking(null);
    if (fail === 0) toast(`✅ 키워드 ${list.length}개 순위를 자동으로 기록했습니다.`);
    else if (fail === list.length) toast(`자동 체크 실패: ${lastErr || '서버 주소와 네이버 API 키를 확인해 주세요.'}`);
    else toast(`${list.length - fail}개 기록, ${fail}개 실패 (${lastErr})`);
  };
  const [editMode, setEditMode] = useState(false);
  const [showRank, setShowRank] = useState(false);
  const [sheet, setSheet] = useState<{ kwId: string; field: RankField } | null>(null);
  // 네이버 검색을 열고 앱으로 돌아오면 그 키워드의 순위 입력창을 자동으로 띄움
  const pending = useRef<{ kwId: string; field: RankField } | null>(null);
  useEffect(() => {
    const onBack = () => {
      if (document.visibilityState !== 'visible' || !pending.current) return;
      const p = pending.current;
      pending.current = null;
      setTimeout(() => setSheet(p), 250);
    };
    document.addEventListener('visibilitychange', onBack);
    window.addEventListener('focus', onBack);
    return () => {
      document.removeEventListener('visibilitychange', onBack);
      window.removeEventListener('focus', onBack);
    };
  }, []);

  const addKeyword = () => {
    const t = newKw.trim();
    if (!t) return;
    if (keywords.some((k) => k.text === t)) {
      toast('이미 등록된 키워드입니다.');
      return;
    }
    setKeywords((l) => [...l, { id: uid(), text: t }]);
    setNewKw('');
  };

  const todayRec = ranks[today] ?? {};
  const sheetKw = sheet ? keywords.find((k) => k.id === sheet.kwId) : null;

  return (
    <div className="space-y-4">
      {/* 황금키워드 */}
      <section className={`${card} border-cw/30 bg-white`}>
        <SectionTitle
          icon={Sparkles}
          title="오늘의 황금키워드"
          right={
            golden && (
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                  golden.source === 'data'
                    ? 'bg-sky-400/20 text-sky-200'
                    : golden.source === 'ai'
                      ? 'bg-emerald-400/20 text-emerald-200'
                      : 'bg-[#F2F3F5] text-slate-300'
                }`}
              >
                {golden.source === 'agent'
                  ? '전략수석실 리서치'
                  : golden.source === 'data'
                    ? '📊 실제 검색량'
                    : golden.source === 'ai'
                      ? 'Gemini AI'
                      : '내장 추천'}
              </span>
            )
          }
        />

        {!golden && (
          <p className="mb-3 text-sm text-slate-400">날씨와 계절을 분석해 오늘 검색이 몰릴 키워드를 추천해 드립니다.</p>
        )}

        {golden && (
          <>
            <ul className="space-y-2">
              {golden.keywords.map((k, i) => (
                <li key={k.kw} className="rounded-2xl bg-[#F2F3F5] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-extrabold text-amber-200">
                      {i + 1}. {k.kw}
                    </p>
                    <a
                      href={naverSearchUrl(k.kw)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex shrink-0 items-center gap-1 rounded-lg bg-[#03c75a] px-2.5 py-1.5 text-xs font-bold text-white"
                    >
                      <Search className="h-3.5 w-3.5" /> 검색
                    </a>
                  </div>
                  {k.total !== undefined && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] font-bold">
                      <span className="rounded-full bg-sky-400/15 px-2 py-0.5 text-sky-200">월 {k.total.toLocaleString()}회</span>
                      <span className="rounded-full bg-[#F2F3F5] px-2 py-0.5 text-slate-300">
                        모바일 {Math.round(((k.mobile ?? 0) / Math.max(1, k.total)) * 100)}%
                      </span>
                      {k.comp && (
                        <span
                          className={`rounded-full px-2 py-0.5 ${
                            k.comp === '낮음' ? 'bg-emerald-400/15 text-emerald-200' : k.comp === '높음' ? 'bg-rose-400/15 text-rose-200' : 'bg-cw/15 text-amber-200'
                          }`}
                        >
                          경쟁 {k.comp}
                        </span>
                      )}
                    </div>
                  )}
                  <p className="mt-1 text-sm text-slate-300">{k.reason}</p>
                </li>
              ))}
            </ul>

            {golden.pool && golden.pool.length > 3 && (
              <details className="mt-3 rounded-2xl bg-[#F2F3F5] p-3">
                <summary className="cursor-pointer text-sm font-bold text-sky-200">📊 데이터 후보 TOP {golden.pool.length} 보기</summary>
                <ul className="mt-2 divide-y divide-[#E9EAEE]">
                  {golden.pool.map((k, i) => {
                    const tracked = keywords.some((x) => x.text.replace(/\s+/g, '') === k.kw.replace(/\s+/g, ''));
                    return (
                      <li key={k.kw} className="flex items-center gap-2 py-2 text-sm">
                        <span className="w-5 shrink-0 text-right text-xs text-slate-500">{i + 1}</span>
                        <span className="min-w-0 flex-1 truncate font-semibold text-slate-100">{k.kw}</span>
                        <span className="shrink-0 text-xs tabular-nums text-slate-400">{(k.total ?? 0).toLocaleString()}</span>
                        <span
                          className={`w-8 shrink-0 text-center text-[11px] font-bold ${
                            k.comp === '낮음' ? 'text-emerald-300' : k.comp === '높음' ? 'text-rose-300' : 'text-amber-200'
                          }`}
                        >
                          {k.comp || '-'}
                        </span>
                        <button
                          disabled={tracked}
                          onClick={() => {
                            setKeywords((l) => [...l, { id: uid(), text: k.kw }]);
                            toast(`'${k.kw}'를 순위 체크 키워드에 추가했습니다.`);
                          }}
                          className="shrink-0 rounded-lg bg-[#F2F3F5] px-2 py-1 text-[11px] font-bold text-slate-200 disabled:opacity-40"
                        >
                          {tracked ? '추적중' : '+추적'}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-2 text-[11px] text-slate-500">숫자 = 월간 검색수(PC+모바일) · 네이버 검색광고 키워드 도구 기준</p>
              </details>
            )}

            <p className="mb-2 mt-5 text-sm font-bold text-slate-200">✍️ 클릭을 부르는 블로그 제목 & 도입부</p>
            <ul className="space-y-3">
              {golden.titles.map((t, i) => (
                <li key={i} className="rounded-2xl border border-[#E9EAEE] bg-[#F2F3F5] p-4">
                  <p className="font-bold leading-snug text-slate-50">{t.title}</p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{t.intro}</p>
                </li>
              ))}
            </ul>
          </>
        )}

        {dataReady && (
          <button
            onClick={() => onGenerate('data')}
            disabled={gLoading}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#191919] py-3.5 font-extrabold text-white active:scale-[0.98]"
          >
            <Search className={`h-4 w-4 ${gLoading ? 'animate-pulse' : ''}`} />
            {gLoading ? '분석 중…' : '실제 검색량으로 황금키워드 찾기'}
          </button>
        )}
        <div className={`${dataReady ? 'mt-2' : 'mt-4'} grid grid-cols-2 gap-2`}>
          <button
            onClick={() => onGenerate('local')}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#F2F3F5] py-3 font-bold text-slate-100 active:scale-95"
          >
            <RefreshCw className="h-4 w-4" /> 다른 추천
          </button>
          <button
            onClick={() => (hasKey ? onGenerate('ai') : toast('우측 상단 ⚙️ 설정에서 Gemini API 키를 입력해 주세요.'))}
            disabled={gLoading}
            className={`flex items-center justify-center gap-2 rounded-xl py-3 font-bold active:scale-95 ${
              hasKey ? 'bg-cw text-[#191919]' : 'bg-cw/20 text-amber-200'
            } disabled:opacity-60`}
          >
            <Sparkles className={`h-4 w-4 ${gLoading ? 'animate-pulse' : ''}`} />
            {golden?.source === 'data' ? 'AI 제목 다시' : 'AI로 생성'}
          </button>
        </div>
      </section>

      {/* 순위 체크 */}
      <section className={card}>
        <SectionTitle
          icon={KeyRound}
          title="네이버 순위 (가끔만)"
          right={
            showRank && <button
              onClick={() => setEditMode((v) => !v)}
              className={`${btnGhost} ${editMode ? 'border-cw/60 text-amber-200' : ''}`}
            >
              {editMode ? '완료' : '편집'}
            </button>
          }
        />
        {!showRank ? (
          <>
            <p className="text-[13px] leading-relaxed text-slate-400">매일 볼 필요 없어요. 월요일 주간 키워드 리포트와 순위 하락 회의는 비서실이 알아서 해요. 궁금할 때만 열어 보세요.</p>
            <button onClick={() => setShowRank(true)} className={`${btnGhost} mt-2 w-full text-xs`}>순위 기록 열기 ▾</button>
          </>
        ) : (<>
        {autoReady ? (
          <>
            <button
              onClick={runAutoCheck}
              disabled={!!checking}
              className="mb-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#191919] py-3.5 text-base font-extrabold text-white active:scale-[0.98] disabled:opacity-80"
            >
              <RefreshCw className={`h-5 w-5 ${checking ? 'animate-spin' : ''}`} />
              {checking ? `자동 체크 중… ${checking.done}/${checking.total}` : '블로그·홈페이지 순위 자동 체크'}
            </button>
            {checking && (
              <div className="mb-3 h-2 overflow-hidden rounded-full bg-[#F2F3F5]">
                <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${(checking.done / Math.max(1, checking.total)) * 100}%` }} />
              </div>
            )}
            <p className="mb-3 text-xs leading-relaxed text-slate-400">
              네이버 공식 검색 API 기준 상위 100위까지 찾아 기록합니다. 칸을 터치하면 직접 고칠 수 있습니다.
            </p>
          </>
        ) : (
          <div className="mb-3 rounded-2xl bg-[#F2F3F5] p-3 text-xs leading-relaxed text-slate-300">
            <b className="text-amber-200">빠른 기록:</b> 아래 <b>블로그 / 홈페이지</b> 버튼을 누르면 네이버 검색이 열립니다. 우리 업체가 몇 번째인지 보고 이 앱으로
            돌아오면 <b>순위 입력창이 자동으로 열립니다.</b> 숫자만 누르면 끝!
          </div>
        )}

        <ul className="space-y-3">
          {keywords.map((k) => {
            const rec = todayRec[k.id] ?? {};
            return (
              <li key={k.id} className="rounded-2xl border border-[#E9EAEE] bg-[#F2F3F5] p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="min-w-0 flex-1 truncate text-base font-bold text-slate-50">{k.text}</p>
                  {editMode ? (
                    <button
                      onClick={() => {
                        if (confirm(`'${k.text}' 키워드를 삭제할까요?`)) setKeywords((l) => l.filter((x) => x.id !== k.id));
                      }}
                      className="rounded-lg p-2 text-rose-300"
                      aria-label="삭제"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  ) : (
                    <a
                      href={naverSearchUrl(k.text)}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => (pending.current = { kwId: k.id, field: 'blog' })}
                      className="flex shrink-0 items-center gap-1 rounded-xl bg-[#03c75a] px-3 py-2 text-sm font-bold text-white active:scale-95"
                    >
                      <ExternalLink className="h-4 w-4" /> 통합검색
                    </a>
                  )}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {RANK_FIELDS.map(({ key: f, label, where }) => (
                    <a
                      key={f}
                      href={naverSearchUrl(k.text, where)}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => (pending.current = { kwId: k.id, field: f })}
                      className="flex items-center justify-center gap-1 rounded-xl border border-[#03c75a]/40 bg-[#03c75a]/10 py-2 text-xs font-bold text-[#0a8a3e] active:scale-95"
                    >
                      <Search className="h-3.5 w-3.5" /> {label} 검색
                    </a>
                  ))}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {RANK_FIELDS.map(({ key: f, label }) => {
                    const cur = rec[f];
                    const prev = prevRank(ranks, today, k.id, f);
                    return (
                      <button
                        key={f}
                        onClick={() => setSheet({ kwId: k.id, field: f })}
                        className="flex items-center justify-between gap-1 whitespace-nowrap rounded-xl bg-white px-2.5 py-2.5 active:scale-95"
                      >
                        <span className="flex flex-col items-start text-xs text-slate-400">
                          {label}
                          {rec.auto?.[f] && cur !== undefined && <span className="text-[9px] font-bold text-emerald-300">자동</span>}
                        </span>
                        <span className="flex flex-col items-end leading-tight">
                          <span className={`text-base font-extrabold ${cur === undefined ? 'text-slate-600' : cur === 0 ? 'text-rose-300' : 'text-amber-200'}`}>
                            {cur === undefined ? '기록' : cur === 0 ? '권외' : `${cur}위`}
                          </span>
                          <RankDiff cur={cur} prev={prev} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ul>

        <div className="mt-4 flex gap-2">
          <input
            className={input}
            value={newKw}
            onChange={(e) => setNewKw(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addKeyword()}
            placeholder="키워드 추가 (예: 제주에어컨청소)"
          />
          <button onClick={addKeyword} className="shrink-0 rounded-xl bg-cw px-4 font-bold text-[#191919] active:scale-95" aria-label="추가">
            <Plus className="h-5 w-5" />
          </button>
        </div>
        <button onClick={() => setShowRank(false)} className="mt-3 w-full py-1 text-xs font-bold text-slate-400">접기 ▴</button>
        </>)}
      </section>

      {sheet && sheetKw && (
        <RankSheet
          title={`${sheetKw.text} · ${rankLabel(sheet.field)} 오늘 순위`}
          current={todayRec[sheet.kwId]?.[sheet.field]}
          onClose={() => setSheet(null)}
          onPick={(v) => {
            setRank(sheet.kwId, sheet.field, v);
            setSheet(null);
          }}
        />
      )}
    </div>
  );
}

/* =========================================================
 *  [탭 3] 영업 성과 — 문의 → 견적 → 계약 → 완료 파이프라인
 * ========================================================= */
type DealStage = 'inquiry' | 'quote' | 'won' | 'done' | 'lost';

interface Deal {
  id: string;
  createdAt: number;
  date: string; // 문의일 YYYY-MM-DD
  name: string;
  phone?: string;
  service: string;
  channel: string;
  stage: DealStage;
  stageAt: string; // 현재 단계로 바뀐 날
  amount?: number; // 원
  workDate?: string; // 작업 예정일
  wonAt?: string; // 계약일 (매출 집계 기준)
  doneAt?: string;
  reviewAsked?: boolean;
  followedAt?: string; // 마지막 팔로업 연락일
  note?: string;
}

const STAGES: { key: DealStage; label: string; cls: string }[] = [
  { key: 'inquiry', label: '문의', cls: 'bg-sky-400/15 text-sky-200 border-sky-400/30' },
  { key: 'quote', label: '견적', cls: 'bg-cw/15 text-amber-200 border-cw/30' },
  { key: 'won', label: '계약', cls: 'bg-emerald-400/15 text-emerald-200 border-emerald-400/30' },
  { key: 'done', label: '완료', cls: 'bg-violet-400/15 text-violet-200 border-violet-400/30' },
  { key: 'lost', label: '보류·실패', cls: 'bg-[#F2F3F5] text-slate-400 border-[#E9EAEE]' },
];
const stageOf = (k: DealStage) => STAGES.find((s) => s.key === k) ?? STAGES[0];
const NEXT_STAGE: Partial<Record<DealStage, DealStage>> = { inquiry: 'quote', quote: 'won', won: 'done' };

const SERVICES = ['입주청소', '이사청소', '거주청소', '상가·사무실', '에어컨', '곰팡이', '별장·숙소', '기타'];
const CHANNELS = ['네이버 블로그', '플레이스', '홈페이지', '전화', '당근', '인스타', '지인 소개', '재방문', '기타'];

const FOLLOW_DAYS = 2; // 견적 후 N일 지나면 팔로업 알림

/** 매출 표시 — 실제 금액 그대로 */
const SALES_X = 1;
const fmtSales = (n: number) => fmtWon(n * SALES_X);
const fmtWon = (n: number) => {
  if (!n) return '0원';
  if (Math.abs(n) >= 10000) {
    const man = n / 10000;
    return `${man.toLocaleString('ko-KR', { maximumFractionDigits: man >= 100 ? 0 : 1 })}만원`;
  }
  return `${n.toLocaleString('ko-KR')}원`;
};
const daysBetween = (a: string, b: string) => {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
};
const daysInMonth = (ym: string) => {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m, 0).getDate();
};
const telHref = (p?: string) => (p ? `tel:${p.replace(/[^0-9+]/g, '')}` : '');
const smsHref = (p: string, body: string) => `sms:${p.replace(/[^0-9+]/g, '')}&body=${encodeURIComponent(body)}`;

function followMsg(d: Deal, s: AppSettings) {
  return `안녕하세요 ${d.name || ''} 고객님, ${s.company || '저희 업체'}입니다. 지난번 문의 주신 ${d.service} 견적 관련해서 궁금하신 점은 없으신지 연락드렸습니다. 원하시는 날짜 말씀 주시면 일정 먼저 잡아두겠습니다. 감사합니다!`;
}
function reviewMsg(d: Deal, s: AppSettings) {
  const link = s.reviewUrl?.trim() ? `\n👉 후기 남기기: ${s.reviewUrl.trim()}` : '';
  return `안녕하세요 ${d.name || ''} 고객님, ${s.company || '저희 업체'}입니다. ${d.service} 믿고 맡겨 주셔서 진심으로 감사합니다. 결과가 마음에 드셨다면 네이버 리뷰 한 줄 부탁드려도 될까요? 사진과 함께 남겨주시면 저희 팀에게 큰 힘이 됩니다 🙏${link}`;
}

interface SalesStats {
  month: string;
  inquiries: number;
  quotes: number;
  wins: number;
  revenue: number;
  target: number;
  pct: number;
  conv: number; // 문의→계약 전환율 %
  avg: number; // 평균 객단가
  remainDays: number;
  needPerDay: number;
  followUps: Deal[];
  reviewAsks: Deal[];
  todayJobs: Deal[];
  tomorrowJobs: Deal[];
  byChannel: { channel: string; inquiries: number; wins: number; revenue: number }[];
}

function computeSales(deals: Deal[], today: string, target: number): SalesStats {
  const month = today.slice(0, 7);
  const inMonth = deals.filter((d) => d.date.startsWith(month));
  const wonInMonth = deals.filter((d) => (d.stage === 'won' || d.stage === 'done') && (d.wonAt ?? d.date).startsWith(month));
  const revenue = wonInMonth.reduce((a, d) => a + (d.amount ?? 0), 0);
  const winsFromMonthInq = inMonth.filter((d) => d.stage === 'won' || d.stage === 'done').length;
  const remainDays = daysInMonth(month) - Number(today.slice(8, 10)) + 1;
  const tomorrow = addDays(today, 1);

  const chan = new Map<string, { channel: string; inquiries: number; wins: number; revenue: number }>();
  CHANNELS.forEach((c) => chan.set(c, { channel: c, inquiries: 0, wins: 0, revenue: 0 }));
  inMonth.forEach((d) => {
    const c = chan.get(d.channel) ?? chan.get('기타')!;
    c.inquiries++;
  });
  wonInMonth.forEach((d) => {
    const c = chan.get(d.channel) ?? chan.get('기타')!;
    c.wins++;
    c.revenue += d.amount ?? 0;
  });

  return {
    month,
    inquiries: inMonth.length,
    quotes: inMonth.filter((d) => d.stage !== 'inquiry').length,
    wins: wonInMonth.length,
    revenue,
    target,
    pct: target > 0 ? Math.round((revenue / target) * 100) : 0,
    conv: inMonth.length ? Math.round((winsFromMonthInq / inMonth.length) * 100) : 0,
    avg: wonInMonth.length ? Math.round(revenue / wonInMonth.length) : 0,
    remainDays,
    needPerDay: target > revenue ? Math.ceil((target - revenue) / Math.max(1, remainDays)) : 0,
    followUps: deals.filter(
      (d) => (d.stage === 'quote' || d.stage === 'inquiry') && daysBetween(d.followedAt ?? d.stageAt, today) >= FOLLOW_DAYS,
    ),
    reviewAsks: deals.filter((d) => d.stage === 'done' && !d.reviewAsked),
    todayJobs: deals.filter((d) => d.stage === 'won' && d.workDate === today),
    tomorrowJobs: deals.filter((d) => d.stage === 'won' && d.workDate === tomorrow),
    byChannel: [...chan.values()].filter((c) => c.inquiries || c.wins).sort((a, b) => b.revenue - a.revenue || b.inquiries - a.inquiries),
  };
}

function DealForm({
  initial,
  today,
  onSave,
  onCancel,
}: {
  initial?: Deal;
  today: string;
  onSave: (d: Omit<Deal, 'id' | 'createdAt'>) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [service, setService] = useState(initial?.service ?? SERVICES[0]);
  const [channel, setChannel] = useState(initial?.channel ?? CHANNELS[0]);
  const [stage, setStage] = useState<DealStage>(initial?.stage ?? 'inquiry');
  const [amountMan, setAmountMan] = useState(initial?.amount ? String(initial.amount / 10000) : '');
  const [workDate, setWorkDate] = useState(initial?.workDate ?? '');
  const [note, setNote] = useState(initial?.note ?? '');

  const chip = (on: boolean) =>
    `rounded-full border px-3 py-1.5 text-sm font-semibold transition active:scale-95 ${
      on ? 'border-cw bg-cw text-[#191919]' : 'border-[#E9EAEE] bg-[#F2F3F5] text-slate-300'
    }`;

  const save = () => {
    const amt = Number(amountMan.replace(/,/g, ''));
    const changed = !initial || initial.stage !== stage;
    onSave({
      date: initial?.date ?? today,
      name: name.trim(),
      phone: phone.trim() || undefined,
      service,
      channel,
      stage,
      stageAt: changed ? today : initial!.stageAt,
      amount: Number.isFinite(amt) && amt > 0 ? Math.round(amt * 10000) : undefined,
      workDate: workDate || undefined,
      wonAt: stage === 'won' || stage === 'done' ? initial?.wonAt ?? today : undefined,
      doneAt: stage === 'done' ? initial?.doneAt ?? today : undefined,
      reviewAsked: initial?.reviewAsked,
      followedAt: initial?.followedAt,
      note: note.trim() || undefined,
    });
  };

  return (
    <div className="space-y-3 rounded-2xl border border-cw/30 bg-[#F2F3F5] p-4">
      <div className="grid grid-cols-2 gap-2">
        <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="고객명 (예: 노형 김사장)" />
        <input className={input} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="연락처 (선택)" inputMode="tel" />
      </div>
      <div>
        <p className="mb-1.5 text-xs text-slate-400">서비스</p>
        <div className="flex flex-wrap gap-1.5">
          {SERVICES.map((v) => (
            <button key={v} type="button" onClick={() => setService(v)} className={chip(service === v)}>
              {v}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-1.5 text-xs text-slate-400">어디서 알고 연락했나요? (유입 채널)</p>
        <div className="flex flex-wrap gap-1.5">
          {CHANNELS.map((v) => (
            <button key={v} type="button" onClick={() => setChannel(v)} className={chip(channel === v)}>
              {v}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-1.5 text-xs text-slate-400">진행 단계</p>
        <div className="flex flex-wrap gap-1.5">
          {STAGES.map((v) => (
            <button key={v.key} type="button" onClick={() => setStage(v.key)} className={chip(stage === v.key)}>
              {v.label}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="mb-1 block text-xs text-slate-400">금액 (만원)</span>
          <input className={input} value={amountMan} onChange={(e) => setAmountMan(e.target.value)} placeholder="예: 35" inputMode="decimal" />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-slate-400">작업 예정일</span>
          <input className={`${input} `} type="date" value={workDate} onChange={(e) => setWorkDate(e.target.value)} />
        </label>
      </div>
      <input className={input} value={note} onChange={(e) => setNote(e.target.value)} placeholder="메모 (평수, 특이사항 등)" />
      <div className="flex gap-2 pt-1">
        <button onClick={save} className="flex-1 rounded-xl bg-cw py-3 font-bold text-[#191919] active:scale-95">
          저장
        </button>
        <button onClick={onCancel} className="flex-1 rounded-xl bg-[#F2F3F5] py-3 font-semibold text-slate-200 active:scale-95">
          취소
        </button>
      </div>
    </div>
  );
}

function SalesTab(props: {
  today: string;
  deals: Deal[];
  setDeals: React.Dispatch<React.SetStateAction<Deal[]>>;
  settings: AppSettings;
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>;
  stats: SalesStats;
  toast: (m: string) => void;
}) {
  const { today, deals, setDeals, settings, setSettings, stats, toast } = props;
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'open' | 'month' | 'all'>('open');
  const [editTarget, setEditTarget] = useState(false);
  const [targetMan, setTargetMan] = useState(settings.monthlyTarget ? String((settings.monthlyTarget * SALES_X) / 10000) : '');
  const [reviewUrl, setReviewUrl] = useState(settings.reviewUrl ?? '');

  const update = (id: string, patch: Partial<Deal>) => setDeals((l) => l.map((d) => (d.id === id ? { ...d, ...patch } : d)));

  const advance = (d: Deal) => {
    const next = NEXT_STAGE[d.stage];
    if (!next) return;
    const patch: Partial<Deal> = { stage: next, stageAt: today };
    if (next === 'won') patch.wonAt = today;
    if (next === 'done') patch.doneAt = today;
    update(d.id, patch);
    toast(
      next === 'won'
        ? `🎉 ${d.name || '고객'} 계약! ${d.amount ? fmtSales(d.amount) + ' 매출에 반영했습니다.' : '금액을 입력하면 매출에 반영됩니다.'}`
        : next === 'done'
          ? '✅ 작업 완료. 오늘 안에 후기 요청을 보내면 리뷰 받을 확률이 가장 높습니다.'
          : `${stageOf(next).label} 단계로 옮겼습니다.`,
    );
  };

  const copyMsg = async (text: string, done: string) => toast((await copyText(text)) ? done : '복사에 실패했습니다.');

  const list = deals
    .filter((d) =>
      filter === 'open'
        ? d.stage === 'inquiry' || d.stage === 'quote' || d.stage === 'won'
        : filter === 'month'
          ? d.date.startsWith(stats.month) || (d.wonAt ?? '').startsWith(stats.month)
          : true,
    )
    .sort((a, b) => {
      const order: Record<DealStage, number> = { won: 0, quote: 1, inquiry: 2, done: 3, lost: 4 };
      return order[a.stage] - order[b.stage] || (a.workDate ?? '9').localeCompare(b.workDate ?? '9') || b.createdAt - a.createdAt;
    });

  const maxChanRev = Math.max(1, ...stats.byChannel.map((c) => c.revenue));
  const topChan = stats.byChannel[0];

  return (
    <div className="space-y-4">
      {/* 이번 달 성과 */}
      <section className={`${card} border-emerald-400/25 bg-white`}>
        <SectionTitle
          icon={Flame}
          title={`${Number(stats.month.slice(5))}월 매출 현황`}
          right={
            <button onClick={() => setEditTarget((v) => !v)} className={`${btnGhost} text-xs`}>
              {editTarget ? '닫기' : '목표·설정'}
            </button>
          }
        />
        {editTarget && (
          <div className="mb-4 space-y-2 rounded-2xl bg-[#F2F3F5] p-3">
            <label className="block">
              <span className="mb-1 block text-xs text-slate-400">이번 달 매출 목표 (만원)</span>
              <input className={input} value={targetMan} onChange={(e) => setTargetMan(e.target.value)} inputMode="decimal" placeholder="예: 1500" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-slate-400">네이버 리뷰 작성 링크 (후기 요청 문자에 들어갑니다)</span>
              <input className={input} value={reviewUrl} onChange={(e) => setReviewUrl(e.target.value)} placeholder="https://naver.me/..." inputMode="url" />
            </label>
            <button
              onClick={() => {
                const t = Number(targetMan.replace(/,/g, ''));
                setSettings((p) => ({ ...p, monthlyTarget: Number.isFinite(t) && t > 0 ? Math.round((t * 10000) / SALES_X) : 0, reviewUrl: reviewUrl.trim() }));
                setEditTarget(false);
                toast('목표를 저장했습니다.');
              }}
              className="w-full rounded-xl bg-cw py-3 font-bold text-[#191919] active:scale-95"
            >
              저장
            </button>
          </div>
        )}

        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-slate-400">계약 기준 매출</p>
            <p className="text-4xl font-num font-normal tabular-nums text-[#191919]">{fmtSales(stats.revenue)}</p>
          </div>
          {stats.target > 0 ? (
            <div className="text-right">
              <p className="text-xs text-slate-400">목표 {fmtSales(stats.target)}</p>
              <p className="text-2xl font-num font-normal text-amber-300">{stats.pct}%</p>
            </div>
          ) : (
            <button onClick={() => setEditTarget(true)} className="text-right text-xs font-bold text-amber-200 underline underline-offset-2">
              목표 설정하기
            </button>
          )}
        </div>
        {stats.target > 0 && (
          <>
            <div className="mt-3">
              <ProgressBar pct={stats.pct} />
            </div>
            <p className="mt-2 text-xs text-slate-300">
              {stats.pct >= 100
                ? '🏆 이번 달 목표 달성! 초과분은 모두 성장입니다.'
                : `남은 ${stats.remainDays}일 동안 하루 평균 ${fmtSales(stats.needPerDay)}씩 계약하면 목표 달성입니다.`}
            </p>
          </>
        )}

        <div className="mt-4 grid grid-cols-4 gap-2 text-center">
          {[
            { k: '문의', v: `${stats.inquiries}` },
            { k: '계약', v: `${stats.wins}` },
            { k: '전환율', v: `${stats.conv}%` },
            { k: '객단가', v: stats.avg ? fmtSales(stats.avg).replace('만원', '만') : '-' },
          ].map((x) => (
            <div key={x.k} className="rounded-2xl bg-[#F2F3F5] px-1 py-3">
              <p className="whitespace-nowrap text-lg font-extrabold tabular-nums text-slate-50">{x.v}</p>
              <p className="text-[11px] text-slate-400">{x.k}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 오늘 챙길 일 */}
      {(stats.todayJobs.length > 0 || stats.followUps.length > 0 || stats.reviewAsks.length > 0) && (
        <section className={`${card} border-cw/30`}>
          <SectionTitle icon={TriangleAlert} title="오늘 챙길 고객" />
          <ul className="space-y-2">
            {stats.todayJobs.map((d) => (
              <li key={'j' + d.id} className="rounded-2xl bg-emerald-400/10 p-3">
                <p className="text-sm font-bold text-emerald-200">🧹 오늘 작업 · {d.name || '고객'} · {d.service}</p>
                {d.note && <p className="mt-0.5 text-xs text-slate-300">{d.note}</p>}
                <div className="mt-2 flex gap-2">
                  {d.phone && (
                    <a href={telHref(d.phone)} className={`${btnGhost} text-xs`}>
                      📞 전화
                    </a>
                  )}
                  <button onClick={() => advance(d)} className="rounded-xl bg-emerald-400 px-3 py-2 text-xs font-bold text-white active:scale-95">
                    작업 완료 처리
                  </button>
                </div>
              </li>
            ))}
            {stats.followUps.map((d) => (
              <li key={'f' + d.id} className="rounded-2xl bg-cw/10 p-3">
                <p className="text-sm font-bold text-amber-200">
                  📞 팔로업 · {d.name || '고객'} · {d.service} {stageOf(d.stage).label} 후 {daysBetween(d.followedAt ?? d.stageAt, today)}일째 연락 없음
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {d.phone && (
                    <>
                      <a href={telHref(d.phone)} className={`${btnGhost} text-xs`}>
                        전화
                      </a>
                      <a href={smsHref(d.phone, followMsg(d, settings))} className={`${btnGhost} text-xs`}>
                        문자 보내기
                      </a>
                    </>
                  )}
                  <button onClick={() => copyMsg(followMsg(d, settings), '팔로업 문자를 복사했습니다. 카톡에 붙여넣으세요.')} className={`${btnGhost} text-xs`}>
                    문구 복사
                  </button>
                  <button
                    onClick={() => {
                      update(d.id, { followedAt: today });
                      toast(`연락 완료로 표시했습니다. ${FOLLOW_DAYS}일 뒤 다시 알려드립니다.`);
                    }}
                    className="rounded-xl bg-cw px-3 py-2 text-xs font-bold text-[#191919] active:scale-95"
                  >
                    연락함
                  </button>
                </div>
              </li>
            ))}
            {stats.reviewAsks.map((d) => (
              <li key={'r' + d.id} className="rounded-2xl bg-violet-400/10 p-3">
                <p className="text-sm font-bold text-violet-200">⭐ 후기 요청 · {d.name || '고객'} · {d.service} 완료</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {d.phone && (
                    <a href={smsHref(d.phone, reviewMsg(d, settings))} className={`${btnGhost} text-xs`}>
                      문자 보내기
                    </a>
                  )}
                  <button onClick={() => copyMsg(reviewMsg(d, settings), '후기 요청 문구를 복사했습니다.')} className={`${btnGhost} text-xs`}>
                    문구 복사
                  </button>
                  <button
                    onClick={() => {
                      update(d.id, { reviewAsked: true });
                      toast('후기 요청 완료로 표시했습니다.');
                    }}
                    className="rounded-xl bg-violet-300 px-3 py-2 text-xs font-bold text-white active:scale-95"
                  >
                    요청함
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 고객 목록 */}
      <section className={card}>
        <SectionTitle
          icon={ClipboardList}
          title="고객 문의 관리"
          right={
            !adding && (
              <button onClick={() => setAdding(true)} className="flex items-center gap-1 rounded-xl bg-cw px-3 py-2 text-sm font-bold text-[#191919] active:scale-95">
                <Plus className="h-4 w-4" /> 새 문의
              </button>
            )
          }
        />
        {adding && (
          <div className="mb-4">
            <DealForm
              today={today}
              onCancel={() => setAdding(false)}
              onSave={(v) => {
                setDeals((l) => [{ id: uid(), createdAt: Date.now(), ...v }, ...l]);
                setAdding(false);
                toast('문의를 등록했습니다.');
              }}
            />
          </div>
        )}

        <div className="mb-3 grid grid-cols-3 gap-1 rounded-2xl bg-[#F2F3F5] p-1 text-sm">
          {(
            [
              ['open', '진행 중'],
              ['month', '이번 달'],
              ['all', '전체'],
            ] as const
          ).map(([k, l]) => (
            <button key={k} onClick={() => setFilter(k)} className={`rounded-xl py-2 font-bold ${filter === k ? 'bg-cw text-[#191919]' : 'text-slate-300'}`}>
              {l}
            </button>
          ))}
        </div>

        {list.length === 0 && (
          <div className="rounded-2xl bg-[#F2F3F5] p-5 text-center text-sm leading-relaxed text-slate-400">
            아직 등록된 문의가 없습니다.
            <br />
            전화·카톡 문의가 오면 <b className="text-amber-200">[새 문의]</b>로 바로 적어두세요.
            <br />
            어느 채널에서 매출이 나오는지 자동으로 분석해 드립니다.
          </div>
        )}

        <ul className="space-y-2">
          {list.map((d) =>
            editingId === d.id ? (
              <li key={d.id}>
                <DealForm
                  initial={d}
                  today={today}
                  onCancel={() => setEditingId(null)}
                  onSave={(v) => {
                    update(d.id, v);
                    setEditingId(null);
                    toast('수정했습니다.');
                  }}
                />
              </li>
            ) : (
              <li key={d.id} className="rounded-2xl border border-[#E9EAEE] bg-[#F2F3F5] p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${stageOf(d.stage).cls}`}>{stageOf(d.stage).label}</span>
                      <p className="truncate font-bold text-slate-50">{d.name || '이름 없음'}</p>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      {d.service} · {d.channel}
                      {d.amount ? ` · ${fmtSales(d.amount)}` : ''}
                      {d.workDate ? ` · 작업 ${Number(d.workDate.slice(5, 7))}/${Number(d.workDate.slice(8))}` : ''}
                    </p>
                    {d.note && <p className="mt-0.5 truncate text-xs text-slate-500">{d.note}</p>}
                  </div>
                  <div className="flex shrink-0 items-center">
                    {d.phone && (
                      <a href={telHref(d.phone)} className="rounded-lg p-2 text-emerald-300" aria-label="전화">
                        📞
                      </a>
                    )}
                    <button onClick={() => setEditingId(d.id)} className="rounded-lg p-2 text-sky-300" aria-label="수정">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`'${d.name || '이 문의'}'를 삭제할까요?`)) setDeals((l) => l.filter((x) => x.id !== d.id));
                      }}
                      className="rounded-lg p-2 text-slate-500"
                      aria-label="삭제"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {(NEXT_STAGE[d.stage] || d.stage === 'inquiry' || d.stage === 'quote') && (
                  <div className="mt-2 flex gap-2">
                    {NEXT_STAGE[d.stage] && (
                      <button
                        onClick={() => advance(d)}
                        className="flex-1 rounded-xl bg-emerald-400/90 py-2 text-sm font-bold text-white active:scale-95"
                      >
                        {stageOf(NEXT_STAGE[d.stage]!).label}
                        {d.stage === 'won' ? ' 처리' : '으로 →'}
                      </button>
                    )}
                    {(d.stage === 'inquiry' || d.stage === 'quote') && (
                      <button
                        onClick={() => update(d.id, { stage: 'lost', stageAt: today })}
                        className="rounded-xl bg-[#F2F3F5] px-3 py-2 text-sm font-semibold text-slate-300 active:scale-95"
                      >
                        보류
                      </button>
                    )}
                  </div>
                )}
              </li>
            ),
          )}
        </ul>
      </section>

      {/* 채널 분석 */}
      <section className={card}>
        <SectionTitle icon={Search} title="어디서 매출이 나오나 (이번 달)" />
        {stats.byChannel.length === 0 ? (
          <p className="text-sm text-slate-400">문의를 등록하면 채널별 문의·계약·매출이 여기에 쌓입니다.</p>
        ) : (
          <>
            {topChan && topChan.revenue > 0 && (
              <p className="mb-3 rounded-2xl bg-emerald-400/10 p-3 text-sm leading-relaxed text-emerald-100">
                💡 이번 달 매출의 <b>{Math.round((topChan.revenue / Math.max(1, stats.revenue)) * 100)}%</b>가 <b>{topChan.channel}</b>에서 나왔습니다.
                {topChan.channel === '네이버 블로그' || topChan.channel === '홈페이지'
                  ? ' 키워드 탭의 황금키워드로 이 채널에 글을 더 쌓으세요.'
                  : topChan.channel === '지인 소개' || topChan.channel === '재방문'
                    ? ' 기존 고객 관리가 성장 동력입니다. 후기 요청을 빠짐없이 보내세요.'
                    : ' 이 채널 활동을 꾸준히 늘려보세요.'}
              </p>
            )}
            <ul className="space-y-2.5">
              {stats.byChannel.map((c) => (
                <li key={c.channel}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-200">{c.channel}</span>
                    <span className="tabular-nums text-slate-400">
                      문의 {c.inquiries} · 계약 {c.wins} · <b className="text-emerald-300">{fmtSales(c.revenue)}</b>
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[#F2F3F5]">
                    <div className="h-full rounded-full bg-[#3F8F2E]" style={{ width: `${(c.revenue / maxChanRev) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}

/* =========================================================
 *  🤵 비서 자동 업무 — 매일 아침 Claude가 직접 작성해 올려두는 결과물
 *   - data/today.json : 블로그 초안, 스레드 글, 황금키워드, 현장 메모, 오늘의 이슈
 *   - data/ranks.json : 네이버 순위 자동 기록 (PC 브라우저로 직접 검색한 결과)
 * ========================================================= */
interface AgentDaily {
  date: string; // 이 브리핑이 대상으로 하는 날 (YYYY-MM-DD)
  generatedAt?: string; // ISO 시각
  headline?: string; // 비서의 한 줄 코멘트
  todo?: string[]; // 오늘 할 마케팅·영업 일 (최대 3~4개)
  fieldMemo?: string[]; // 날씨·시즌 기반 현장 메모
  issues?: { title: string; desc: string; source?: string; url?: string }[];
  golden?: { kw: string; reason: string }[];
  blog?: { keyword?: string; title: string; body: string };
  threads?: { text: string; tags?: string[] }; // 아침 스레드
  threadsEvening?: { text: string; tags?: string[] }; // 저녁 스레드
}

interface AgentRanks {
  updatedAt?: string;
  byDate?: Record<string, Record<string, { blog?: number; web?: number }>>; // [날짜][키워드 텍스트]
}

async function fetchAgentJson<T>(file: string): Promise<T | null> {
  try {
    const res = await fetch(`./data/${file}?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return fixLists(await res.json()) as T;
  } catch {
    return null;
  }
}

// 근무가 목록 칸에 글자 하나를 넣어도 앱이 깨지지 않게 (11/23 하얀 화면 사고 재발 방지)
const LIST_KEYS = new Set(['tags', 'todo', 'fieldMemo', 'items', 'actions', 'lines', 'images', 'photos', 'focus', 'done', 'tomorrow', 'approvals', 'discussion', 'attendees', 'related', 'rules', 'history', 'ladder', 'posts', 'drafts', 'aiQuestions', 'ourBlogs', 'ourNames', 'benchKeywords', 'issues', 'combos', 'events', 'news', 'proposals', 'added', 'used']);
function fixLists(o: any, depth = 0): any {
  if (depth > 8 || o == null || typeof o !== 'object') return o;
  if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) o[i] = fixLists(o[i], depth + 1); return o; }
  for (const k of Object.keys(o)) {
    const v = o[k];
    if (LIST_KEYS.has(k) && (typeof v === 'string' || typeof v === 'number')) o[k] = String(v).trim() ? [v] : [];
    else o[k] = fixLists(v, depth + 1);
  }
  return o;
}

const normKw = (s: string) => s.replace(/\s+/g, '');

/* 비서실 업무 현황 — 각 예약 작업이 끝날 때 data/status.json 에 기록 */
interface AgentStatus {
  date?: string;
  items?: Record<string, { done?: boolean; at?: string; note?: string; detail?: string | string[]; url?: string; images?: string[]; posted?: boolean; where?: string; fix?: FailFix }>;
}
// 못 한 일 설명 (대표님 11/20: "못함·어디 저장만 남기니 무슨 말인지 모르겠다 — 조치와 내가 할 일을 알려 달라")
interface FailFix { why?: string; act?: string; you?: string }
const GH_FIX = '깃허브 권한 추가(2분): github.com → 오른쪽 위 프로필 → Settings → Applications → Claude 옆 Configure → Repository access 에 linkclean-web·ekclean 추가 → Save';
function explainFail(it: { note?: string; detail?: string; fix?: FailFix } | undefined): Required<FailFix> {
  const f = it?.fix || {};
  const t = `${it?.note || ''} ${it?.detail || ''}`;
  let d: Required<FailFix>;
  if (/대기열|권한/.test(t))
    d = { why: '비서가 글은 다 만들었는데, 홈페이지에 직접 올릴 권한이 없어 보관함에 넣어 뒀어요.', act: '비서실장이 오늘 안에 대신 홈페이지에 올려요(올리면 ✓로 바뀌어요).', you: `(선택) 꼭 안 하셔도 돼요. 매번 비서실장이 대신 올리지 않게 하려면 ${GH_FIX}` };
  else if (/PC|컴퓨터|꺼짐/.test(t))
    d = { why: '대표님 PC가 꺼져 있거나 Claude 앱이 닫혀 있어서 크롬 작업을 못 했어요.', act: '다음 근무 때 다시 해요.', you: 'PC를 켜 두고 Claude 데스크톱 앱을 열어 두세요.' };
  else if (/로그인|계정/.test(t))
    d = { why: '그 사이트에 로그인이 풀려 있거나 다른 계정으로 들어가 있었어요.', act: '비밀번호는 비서가 넣지 않아 여기서 멈췄어요.', you: '크롬에서 그 사이트에 링크클린 계정으로 로그인만 해 두세요.' };
  else if (/쉼|대기 중|없음/.test(t))
    d = { why: it?.note || '오늘은 할 거리가 없어 쉬었어요.', act: '다음 근무 때 다시 확인해요.', you: '없어요.' };
  else
    d = { why: it?.note || '이유가 기록되지 않았어요.', act: '저녁 보고(18:57) 때 비서실장이 다시 확인해 처리해요.', you: '없어요. 필요하면 저녁 보고에서 알려 드려요.' };
  return { why: f.why || d.why, act: f.act || d.act, you: f.you || d.you };
}
function FailBox({ it }: { it: { note?: string; detail?: string; fix?: FailFix } | undefined }) {
  const e = explainFail(it);
  const none = /^없어요/.test(e.you);
  return (
    <div className="fail-box">
      <p><b className="fb-why">왜 못 했나</b> · {e.why}</p>
      <p><b className="fb-act">비서실 조치</b> · {e.act}</p>
      <p><b className={none ? 'fb-none' : 'fb-you'}>대표님 할 일</b> · {e.you}</p>
    </div>
  );
}
interface SecJob { key: string; keys?: string[]; label: string; who: string; when: string }
type SecGroup = 'write' | 'find' | 'report';
const SEC_GROUP: Record<string, SecGroup> = { report: 'report', dayreport: 'report', google: 'find', bids: 'find', grants: 'find', keywords: 'find', rankmeeting: 'find', appcare: 'find', sidejobs: 'find', aside: 'find', scout: 'find', aivis: 'find', aitodo: 'write' };
const secGroupOf = (k: string): SecGroup => SEC_GROUP[k] ?? 'write';
const SEC_GROUPS: { g: SecGroup; title: string }[] = [
  { g: 'report', title: '📋 보고' },
  { g: 'write', title: '✍️ 글쓰기' },
  { g: 'find', title: '🔎 찾기·조사' },
];
function secJobsFor(date: string): SecJob[] {
  // 12/14 대표님 "일일 작업 21건 → 핵심 10건 이내(12/31까지)": 현장(링크클린·이케이클린)·살림기록소 핵심만. 부수 작업(구글 순위·회의·AI 노출·정찰·개인 블로그·칼럼·동네 페이지·뉴스픽·틱톡 등)은 12/31까지 멈춤
  const [y, m, d] = date.split('-').map(Number);
  const wd = new Date(y, m - 1, d).getDay(); // 0=일
  const wk = wd >= 1 && wd <= 5;
  const jobs: SecJob[] = [{ key: 'report', label: '아침 보고서', who: '비서실장 한정호', when: '07:17' }];
  jobs.push({ key: 'threads', label: '링크클린 스레드 초안', who: '소통수석 김기훈', when: '07:17' });
  if (wd === 2 || wd === 5) jobs.push({ key: 'blog', label: '링크클린 블로그 초안', who: '홍보수석 한정민', when: '07:17' });
  if (wk) jobs.push({ key: 'bids', label: '입찰·공고(참가 가능만)', who: '영업수석실 입찰비서관', when: '07:17' });
  jobs.push({ key: 'aside', label: '네이버 임시저장·리뷰·문의 숫자(어사이드)', who: '홍보수석실', when: '07:43' });
  jobs.push({ key: 'salimlink', keys: ['salimlink', 'coupang'], label: '살림 링크 글 초안(핵심 15개)', who: '제휴수석 박시은', when: '12:20' });
  if (wk) jobs.push({ key: 'place', keys: ['place', 'placenews', 'ekblog', 'ekpromo', 'replies'], label: '낮 근무: 이케이클린 블로그·플레이스 소식·답글', who: '홍보수석 한정민', when: '13:17' });
  jobs.push({ key: 'homepan', label: '살림 블로그 글 2편', who: '제휴수석 박시은', when: '14:47' });
  jobs.push({ key: 'dayreport', keys: ['dayreport', 'coupang'], label: '저녁 보고·숫자 비교·살림 내일 준비', who: '비서실장 한정호', when: '18:57' });
  if (wd === 2 || wd === 5) jobs.push({ key: 'evening', label: '저녁 6곳 홍보 초안', who: '홍보수석 한정민', when: '20:47' });
  return jobs.sort((x, y) => x.when.localeCompare(y.when));
}
// 예약 시간이 지났는데 아직 보고가 없으면 '진행 중'(일하는 중), 1시간 반 넘으면 '늦어짐'
function runLabel(when: string, today: string): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(when || '');
  if (!m) return `${when} 예정`;
  const k = new Date(Date.now() + 9 * 3600e3);
  if (k.toISOString().slice(0, 10) !== today) return `${when} 예정`;
  const nowMin = k.getUTCHours() * 60 + k.getUTCMinutes();
  const at = Number(m[1]) * 60 + Number(m[2]);
  if (nowMin < at) return `${when} 예정`;
  if (nowMin - at > 90) return '늦어짐 · 확인 중';
  return '진행 중…';
}

function secJobState(job: SecJob, status: AgentStatus | null, agent: AgentDaily | null, today: string): 'done' | 'fail' | 'wait' {
  const its = status && status.date === today ? (job.keys || [job.key]).map((k) => status.items?.[k]).filter(Boolean) : [];
  if (its.length) return its.some((x) => x && x.done) ? 'done' : 'fail';
  // 예전 방식 호환: 아침 보고서·블로그는 today.json 으로 확인
  if (agent && agent.date === today) {
    if (job.key === 'report') return 'done';
    if (job.key === 'blog' && agent.blog) return 'done';
  }
  return 'wait';
}

interface BidItem { title: string; org?: string; kind?: string; deadline?: string; amount?: string; url?: string; why?: string; new?: boolean; found?: string; for?: string }
interface BidsData { date?: string; updatedAt?: string; note?: string; items?: BidItem[] }

function BidsCard({ bids, today, title = '입찰·공고 비서관', intro, empty }: { bids: BidsData | null; today: string; title?: string; intro?: ReactNode; empty?: string }) {
  const [all, setAll] = useState(false);
  // 12/14 대표님: 청소업·여성기업 자격으로 참가할 수 없는 공고(폐기물 처리업 허가·건설업 면허 등)는 숨김
  const NO = /폐기물\s*(수집|운반|처리)|처리업\s*허가|허가\s*필요|건설업|전문건설|면허\s*필요|정보통신공사|전기공사|소방시설공사|조경|경비업|용역\s*근로자\s*\d{2,}|물품\s*구매|제조/;
  const OK = /청소|미화|위생|방역|소독|입주|준공|유리창|외벽|유품|특수청소|세척/;
  const items = (bids?.items || []).filter((b) => (!b.deadline || b.deadline >= today) && !NO.test(`${b.title} ${b.why || ''}`) && OK.test(`${b.title} ${b.why || ''}`));
  const shown = all ? items : items.slice(0, 4);
  const dday = (d?: string) => {
    if (!d) return '';
    const n = daysBetween(today, d);
    return n === 0 ? '오늘 마감' : n > 0 ? `D-${n}` : '';
  };
  return (
    <section className={card}>
      <SectionTitle
        icon={ClipboardList}
        title={title}
        right={bids?.date ? <span className="text-[11px] text-slate-400">{Number(bids.date.slice(5, 7))}/{Number(bids.date.slice(8))} 확인</span> : undefined}
      />
      {!bids?.date ? (
        intro ? <p className="text-sm leading-relaxed text-slate-400">{intro}</p> : <p className="text-sm leading-relaxed text-slate-400">
          평일 아침 8시 23분에 제주도청·제주시·서귀포시·나라장터에서 <b className="text-slate-200">청소·미화·방역·폐기물</b> 관련 입찰과 견적 공고를 찾아 여기에 올려 둡니다.
        </p>
      ) : items.length === 0 ? (
        <p className="text-sm text-slate-400">{empty || '지금 열려 있는 청소 관련 공고가 없어요.'} {bids.note ? `(${bids.note})` : ''}</p>
      ) : (
        <>
          <ul className="space-y-2">
            {shown.map((b, i) => (
              <li key={i}>
                <a href={b.url || '#'} target="_blank" rel="noreferrer" className="block rounded-2xl bg-[#F2F3F5] p-3 active:scale-[0.99]">
                  <div className="mb-1 flex flex-wrap items-center gap-1.5">
                    {b.new && <span className="rounded-full bg-[#F04438] px-1.5 py-0.5 text-[10px] font-extrabold text-white">NEW</span>}
                    {(b.for === 'ek' || b.for === 'both') && <span className="rounded-full bg-[#D77C67] px-2 py-0.5 text-[10px] font-extrabold text-white">{b.for === 'ek' ? '이케이클린' : '두 회사'}</span>}
                    {b.kind && <span className="rounded-full bg-cw px-2 py-0.5 text-[10px] font-extrabold text-[#191919]">{b.kind}</span>}
                    {dday(b.deadline) && <span className="rounded-full bg-[#191919] px-2 py-0.5 text-[10px] font-extrabold text-cw">{dday(b.deadline)}</span>}
                    {b.org && <span className="truncate text-[11px] text-slate-400">{b.org}</span>}
                  </div>
                  <p className="text-sm font-bold leading-snug text-slate-100">{b.title}</p>
                  {(b.why || b.amount) && (
                    <p className="mt-0.5 text-[12px] leading-snug text-slate-400">
                      {b.amount ? `💰 ${b.amount} · ` : ''}
                      {b.why}
                    </p>
                  )}
                </a>
              </li>
            ))}
          </ul>
          {items.length > 4 && (
            <button onClick={() => setAll(!all)} className={`${btnGhost} mt-2 w-full text-xs`}>
              {all ? '접기' : `${items.length - 4}건 더 보기`}
            </button>
          )}
        </>
      )}
    </section>
  );
}

/* 구글 순위 — 전략수석실이 매일 PC 크롬으로 확인 (data/google.json) */
interface GoogleRow { kw: string; map?: number | null; web?: number | null; blog?: number | null }
interface GoogleData { date?: string; checkedAt?: string; note?: string; byDate?: Record<string, GoogleRow[]> }

function GoogleCard({ g }: { g: GoogleData | null }) {
  const dates = Object.keys(g?.byDate || {}).sort();
  const last = dates[dates.length - 1];
  const prev = dates[dates.length - 2];
  const rows = last ? g!.byDate![last] : [];
  const prevOf = (kw: string) => (prev ? g!.byDate![prev].find((r) => r.kw === kw) : undefined);
  // 블로그 칸: 구글엔 네이버 블로그가 거의 안 나와 늘 '권외'라 의미가 없음 → 어사이드가 본 네이버 블로그 순위로 (11/23)
  const [nb, setNb] = useState<Record<string, number> | null>(null);
  useEffect(() => { fetchAgentJson<{ byDate?: Record<string, { kw: string; rank: number }[]> }>('naver-blog.json').then((d) => {
    const ds = Object.keys(d?.byDate || {}).sort(); const m: Record<string, number> = {};
    ds.forEach((k) => (d!.byDate![k] || []).forEach((x) => { m[normKw(x.kw)] = Number(x.rank) || 0; }));
    setNb(ds.length ? m : null);
  }); }, []);
  const nbOf = (kw: string) => (nb && normKw(kw) in nb ? nb[normKw(kw)] : null);
  const cell = (v?: number | null, pv?: number | null) => {
    const t = v == null ? '-' : v === 0 ? '권외' : `${v}위`;
    const up = v != null && pv != null && v > 0 && (pv === 0 || v < pv);
    const down = v != null && pv != null && pv > 0 && (v === 0 || v > pv);
    return (
      <span className={`font-bold tabular-nums ${up ? 'text-emerald-300' : down ? 'text-rose-300' : 'text-slate-100'}`}>
        {t}
        {up ? ' ▲' : down ? ' ▼' : ''}
      </span>
    );
  };
  return (
    <section className={`${card} mb-3`}>
      <SectionTitle
        icon={Search}
        title="검색 순위 · 전략수석실"
        right={last ? <span className="text-[11px] text-slate-400">{Number(last.slice(5, 7))}/{Number(last.slice(8))} 자동 확인</span> : undefined}
      />
      {!rows.length ? (
        <p className="text-sm leading-relaxed text-slate-400">매일 오전 11시 17분에 구글에서 링크클린이 <b className="text-slate-200">지도(업체) 칸</b>과 <b className="text-slate-200">웹 검색</b>에서 몇 번째인지 자동으로 확인해 여기에 적어 둡니다.</p>
      ) : (
        <>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[11px] text-slate-500">
                <th className="py-1 text-left font-normal">키워드</th>
                <th className="py-1 text-right font-normal">구글지도</th>
                <th className="py-1 text-right font-normal">구글웹</th>
                <th className="py-1 text-right font-normal">네이버블로그</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const p = prevOf(r.kw);
                return (
                  <tr key={r.kw} className="border-t border-[#E9EAEE]">
                    <td className="max-w-[9rem] truncate py-1.5 pr-2 text-slate-200">{r.kw}</td>
                    <td className="py-1.5 text-right">{r.map == null ? <span className="text-slate-500">·</span> : cell(r.map, p?.map)}</td>
                    <td className="py-1.5 text-right">{cell(r.web, p?.web)}</td>
                    <td className="py-1.5 text-right">{nbOf(r.kw) == null ? <span className="text-slate-500">·</span> : cell(nbOf(r.kw))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-2 text-[11px] leading-snug text-slate-500">구글지도 = 구글 지도 업체 칸 순서 · 구글웹 = linkclean.co.kr 순위 · 네이버블로그 = 어사이드가 본 네이버 블로그 탭 순위(광고 제외) · 「·」 = 그 검색엔 해당 칸이 없거나 아직 안 잼. {g?.note || ''}</p>
        </>
      )}
    </section>
  );
}

/* 플레이스 소식·짧은 영상 — 홍보수석 한정민 (평일, 월·수·금 제주시점 / 화·목 서귀포점) data/place-news.json */
interface PlaceNews { date: string; place?: 'jeju' | 'seogwipo'; title: string; body: string; keyword?: string; clip?: string; photos?: number | string[] }
const PLACE_NAME: Record<string, string> = { jeju: '링크클린 제주시점', seogwipo: '링크클린 서귀포점' };
interface PlaceNewsData { updatedAt?: string; items?: PlaceNews[] }

interface EkData { date?: string; blog?: { keyword?: string; title: string; body: string }; place?: { title: string; body: string }; insta?: string; areaPage?: string }
function EkCard({ data, toast, today, hubPin }: { data: EkData | null; toast: (m: string) => void; today: string; hubPin: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const copy = async (t: string, m: string) => toast((await copyText(t)) ? m : '복사에 실패했습니다.');
  const fresh = data?.date && daysBetween(data.date, today) <= 6;
  const Block = ({ id, label, title, body, cp }: { id: string; label: string; title?: string; body: string; cp?: 'all' | 'body' }) => (
    <div className="rounded-2xl bg-[#FBF3EE] p-3">
      <p className="text-[11px] font-extrabold text-[#B5604D]">{label}</p>
      {title && <p className="mt-0.5 text-sm font-bold leading-snug text-slate-50">{title}</p>}
      <p className={`mt-1 whitespace-pre-line text-[13px] leading-relaxed text-slate-300 ${open === id ? '' : 'line-clamp-2'}`}>{body}</p>
      <div className="mt-2 flex gap-1.5">
        <button onClick={() => setOpen(open === id ? null : id)} className={`${btnGhost} flex-1 text-xs`}>{open === id ? '접기' : '전체'}</button>
        {cp && <button onClick={() => copy(cp === 'all' && title ? `${title}\n\n${body}` : body, cp === 'all' ? '제목과 본문을 복사했어요. 네이버 블로그에 붙여넣으세요.' : '복사했어요.')} className="flex-1 rounded-full bg-[#D77C67] px-3 py-2 text-xs font-extrabold text-white active:scale-95">복사</button>}
      </div>
    </div>
  );
  return (
    <section className={card}>
      <SectionTitle icon={Sparkles} title="이케이클린 · 제주 전역 여성기업" right={data?.date ? <span className="text-[11px] text-slate-400">{Number(data.date.slice(5, 7))}/{Number(data.date.slice(8))} 준비</span> : undefined} />
      {!fresh ? (
        <p className="text-sm leading-relaxed text-slate-400">평일 오후에 이케이클린 블로그·플레이스 소식을 링크클린과 다른 주제·말투로 준비해요. 제주도 전역을 다루고, 목요일엔 홈페이지에 동네 페이지도 하나씩 늘려요.</p>
      ) : (
        <div className="space-y-2">
          {data?.blog && <Block id="b" label={`블로그${data.blog.keyword ? ` · #${data.blog.keyword}` : ''}`} title={data.blog.title} body={data.blog.body} cp="all" />}
          {data?.place && <Block id="p" label="📍 이케이클린 플레이스 소식" title={data.place.title} body={data.place.body} />}
          {data?.place && <PlaceApprove id={`ek-${data.date}`} place="ek" title={data.place.title} body={data.place.body} hubPin={hubPin} toast={toast} />}
          {data?.areaPage && (
            <a href={data.areaPage} target="_blank" rel="noreferrer" className="block rounded-full bg-[#191919] py-3 text-center text-sm font-extrabold text-cw">새 동네 페이지 보기 ›</a>
          )}
          <p className="text-[11px] text-slate-500">사진은 이케이클린 현장 사진만 써 주세요. 링크클린 사진·글과 섞이면 둘 다 순위가 떨어질 수 있어요.</p>
        </div>
      )}
    </section>
  );
}

/* 플레이스 소식 '확인 후 올리기' (대표님 11/20: 2번) — 앱에서 승인하면 다음 날 아침 08:00 어사이드가 스마트플레이스에 올림 */
interface PlaceOkItem { id: string; status: string; approvedAt?: string; postedAt?: string; note?: string; tries?: number }
function PlaceApprove({ id, place, title, body, photos, hubPin, toast }: { id: string; place: 'jeju' | 'seogwipo' | 'ek'; title: string; body: string; photos?: string[]; hubPin: string; toast: (m: string) => void }) {
  const [st, setSt] = useState<PlaceOkItem | null>(null);
  const [busy, setBusy] = useState(false);
  const api = `${HUB_BASE}/placeok`;
  useEffect(() => {
    let off = false;
    const load = () => fetch(`${api}?t=${Date.now()}`, { cache: 'no-store' }).then((r) => r.json()).then((j) => { if (!off) setSt((j.items || []).find((x: PlaceOkItem) => x.id === id) || null); }).catch(() => {});
    load();
    const on = (e: Event) => { const d = (e as CustomEvent).detail; if (d && Array.isArray(d.items)) setSt(d.items.find((x: PlaceOkItem) => x.id === id) || null); else load(); };
    window.addEventListener('placeok', on);
    return () => { off = true; window.removeEventListener('placeok', on); };
  }, [id]);
  const send = async (payload: unknown) => {
    if (!hubPin) { toast('설정에서 허브 비밀번호를 먼저 넣어 주세요.'); return; }
    setBusy(true);
    try {
      const r = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Hub-Pin': hubPin }, body: JSON.stringify(payload) });
      const j = await r.json();
      if (!r.ok || !j.ok) throw new Error(j.error || String(r.status));
      setSt((j.items || []).find((x: PlaceOkItem) => x.id === id) || null);
      try { window.dispatchEvent(new CustomEvent('placeok', { detail: { items: j.items || [] } })); } catch { /* 무시 */ }
      return true;
    } catch (e) { toast('보내지 못했어요: ' + String((e as Error).message || e)); return false; } finally { setBusy(false); }
  };
  if (st?.status === 'posted') return <p className="mt-2 rounded-full bg-emerald-400/15 py-2.5 text-center text-xs font-extrabold text-emerald-200">✓ 어사이드가 올렸어요{st.postedAt ? ` · ${st.postedAt.slice(5, 16)}` : ''}</p>;
  if (st?.status === 'approved')
    return (
      <div className="mt-2 rounded-2xl bg-cw-soft p-2.5 text-center text-xs leading-snug text-slate-200">
        <b>✅ 승인됨</b> — 내일 아침 8시에 어사이드가 올려요{st.note ? ` (지난번: ${st.note})` : ''}
        <button disabled={busy} onClick={async () => { if (await send({ cancel: id })) toast('올리기를 취소했어요.'); }} className="ml-2 font-bold text-rose-400 underline">취소</button>
      </div>
    );
  return (
    <button disabled={busy} onClick={async () => { if (await send({ approve: { id, place, title, body, photos: photos || [] } })) toast('승인했어요. 내일 아침 8시에 어사이드가 스마트플레이스에 올려요.'); }} className="mt-2 w-full rounded-full bg-[#191919] py-3 text-sm font-extrabold text-cw active:scale-[0.98]">
      {busy ? '보내는 중…' : '✅ 이 글 올려 (어사이드가 내일 아침 8시에)'}
    </button>
  );
}

function PlaceNewsCard({ data, toast, hubPin }: { data: PlaceNewsData | null; toast: (m: string) => void; hubPin: string }) {
  const [open, setOpen] = useState(false);
  const n = data?.items?.[0];
  const copy = async (t: string, m: string) => toast((await copyText(t)) ? m : '복사에 실패했습니다.');
  const [saving, setSaving] = useState(false);
  const saveClip = async (url: string) => {
    setSaving(true);
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(String(r.status));
      const blob = await r.blob();
      const name = 'linkclean-place-' + new Date().toISOString().slice(0, 10) + '.mp4';
      const file = new File([blob], name, { type: blob.type || 'video/mp4' });
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.canShare && nav.canShare({ files: [file] })) {
        try { await nav.share({ files: [file] }); } catch (e) { if ((e as Error).name !== 'AbortError') throw e; }
      } else {
        const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        toast('영상을 내려받았어요. 파일 앱의 다운로드 폴더에 있어요.');
      }
    } catch {
      toast('영상을 받지 못했어요. 아래 영상 미리보기를 길게 눌러 저장해 보세요.');
    } finally { setSaving(false); }
  };
  return (
    <section className={card}>
      <SectionTitle
        icon={Newspaper}
        title="플레이스 소식 · 홍보수석 한정민"
        right={n ? <span className="text-[11px] text-slate-400">{Number(n.date.slice(5, 7))}/{Number(n.date.slice(8))} 준비</span> : undefined}
      />
      {!n ? (
        <p className="text-sm leading-relaxed text-slate-400">
          평일 오후에 현장 사진으로 <b className="text-slate-200">플레이스 소식 글</b>과 <b className="text-slate-200">짧은 세로 영상</b>을 만들어 둡니다. 월·수·금은 <b className="text-slate-200">제주시점</b>, 화·목은 <b className="text-slate-200">서귀포점</b> 글이에요. 스마트플레이스 앱에서 그 지점을 골라 붙여넣고 올리기만 하세요.
        </p>
      ) : (
        <>
          <p className="mb-1.5 flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-[#191919] px-2.5 py-0.5 text-[11px] font-extrabold text-cw">📍 {PLACE_NAME[n.place || ''] || '링크클린 (지점 확인)'}</span>
            {n.keyword && <span className="text-[11px] font-bold text-sky-300">#{n.keyword}</span>}
          </p>
          <p className="font-bold leading-snug text-slate-50">{n.title}</p>
          <p className={`mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-300 ${open ? '' : 'line-clamp-3'}`}>{n.body}</p>
          <div className="mt-3 flex gap-2">
            <button onClick={() => setOpen(!open)} className={`${btnGhost} text-xs`}>{open ? '접기' : '전체 보기'}</button>
          </div>
          <PlaceApprove id={`pn-${n.date}-${n.place || 'jeju'}`} place={n.place === 'seogwipo' ? 'seogwipo' : 'jeju'} title={n.title} body={n.body} photos={Array.isArray(n.photos) ? n.photos : []} hubPin={hubPin} toast={toast} />
          {n.clip && (
            <>
              <button onClick={() => saveClip(n.clip!)} disabled={saving} className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#191919] py-3 text-sm font-extrabold text-cw active:scale-[0.98]">
                {saving ? '영상 받는 중…' : '⬇ 영상 저장 (사진 앨범)'}
              </button>
              <a href={n.clip} target="_blank" rel="noreferrer" className="mt-1 block text-center text-xs font-bold text-slate-500 underline">영상 미리보기{(Array.isArray(n.photos) ? n.photos.length : n.photos) ? ` · 사진 ${Array.isArray(n.photos) ? n.photos.length : n.photos}장` : ''}</a>
            </>
          )}
          <p className="mt-2 text-[11px] leading-snug text-slate-500">'영상 저장'을 누르고 뜨는 창에서 '비디오 저장'을 고르면 사진 앨범에 들어가요. 스마트플레이스 소식에서 앨범의 영상을 고르세요.</p>
        </>
      )}
    </section>
  );
}


/* =========================================================
 *  💰 돈 · 📞 고객 · 🗂 서랍 — 대표님이 적지 않아도 비서실·허브가 채우는 탭
 * ========================================================= */
const TAX_DATES = [
  { md: '01-25', label: '부가세 확정신고·납부 (지난해 7~12월분)' },
  { md: '04-25', label: '부가세 예정고지 납부 (1~3월분, 고지서 금액)' },
  { md: '05-31', label: '종합소득세 신고·납부 (지난해 소득)' },
  { md: '07-25', label: '부가세 확정신고·납부 (1~6월분)' },
  { md: '10-25', label: '부가세 예정고지 납부 (7~9월분, 고지서 금액)' },
  { md: '11-30', label: '종합소득세 중간예납 납부 (고지서 금액)' },
];
function nextTaxDates(today: string, withholding = false) {
  const y = Number(today.slice(0, 4));
  const all = [y, y + 1].flatMap((yy) => TAX_DATES.map((t) => ({ date: `${yy}-${t.md}`, label: t.label })));
  if (withholding) {
    // 인건비를 준 달의 다음 달 10일: 원천세 신고·납부 (반기납부 승인받았으면 1·7월 10일)
    for (let i = 0; i < 3; i++) {
      const d = new Date(y, Number(today.slice(5, 7)) - 1 + i, 10);
      all.push({ date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-10`, label: '원천세 신고·납부 (지난달 인건비분 · 반기납부면 1·7월만)' });
    }
  }
  return all.filter((t) => t.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
}

function HubNeedPin({ what, onOpen }: { what: string; onOpen: () => void }) {
  return (
    <section className={card}>
      <p className="text-sm leading-relaxed text-slate-400">{what}은(는) 링크 허브에서 자동으로 가져와요. 설정에서 허브 비밀번호를 한 번만 넣어 주세요.</p>
      <button onClick={onOpen} className="mt-3 rounded-full bg-cw px-4 py-2.5 text-sm font-extrabold text-[#191919] active:scale-95">
        허브 비밀번호 넣기
      </button>
    </section>
  );
}


/* 📈 네이버 순위 대신 보는 숫자 (대표님 11/19: "순위 체크도 어렵고 권외면 가슴 아프다")
 *  - 문의 전화: 자동(허브)  - 리뷰 수: 일주일에 한 번 숫자만  - 플레이스 소식: 올릴 때 +1 */
const PLACES3: { k: 'jeju' | 'seogwipo' | 'ek'; name: string; goal: number }[] = [
  { k: 'jeju', name: '링크클린 제주시점', goal: 3 },
  { k: 'seogwipo', name: '링크클린 서귀포점', goal: 2 },
  { k: 'ek', name: '이케이클린', goal: 2 },
];
type ReviewLog = { date: string; c: Partial<Record<'jeju' | 'seogwipo' | 'ek', number>> }[];
function GrowthCard({ hub, today }: { hub: HubData | null; today: string }) {
  const wd = (new Date(today + 'T00:00:00').getDay() + 6) % 7; // 월=0
  const mon = addDays(today, -wd);
  const [posts, setPosts] = useLocal<{ week: string; c: Record<string, number> }>('placeWeek', { week: mon, c: {} });
  const [revs, setRevs] = useLocal<ReviewLog>('reviewLog', []);
  const [editRev, setEditRev] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const pc = posts.week === mon ? posts.c : {};
  const bump = (k: string, d: number) => setPosts({ week: mon, c: { ...pc, [k]: Math.max(0, (pc[k] || 0) + d) } });
  // 문의 전화: 이번 주(월~오늘) vs 지난주 같은 기간, 번호 기준
  const t0 = hubTime(`${mon} 00:00`), tPrev = hubTime(`${addDays(mon, -7)} 00:00`);
  const span = Date.now() - t0;
  const inc = (hub?.calls?.events ?? []).filter((c) => c.k !== '발신');
  const uniq = (a: HubCall[]) => new Set(a.map((c) => phoneDigits(c.n) || c.n)).size;
  const thisW = uniq(inc.filter((c) => hubTime(c.t) >= t0));
  const lastW = uniq(inc.filter((c) => hubTime(c.t) >= tPrev && hubTime(c.t) < tPrev + span));
  const hasCalls = !!hub?.calls;
  const last = revs[revs.length - 1];
  const base = revs.find((r) => daysBetween(r.date, today) <= 31) || revs[0];
  const saveRev = () => {
    const c: ReviewLog[number]['c'] = {};
    PLACES3.forEach(({ k }) => { const n = Number((draft[k] || '').replace(/\D/g, '')); if (draft[k] && Number.isFinite(n)) c[k] = n; else if (last?.c[k] !== undefined) c[k] = last.c[k]; });
    setRevs((p) => [...p.filter((r) => r.date !== today), { date: today, c }].slice(-30));
    setEditRev(false);
  };
  const totalGoal = PLACES3.reduce((a, p) => a + p.goal, 0);
  const totalDone = PLACES3.reduce((a, p) => a + Math.min(p.goal, pc[p.k] || 0), 0);
  return (
    <section className={`${card} border-cw/40`}>
      <SectionTitle icon={TrendingUp} title="손님이 늘고 있나 · 순위 대신 이것만" />
      <p className="mb-3 text-[12px] leading-snug text-slate-400">순위는 매일 흔들리고 광고 자리에 밀려요. 아래 숫자는 <b className="text-slate-200">하는 만큼 올라가는 것</b>들이에요 — 전화가 늘면 그게 결과예요.</p>

      <div className="rounded-2xl bg-[#F2F3F5] p-3">
        <p className="text-[12px] font-bold text-slate-300">📞 이번 주 문의 전화 (번호 기준, 자동)</p>
        {hasCalls ? (
          <p className="mt-1 flex items-end gap-2">
            <span className="font-num text-[30px] leading-none">{thisW}</span>
            <span className="pb-0.5 text-[12px] text-slate-400">명 · 지난주 같은 때 {lastW}명</span>
            {thisW !== lastW && <span className={`pb-0.5 text-[12px] font-extrabold ${thisW > lastW ? 'text-emerald-300' : 'text-slate-400'}`}>{thisW > lastW ? `▲${thisW - lastW}` : `▼${lastW - thisW}`}</span>}
          </p>
        ) : (
          <p className="mt-1 text-[12px] text-slate-400">설정에서 허브 비밀번호를 넣으면 자동으로 세요.</p>
        )}
      </div>

      <div className="mt-2 rounded-2xl bg-[#F2F3F5] p-3">
        <div className="flex items-center justify-between">
          <p className="text-[12px] font-bold text-slate-300">📝 이번 주 플레이스 소식 {totalDone}/{totalGoal}</p>
          <span className="text-[10px] text-slate-500">올리고 나서 +1</span>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-cw" style={{ width: `${(totalDone / totalGoal) * 100}%` }} /></div>
        <ul className="mt-2 space-y-1.5">
          {PLACES3.map((pl) => {
            const n = pc[pl.k] || 0;
            return (
              <li key={pl.k} className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2">
                <span className="text-[13px] text-slate-200">{pl.name} <b className={n >= pl.goal ? 'text-emerald-300' : 'text-amber-300'}>{n}/{pl.goal}{n >= pl.goal ? ' ✓' : ''}</b></span>
                <span className="flex shrink-0 gap-1">
                  {n > 0 && <button onClick={() => bump(pl.k, -1)} className="rounded-full bg-[#F2F3F5] px-2.5 py-1 text-[12px] font-bold text-slate-400">−</button>}
                  <button onClick={() => bump(pl.k, 1)} className="rounded-full bg-cw px-3 py-1 text-[12px] font-extrabold text-[#191919] active:scale-95">+1 올렸어요</button>
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-2 rounded-2xl bg-[#F2F3F5] p-3">
        <div className="flex items-center justify-between">
          <p className="text-[12px] font-bold text-slate-300">⭐ 방문자 리뷰 수 (일주일에 한 번)</p>
          <button onClick={() => { setDraft({}); setEditRev((v) => !v); }} className="text-[12px] font-bold text-[#1A73E8]">{editRev ? '닫기' : last ? '새로 적기' : '처음 적기'}</button>
        </div>
        {last && !editRev && (
          <ul className="mt-1.5 space-y-1">
            {PLACES3.map((pl) => {
              const n = last.c[pl.k];
              const b = base && base !== last ? base.c[pl.k] : undefined;
              return n === undefined ? null : (
                <li key={pl.k} className="flex justify-between text-[13px]">
                  <span className="text-slate-300">{pl.name}</span>
                  <span><b className="font-num">{n}</b>{b !== undefined && n - b > 0 && <b className="ml-1.5 text-emerald-300">+{n - b}</b>}{b !== undefined && <span className="ml-1 text-[10px] text-slate-500">({Number(base!.date.slice(5, 7))}/{Number(base!.date.slice(8))}부터)</span>}</span>
                </li>
              );
            })}
            <li className="text-[10px] text-slate-500">{Number(last.date.slice(5, 7))}/{Number(last.date.slice(8))} 기록 · 스마트플레이스 앱 첫 화면의 리뷰 수를 그대로 적으면 돼요</li>
          </ul>
        )}
        {editRev && (
          <div className="mt-2 space-y-1.5">
            {PLACES3.map((pl) => (
              <label key={pl.k} className="flex items-center justify-between gap-2 text-[13px] text-slate-300">
                {pl.name}
                <input className={`${input} w-28 text-right`} inputMode="numeric" placeholder={last?.c[pl.k] !== undefined ? String(last.c[pl.k]) : '리뷰 수'} value={draft[pl.k] || ''} onChange={(e) => setDraft({ ...draft, [pl.k]: e.target.value })} />
              </label>
            ))}
            <button onClick={saveRev} className="w-full rounded-xl bg-cw py-2.5 font-bold text-[#191919] active:scale-95">저장</button>
          </div>
        )}
        {!last && !editRev && <p className="mt-1 text-[12px] text-slate-400">리뷰가 늘수록 플레이스에 유리해요. 후기부스터로 받은 만큼 숫자가 올라가요.</p>}
      </div>
    </section>
  );
}

interface SalimStats { stats?: Record<string, { click?: number; buy?: number } | unknown> }
function MoneyTab({ hub, hasPin, today, onOpenSettings, stats, grants, salim, goBrief, exec }: { hub: HubData | null; hasPin: boolean; today: string; onOpenSettings: () => void; stats: SalesStats; grants: BidsData | null; salim: SalimStats | null; goBrief: () => void; exec?: ReactNode }) {
  const grantItems = (grants?.items || []).filter((g) => !g.deadline || g.deadline >= today).slice(0, 4);
  const week = Object.entries(salim?.stats || {})
    .filter(([k]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && daysBetween(k, today) < 7)
    .reduce((a, [, v]) => { const x = v as { click?: number; buy?: number }; return { click: a.click + (x.click || 0), buy: a.buy + (x.buy || 0) }; }, { click: 0, buy: 0 });
  const extras = (
    <>
      <div className="grid grid-cols-2 gap-2">
        <a href="https://linkcleaning.github.io/field/" className="rounded-2xl bg-[#0F5E5A] px-3 py-3 text-center text-[14px] font-extrabold text-white active:scale-95">💰 오늘 장부 쓰기</a>
        <a href="https://linkcleaning.github.io/car-ledger/" className="rounded-2xl bg-[#E8590C] px-3 py-3 text-center text-[14px] font-extrabold text-white active:scale-95">⛽ 차계부</a>
      </div>
      {exec}
      <section className={card}>
        <SectionTitle icon={Sparkles} title="받을 수 있는 돈 · 지원사업" right={grants?.date ? <span className="text-[11px] text-slate-400">{Number(grants.date.slice(5, 7))}/{Number(grants.date.slice(8))} 확인</span> : undefined} />
        {grantItems.length === 0 ? (
          <p className="text-sm text-slate-400">지금 신청할 만한 제주 소상공인 지원사업이 없어요. 월·목 아침에 비서실이 새로 찾아 여기에 올려요.</p>
        ) : (
          <ul className="space-y-1.5">
            {grantItems.map((g) => (
              <li key={g.title}>
                <a href={g.url} target="_blank" rel="noreferrer" className="block rounded-xl bg-[#F2F3F5] p-2.5">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                    {g.deadline && <span className={`rounded-full px-2 py-0.5 font-extrabold ${daysBetween(today, g.deadline) <= 14 ? 'bg-[#F04438] text-white' : 'bg-[#191919] text-cw'}`}>D-{daysBetween(today, g.deadline)}</span>}
                    {g.for === 'ek' ? '이케이클린' : g.for === 'both' ? '두 회사' : '링크클린'} · {g.kind || '지원'}
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-slate-100">{g.title}</p>
                  {(g.amount || g.why) && <p className="text-[12px] text-slate-400">{[g.amount, g.why].filter(Boolean).join(' · ')}</p>}
                </a>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-[11px] text-slate-500">신청·서류는 대표님이 직접 하세요. 비서실은 찾아서 알려 드리기만 해요.</p>
      </section>
      <section className={card}>
        <SectionTitle icon={Wallet} title="부수입 · 살림기록소(쿠팡)" />
        <div className="grid grid-cols-2 gap-2 text-center">
          <div className="rounded-2xl bg-[#F2F3F5] p-3"><p className="font-num text-[22px]">{week.click}</p><p className="text-[11px] text-slate-400">최근 7일 클릭</p></div>
          <div className="rounded-2xl bg-[#F2F3F5] p-3"><p className={`font-num text-[22px] ${week.buy ? 'text-emerald-300' : ''}`}>{week.buy}</p><p className="text-[11px] text-slate-400">최근 7일 구매</p></div>
        </div>
        <p className="mt-2 text-[11px] text-slate-500">수익 금액은 저녁 홍보 보고에서만 알려 드려요(공개 저장소라 앱엔 안 적어요).</p>
      </section>
    </>
  );
  if (!hasPin) return <div className="space-y-3"><HubNeedPin what="세무장부 매출·세금" onOpen={onOpenSettings} />{extras}</div>;
  const L = hub?.ledger?.data;
  const ym = today.slice(0, 7);
  const y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7));
  const half = m <= 6 ? [1, 6] : [7, 12];
  const halfMonths = Array.from({ length: half[1] - half[0] + 1 }, (_, i) => `${y}-${String(half[0] + i).padStart(2, '0')}`).filter((k) => k <= ym);
  const bizList = L?.bizList?.length ? L.bizList : [{ id: 'main', name: '링크클린' }];
  const months6 = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(y, m - 1 - (5 - i), 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const v = (k: string, bz: string): HubLedgerBiz | undefined => L?.months?.[k]?.[bz];
  const prevYm = months6[4];
  const anyLabor = bizList.some((b) => (v(prevYm, b.id)?.labor || 0) > 0 || (v(ym, b.id)?.labor || 0) > 0);
  const due = nextTaxDates(today, anyLabor);
  return (
    <div className="space-y-3">
      <section className={card}>
        <SectionTitle icon={Wallet} title="돈 · 세금 달력" />
        <ul className="space-y-1.5">
          {due.map((t) => {
            const n = daysBetween(today, t.date);
            return (
              <li key={t.date} className="flex items-center gap-2 rounded-xl bg-[#F2F3F5] p-2.5">
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${n <= 14 ? 'bg-[#F04438] text-white' : 'bg-[#191919] text-cw'}`}>D-{n}</span>
                <span className="min-w-0 flex-1 text-sm font-semibold text-slate-100">
                  {Number(t.date.slice(5, 7))}/{Number(t.date.slice(8))} {t.label}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-[11px] leading-snug text-slate-500">마감일이 주말·공휴일이면 다음 평일까지예요. 예정고지·중간예납은 국세청 고지서 금액을 내면 돼요.</p>
      </section>

      {!L ? (
        <section className={card}>
          <p className="text-sm text-slate-400">세무장부 앱을 한 번 열면 월별 합계가 여기로 와요.</p>
          <a href="https://linkcleaning.github.io/ledger/" className="mt-3 inline-block rounded-full bg-cw px-4 py-2.5 text-sm font-extrabold text-[#191919]">
            세무장부 열기 ›
          </a>
        </section>
      ) : (
        bizList.map((b) => {
          const cur = v(ym, b.id);
          const vatHalf = halfMonths.reduce((acc, k) => acc + ((v(k, b.id)?.salesVat || 0) - (v(k, b.id)?.purchaseVat || 0)), 0);
          const max = Math.max(1, ...months6.map((k) => v(k, b.id)?.sales || 0));
          const prev = v(prevYm, b.id);
          const profit = (cur?.sales || 0) - (cur?.purchase || 0) - (cur?.labor || 0);
          const mom = prev?.sales ? Math.round((((cur?.sales || 0) - prev.sales) / prev.sales) * 100) : null;
          const ytd = months6.filter((k) => k.slice(0, 4) === ym.slice(0, 4));
          const avg = Math.round(months6.slice(0, 5).reduce((a, k) => a + (v(k, b.id)?.sales || 0), 0) / 5);
          return (
            <section key={b.id} className={card}>
              <SectionTitle icon={Wallet} title={b.name} right={hub?.ledger?.updatedAt ? <span className="text-[11px] text-slate-400">{agoText(hub.ledger.updatedAt)} 갱신</span> : undefined} />
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl bg-[#F2F3F5] p-3">
                  <p className="text-[11px] text-slate-400">{m}월 매출</p>
                  <p className="mt-0.5 font-num text-[17px]">{fmtWon(cur?.sales || 0)}</p>
                  <p className="text-[10px] text-slate-500">{cur?.salesCount || 0}건</p>
                </div>
                <div className="rounded-2xl bg-[#F2F3F5] p-3">
                  <p className="text-[11px] text-slate-400">{m}월 매입</p>
                  <p className="mt-0.5 font-num text-[17px]">{fmtWon(cur?.purchase || 0)}</p>
                </div>
                <div className="rounded-2xl bg-[#F2F3F5] p-3">
                  <p className="text-[11px] text-slate-400">{m}월 인건비</p>
                  <p className="mt-0.5 font-num text-[17px]">{fmtWon(cur?.labor || 0)}</p>
                </div>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div className="rounded-2xl bg-[#F2F3F5] p-3">
                  <p className="text-[11px] text-slate-400">{m}월 남는 돈 (매출−매입−인건비)</p>
                  <p className={`mt-0.5 font-num text-[18px] ${profit < 0 ? 'text-rose-300' : ''}`}>{fmtWon(profit)}</p>
                </div>
                <div className="rounded-2xl bg-[#F2F3F5] p-3">
                  <p className="text-[11px] text-slate-400">지난달보다 매출</p>
                  <p className={`mt-0.5 font-num text-[18px] ${mom === null ? '' : mom >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{mom === null ? '—' : `${mom >= 0 ? '▲' : '▼'} ${Math.abs(mom)}%`}</p>
                  <p className="text-[10px] text-slate-500">지난 5달 평균 {fmtWon(avg)}{ytd.length ? '' : ''}</p>
                </div>
              </div>
              <div className="mt-3 rounded-2xl border-2 border-cw bg-cw-soft p-3">
                <p className="text-[12px] font-bold text-[#45474D]">
                  {half[0]}~{half[1]}월 예상 부가세 (매출세액 − 매입세액, 지금까지)
                </p>
                <p className="mt-0.5 font-num text-[24px]">{fmtWon(Math.max(0, vatHalf))}</p>
                <p className="text-[11px] text-[#45474D]">👉 세금통장에 이만큼 떼어 두세요. 참고용 추정이고, 신고는 세무장부의 홈택스 요약표로 해요.</p>
              </div>
              <div className="mt-3">
                <p className="mb-1 text-[11px] font-bold text-slate-400">최근 6개월 매출</p>
                <div className="flex h-24 items-end gap-1.5">
                  {months6.map((k) => {
                    const sv = v(k, b.id)?.sales || 0;
                    return (
                      <div key={k} className="flex flex-1 flex-col items-center gap-1">
                        <div className={`w-full rounded-t-md ${k === ym ? 'bg-[#191919]' : 'bg-cw'}`} style={{ height: `${Math.max(4, (sv / max) * 72)}px` }} />
                        <span className="text-[10px] text-slate-500">{Number(k.slice(5))}월</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        })
      )}
      <a href="https://linkcleaning.github.io/ledger/" className="block rounded-full bg-[#191919] py-3.5 text-center text-sm font-extrabold text-cw">
        세무장부 열기 (영수증·매입 입력) ›
      </a>
      {extras}
    </div>
  );
}

function CallsTab({ hub, hasPin, toast, onOpenSettings, onAddDeal }: { hub: HubData | null; hasPin: boolean; toast: (m: string) => void; onOpenSettings: () => void; onAddDeal?: (c: HubCall) => void }) {
  const [filter, setFilter] = useState<'all' | 'missed' | 'today'>('all');
  if (!hasPin) return <HubNeedPin what="자동콜백 통화 기록" onOpen={onOpenSettings} />;
  const now = Date.now();
  const startToday = new Date(); startToday.setHours(0, 0, 0, 0);
  const ev = (hub?.calls?.events ?? []).filter((c) => hubTime(c.t) >= now - 14 * 86400000);
  const groups = new Map<string, { n: string; last: HubCall; calls: HubCall[] }>();
  ev.slice().sort((a, b) => hubTime(b.t) - hubTime(a.t)).forEach((c) => {
    const k = phoneDigits(c.n) || c.n;
    const g = groups.get(k);
    if (g) g.calls.push(c); else groups.set(k, { n: c.n, last: c, calls: [c] });
  });
  let list = [...groups.values()];
  if (filter === 'missed') list = list.filter((g) => g.calls.some((c) => c.k === '부재중'));
  if (filter === 'today') list = list.filter((g) => hubTime(g.last.t) >= startToday.getTime());
  const today = ev.filter((c) => hubTime(c.t) >= startToday.getTime());
  const sent = (c: HubCall) => (c.s || '').startsWith('성공');
  return (
    <div className="space-y-3">
      <section className={card}>
        <SectionTitle icon={Phone} title="고객 · 전화함" right={hub?.calls?.updatedAt ? <span className="text-[11px] text-slate-400">{agoText(hub.calls.updatedAt)} 갱신</span> : undefined} />
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-[#F2F3F5] p-3">
            <p className="font-num text-[24px]">{today.filter((c) => c.k !== '발신').length}</p>
            <p className="text-[11px] text-slate-400">오늘 전화</p>
          </div>
          <div className="rounded-2xl bg-[#F2F3F5] p-3">
            <p className="font-num text-[24px] text-rose-300">{today.filter((c) => c.k === '부재중').length}</p>
            <p className="text-[11px] text-slate-400">오늘 부재중</p>
          </div>
          <div className="rounded-2xl bg-[#F2F3F5] p-3">
            <p className="font-num text-[24px] text-emerald-300">{today.filter(sent).length}</p>
            <p className="text-[11px] text-slate-400">자동 문자</p>
          </div>
        </div>
        <p className="mt-2 text-[11px] leading-snug text-slate-500">세컨폰 자동콜백 앱이 통화 기록과 문자 발송 결과를 자동으로 보내요. 적으실 건 없어요.</p>
      </section>
      <div className="grid grid-cols-3 gap-1 rounded-full bg-white p-1">
        {([['all', '최근 2주'], ['missed', '부재중'], ['today', '오늘']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)} className={`rounded-full py-2 text-[13px] font-extrabold ${filter === k ? 'bg-cw text-[#191919]' : 'text-slate-400'}`}>
            {l}
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <section className={card}>
          <p className="text-sm text-slate-400">{hub?.calls ? '해당하는 전화가 없어요.' : '세컨폰 자동콜백 앱을 업데이트하면 통화 기록이 여기로 와요.'}</p>
        </section>
      ) : (
        <section className={`${card} space-y-2`}>
          {list.map((g) => {
            const missed = g.calls.filter((c) => c.k === '부재중').length;
            return (
              <div key={g.n} className="flex items-center gap-2 rounded-2xl bg-[#F2F3F5] p-3">
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-[11px] font-extrabold ${g.last.k === '부재중' ? 'bg-[#F04438] text-white' : g.last.k === '발신' ? 'bg-white text-slate-400' : 'bg-[#191919] text-cw'}`}>
                  {g.last.k === '부재중' ? '부재' : g.last.k === '발신' ? '발신' : '수신'}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-bold tabular-nums text-slate-100">{prettyPhone(g.n)}</p>
                  <p className="truncate text-[11px] text-slate-400">
                    {agoText(g.last.t)} · {g.calls.length}통{missed ? ` (부재 ${missed})` : ''}
                    {g.last.s ? ` · 문자 ${g.last.s.replace(/^제외: /, '안 보냄: ')}` : ''}
                  </p>
                </div>
                <button
                  onClick={async () => toast((await copyText(phoneDigits(g.n))) ? '번호를 복사했어요. 세컨폰에서 전화·문자하세요.' : '복사 실패')}
                  className="shrink-0 rounded-full bg-white px-3 py-2 text-[12px] font-bold text-slate-200 active:scale-95"
                >
                  번호 복사
                </button>
                {onAddDeal && g.last.k !== '발신' && (
                  <button onClick={() => onAddDeal(g.last)} className="shrink-0 rounded-full bg-[#191919] px-3 py-2 text-[12px] font-bold text-white active:scale-95">문의 등록</button>
                )}
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}

const DRAWER_APPS: { name: string; url: string; ic: string; d: string }[] = [
  { name: '📖 블로그 글 미리보기', url: './post.html', ic: '📖', d: '사진·영상까지 실제 글처럼 한 편씩' },
  { name: '🗓 비서실 하루 흐름', url: './routine.html', ic: '🗓', d: '시간표·블로그가 올라가는 순서·대표님 할 일 한눈에' },
  { name: '📝 발행 전 확인', url: './review.html', ic: '📝', d: '블로그 3곳 발행 대기 글 미리보기(번호로 수정 지시)' },
  { name: '부속실·건강', url: './?action=health', ic: '💊', d: '약 체크·걸음·혈압·한마디' },
  { name: '살림 블로그 글', url: './homepan.html', ic: '🏠', d: '홈판용 살림 글·그림 복사(월·수·금)' },
  { name: '전략기획실', url: './office.html', ic: '🏛️', d: '비서실 지시·비서실장 대화' },
  { name: '현장홍보', url: 'https://linkclean-promo.han0829.workers.dev/', ic: '📸', d: '현장 사진 맡기기 → 6곳 홍보' },
  { name: '세무장부', url: 'https://linkcleaning.github.io/ledger/', ic: '📒', d: '매출·매입·홈택스 요약' },
  { name: '순위노트', url: 'https://linkcleaning.github.io/rank/', ic: '📍', d: '플레이스 순위·정비안' },
  { name: '간이영수증·견적서', url: 'https://linkcleaning.github.io/receipt/', ic: '🧾', d: '견적서·영수증 카톡 전송' },
  { name: '후기부스터', url: 'https://linkcleaning.github.io/review/', ic: '⭐', d: '후기 요청·관리' },
  { name: '콜백문자', url: 'https://linkcleaning.github.io/callback-app/', ic: '💬', d: '통화 후 문자 설정' },
  { name: '통합 현장관리', url: 'https://linkcleaning.github.io/field/', ic: '🗓️', d: '별장·건물 일정·리포트' },
  { name: '모바일 명함', url: 'https://linkcleaning.github.io/card/', ic: '🪪', d: '링크클린 명함 페이지' },
  { name: '인스타 영업 비서', url: 'https://linkcleaning.github.io/insta/', ic: '📈', d: '잠재 고객·영업장부' },
  { name: '홈페이지', url: 'https://www.linkclean.co.kr/', ic: '🏠', d: 'linkclean.co.kr' },
  { name: '앱 현황판', url: 'https://linkcleaning.github.io/apps/', ic: '🧩', d: '만든 앱 전체' },
];

interface AppCareItem { app: string; what: string; kind?: string; url?: string }
interface AppCareData { date?: string; summary?: string; fixed?: AppCareItem[]; added?: AppCareItem[]; proposals?: AppCareItem[]; checked?: number; history?: { date: string; summary: string }[] }

function AppCareCard() {
  const [d, setD] = useState<AppCareData | null>(null);
  useEffect(() => {
    fetchAgentJson<AppCareData>('appcare.json').then((x) => setD(x));
  }, []);
  const row = (it: AppCareItem, i: number, mark: string) => (
    <li key={i} className="rounded-xl bg-[#F2F3F5] p-2.5 text-[13px] leading-snug">
      <b className="text-slate-100">{mark} {it.app}</b>
      <span className="text-slate-300"> — {it.what}</span>
    </li>
  );
  return (
    <section className={card}>
      <SectionTitle icon={Wrench} title="앱 정비 기록" right={d?.date ? <span className="text-[11px] text-slate-400">{Number(d.date.slice(5, 7))}/{Number(d.date.slice(8))} 점검</span> : undefined} />
      {!d ? (
        <p className="text-sm leading-relaxed text-slate-400">전략수석실 앱정비비서관이 매주 목요일 오후에 링크클린 앱들을 열어 보고, 고칠 건 고치고 필요한 건 추가해요. 첫 점검이 끝나면 여기에 기록돼요.</p>
      ) : (
        <div className="space-y-2">
          {d.summary && <p className="text-sm font-semibold leading-snug text-slate-100">{d.summary}</p>}
          <ul className="space-y-1.5">
            {(d.fixed || []).map((it, i) => row(it, i, '🔧'))}
            {(d.added || []).map((it, i) => row(it, i, '✨'))}
          </ul>
          {(d.proposals || []).length > 0 && (
            <>
              <p className="pt-1 text-[12px] font-extrabold text-slate-400">대표님 승인이 필요한 제안 (전략기획실에 "제안 n번 해줘"라고 하시면 돼요)</p>
              <ul className="space-y-1.5">{(d.proposals || []).map((it, i) => row(it, i, `${i + 1}.`))}</ul>
            </>
          )}
        </div>
      )}
    </section>
  );
}

/* =========================================================
 *  부속실 · 대표님 건강 챙기기 (약 체크 + 아이폰 건강 기록 + 한마디)
 *  건강 정보는 공개 저장소에 쓰지 않고, 비밀번호가 걸린 허브(/api/hub/health)에만 저장
 * ========================================================= */
interface HealthDay { steps?: number; bpSys?: number; bpDia?: number; hr?: number; sleepH?: number; weight?: number; exerciseMin?: number; med?: Record<string, string | null>; at?: string }
interface HealthData { days?: Record<string, HealthDay>; medPlan?: string[]; updatedAt?: string }
const MED_SLOTS = ['아침', '점심', '저녁'];
const nowHM = () => { const k = new Date(Date.now() + 9 * 3600e3); return k.toISOString().slice(11, 16); };

function healthAdvice(today: string, days: Record<string, HealthDay>, plan: string[]): string[] {
  const out: string[] = [];
  const d = (n: number) => days[addDays(today, n)] || {};
  const t = d(0), y = d(-1);
  const h = new Date(Date.now() + 9 * 3600e3).getUTCHours();
  const missed = plan.filter((s) => !(t.med && t.med[s]) && ((s === '아침' && h >= 11) || (s === '점심' && h >= 15) || (s === '저녁' && h >= 22)));
  if (missed.length) out.push(`💊 오늘 ${missed.join('·')} 약 체크가 아직 없어요. 드셨으면 위에서 눌러 주세요.`);
  // 걸음: 최근 7일 평균과 비교
  const last7 = [-1, -2, -3, -4, -5, -6, -7].map((n) => d(n).steps).filter((v): v is number => typeof v === 'number');
  if (typeof y.steps === 'number') {
    const avg = last7.length ? Math.round(last7.reduce((a, b) => a + b, 0) / last7.length) : 0;
    const low3 = [-1, -2, -3].every((n) => typeof d(n).steps === 'number' && (d(n).steps as number) < 5000);
    if (low3) out.push(`🚶 사흘째 5,000걸음이 안 돼요(어제 ${y.steps.toLocaleString()}걸음). 운동이 필요해요 — 오늘은 점심이나 저녁에 20~30분만 걸어 보세요.`);
    else if (y.steps < 5000) out.push(`🚶 어제는 ${y.steps.toLocaleString()}걸음이었어요. 오늘 현장 끝나고 10분만 더 걸어 볼까요?`);
    else if (avg && y.steps >= avg * 1.2) out.push(`👏 어제 ${y.steps.toLocaleString()}걸음 — 최근 평균보다 많이 걸으셨어요.`);
  }
  // 혈압: 가정혈압 기준 135/85 (대한고혈압학회 가정혈압 고혈압 기준)
  const bps = [0, -1, -2, -3, -4, -5, -6].map((n) => d(n)).filter((x) => typeof x.bpSys === 'number' && typeof x.bpDia === 'number');
  if (bps.length) {
    const hi = bps.filter((x) => (x.bpSys as number) >= 135 || (x.bpDia as number) >= 85).length;
    const last = bps[0];
    if (hi >= 3) out.push(`🩺 최근 혈압이 가정혈압 기준(135/85)보다 높은 날이 ${hi}번이에요(최근 ${last.bpSys}/${last.bpDia}). 병원 갈 때 이 기록을 보여 드리고 상담받아 보세요.`);
    else if (hi >= 1) out.push(`🩺 최근 혈압 ${last.bpSys}/${last.bpDia}. 높은 날이 한 번 있었어요 — 아침에 앉아서 5분 쉰 뒤 재 보시면 더 정확해요.`);
    else out.push(`🩺 최근 혈압 ${last.bpSys}/${last.bpDia} — 안정적이에요.`);
  }
  if (typeof y.sleepH === 'number' && y.sleepH < 6) out.push(`😴 어젯밤 ${y.sleepH}시간 주무셨어요. 오늘은 무리한 현장 일정은 피하시고 일찍 쉬세요.`);
  const anyRec = Object.values(days).some((x) => x && (x.steps || x.bpSys || x.sleepH));
  if (!out.length) out.push(anyRec ? '아이폰 연결은 잘 됐어요 ✓ 매일 밤 11시 50분에 그날 걸음이 들어오고, 다음 날부터 어제와 비교해 한마디 드릴게요.' : '아직 건강 기록이 없어요. 아래 "아이폰 건강 앱 연결"을 한 번 해 두시면 매일 밤 자동으로 들어와요.');
  return out;
}

function HealthTab({ today, hubPin, toast, onOpenSettings, onBack }: { today: string; hubPin: string; toast: (s: string) => void; onOpenSettings: () => void; onBack: () => void }) {
  const [data, setData] = useState<HealthData | null>(null);
  const [err, setErr] = useState('');
  const [plan, setPlan] = useLocal<string[]>('medPlan', ['아침']);
  const [local, setLocal] = useLocal<{ date: string; med: Record<string, string> }>('medDay', { date: today, med: {} });
  const [showGuide, setShowGuide] = useState(false);
  const url = `${HUB_BASE}/health`;
  const load = useCallback(async () => {
    if (!hubPin) return;
    try {
      const r = await fetch(`${url}?t=${Date.now()}`, { headers: { 'X-Hub-Pin': hubPin }, cache: 'no-store' });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || r.status);
      setData(j); setErr('');
      if (Array.isArray(j.medPlan) && j.medPlan.length) setPlan(j.medPlan);
    } catch (e) { setErr(String((e as Error).message || e)); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hubPin]);
  useEffect(() => { load(); }, [load]);
  const send = async (body: object) => {
    if (!hubPin) return;
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Hub-Pin': hubPin }, body: JSON.stringify(body) });
      if (r.ok) load();
    } catch { /* 오프라인이면 폰에만 남음 */ }
  };
  const todayMed = { ...(local.date === today ? local.med : {}), ...Object.fromEntries(Object.entries(data?.days?.[today]?.med || {}).filter(([, v]) => v)) } as Record<string, string>;
  const check = (slot: string) => {
    const on = !todayMed[slot];
    const v = on ? nowHM() : '';
    setLocal({ date: today, med: { ...(local.date === today ? local.med : {}), [slot]: v } });
    if (data?.days?.[today]?.med) data.days[today].med![slot] = on ? v : null;
    send({ date: today, med: { [slot]: on ? v : '' }, medPlan: plan });
    toast(on ? `💊 ${slot} 약 — 체크했어요 (${v})` : `${slot} 약 체크를 취소했어요`);
  };
  // 시리 '약 먹었어' 로 들어온 경우
  useEffect(() => {
    let want = '';
    try { want = sessionStorage.getItem('medNow') ?? ''; sessionStorage.removeItem('medNow'); } catch { /* */ }
    if (want === '') return;
    const h = new Date(Date.now() + 9 * 3600e3).getUTCHours();
    const slot = MED_SLOTS.includes(want) ? want : plan.find((s) => !todayMed[s]) || (h < 11 ? '아침' : h < 16 ? '점심' : '저녁');
    if (!todayMed[slot]) check(slot);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const togglePlan = (s: string) => {
    const next = plan.includes(s) ? plan.filter((x) => x !== s) : MED_SLOTS.filter((x) => plan.includes(x) || x === s);
    if (!next.length) return;
    setPlan(next);
    send({ date: today, medPlan: next });
  };
  const days = data?.days || {};
  const advice = healthAdvice(today, days, plan);
  const rows = [0, -1, -2, -3, -4, -5, -6].map((n) => ({ date: addDays(today, n), d: days[addDays(today, n)] || {} }));
  const hasRecord = Object.values(days).some((d) => d && (d.steps || d.bpSys || d.sleepH || d.weight));
  const btn = 'flex-1 rounded-2xl py-4 text-[17px] font-extrabold active:scale-95';
  return (
    <div className="space-y-3">
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm font-bold text-amber-200">‹ 브리핑으로 돌아가기</button>
      <section className={card}>
        <p className="text-[12px] font-bold text-slate-400">부속실 · 대표님 건강 챙기기</p>
        <h2 className="mt-0.5 text-[20px] font-extrabold">💊 오늘 약</h2>
        <div className="mt-3 flex gap-2">
          {plan.map((s) => (
            <button key={s} onClick={() => check(s)} className={`${btn} ${todayMed[s] ? 'bg-emerald-400/15 text-emerald-200' : 'bg-cw text-[#191919]'}`}>
              {todayMed[s] ? `✓ ${s} ${todayMed[s]}` : `${s} 약 먹었어요`}
            </button>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-[12px] text-slate-400">
          <span>먹는 때:</span>
          {MED_SLOTS.map((s) => (
            <button key={s} onClick={() => togglePlan(s)} className={`rounded-full px-2.5 py-1 font-bold ${plan.includes(s) ? 'bg-[#191919] text-white' : 'bg-[#F2F3F5] text-slate-400'}`}>{s}</button>
          ))}
        </div>
        <p className="mt-2 text-[12px] leading-snug text-slate-400">저녁 약을 드시게 되면 '저녁'을 눌러 켜 두세요. 체크하면 비서실(Claude)도 알 수 있게 저장돼요. 시리로 "약 먹었어"라고 해도 체크돼요.</p>
      </section>

      <section className={card}>
        <h2 className="text-[18px] font-extrabold">🧑‍⚕️ 부속실 한마디</h2>
        <ul className="mt-2 space-y-2">
          {advice.map((a, i) => <li key={i} className="rounded-xl bg-[#F2F3F5] p-3 text-[14px] leading-relaxed text-slate-200">{a}</li>)}
        </ul>
        <p className="mt-2 text-[11px] text-slate-500">건강 기록을 보고 드리는 생활 안내예요. 진단이 아니니, 걱정되는 수치가 이어지면 병원에서 상담받으세요.</p>
      </section>

      <section className={card}>
        <h2 className="text-[18px] font-extrabold">📈 최근 7일</h2>
        {!hubPin ? (
          <button onClick={onOpenSettings} className="mt-2 text-[14px] font-bold text-[#1A73E8]">설정에서 허브 비밀번호를 넣어 주세요 ›</button>
        ) : err ? (
          <p className="mt-2 text-[13px] text-rose-300">불러오지 못했어요 ({err})</p>
        ) : !hasRecord ? (
          <p className="mt-2 text-[13px] text-slate-400">아직 아이폰 건강 기록이 안 들어왔어요.</p>
        ) : (
          <table className="mt-2 w-full text-[13px]">
            <thead><tr className="text-left text-[11px] text-slate-400"><th className="py-1">날짜</th><th>걸음</th><th>혈압</th><th>수면</th><th>약</th></tr></thead>
            <tbody>
              {rows.map(({ date, d }) => (
                <tr key={date} className="border-t border-slate-700/30">
                  <td className="py-1.5 text-slate-400">{date.slice(5).replace('-', '/')}</td>
                  <td>{d.steps ? d.steps.toLocaleString() : '-'}</td>
                  <td className={d.bpSys && (d.bpSys >= 135 || (d.bpDia ?? 0) >= 85) ? 'font-bold text-rose-300' : ''}>{d.bpSys ? `${d.bpSys}/${d.bpDia ?? '-'}` : '-'}</td>
                  <td>{d.sleepH ? `${d.sleepH}h` : '-'}</td>
                  <td>{d.med ? Object.entries(d.med).filter(([, v]) => v).map(([k]) => k[0]).join('·') || '-' : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {!hasRecord && <section className={card}>
        <button onClick={() => setShowGuide(!showGuide)} className="flex w-full items-center justify-between text-left">
          <h2 className="text-[16px] font-extrabold">📲 아이폰 건강 앱 연결 (한 번만)</h2>
          <span className="text-[13px] text-slate-400">{showGuide ? '접기' : '펼치기'}</span>
        </button>
        {showGuide && (
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[13px] leading-relaxed text-slate-300">
            <li>아이폰 <b>단축어</b> 앱 → 오른쪽 위 <b>+</b> → 이름 "건강 보내기".</li>
            <li><b>건강 샘플 찾기</b> 추가 → 유형 <b>걸음</b>, 시작일 <b>어제</b>, 그룹화 <b>일</b> → 다음에 <b>통계 계산</b>(합계)을 붙여 "걸음"으로.</li>
            <li>같은 방법으로 <b>혈압 수축기</b>·<b>혈압 이완기</b>(최근 1개), <b>수면 분석</b>(어젯밤 합계, 시간), 필요하면 <b>체중</b>.</li>
            <li><b>URL의 콘텐츠 가져오기</b> 추가 → 주소 <span className="font-mono text-[12px]">{HUB_BASE}/health</span> · 방법 <b>POST</b> · 헤더 <b>X-Hub-Pin</b> = 허브 비밀번호 · 본문 <b>JSON</b>: steps, bpSys, bpDia, sleepH, weight 에 위 값을 넣기.</li>
            <li>단축어 앱 아래 <b>자동화</b> → <b>특정 시간</b> 매일 오전 6:50 → "건강 보내기" 실행 → <b>즉시 실행</b> 켜기.</li>
            <li>처음 실행할 때 건강 데이터 접근 허용을 묻으면 <b>허용</b>.</li>
          </ol>
        )}
        <p className="mt-2 text-[11px] text-slate-500">건강 기록은 공개 저장소가 아니라 비밀번호가 걸린 링크 허브에만 저장돼요. 어려우시면 돌아오셔서 같이 만들어요.</p>
      </section>}
    </div>
  );
}

function DrawerTab({ today }: { today: string }) {
  const [reports, setReports] = useState<{ date: string; d: AgentDaily }[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      const out: { date: string; d: AgentDaily }[] = [];
      for (let i = 0; i < 7; i++) {
        const dt = addDays(today, -i);
        const d = await fetchAgentJson<AgentDaily>(`archive/${dt}.json`);
        if (d && d.headline) out.push({ date: dt, d });
      }
      if (alive) setReports(out);
    })();
    return () => { alive = false; };
  }, [today]);
  return (
    <div className="space-y-3">
      <section className={card}>
        <SectionTitle icon={LayoutGrid} title="서랍 · 링크클린 앱" />
        <div className="grid grid-cols-3 gap-2">
          {DRAWER_APPS.map((a) => (
            <a key={a.name} href={a.url} target={a.url.includes('claude.ai') ? '_blank' : undefined} rel="noreferrer" className="flex flex-col items-center gap-1 rounded-2xl bg-[#F2F3F5] px-1 py-3 text-center active:scale-95">
              <span className="text-[26px] leading-none">{a.ic}</span>
              <span className="text-[12px] font-extrabold leading-tight text-slate-100">{a.name}</span>
              <span className="line-clamp-2 text-[10px] leading-tight text-slate-500">{a.d}</span>
            </a>
          ))}
        </div>
      </section>
      <AppCareCard />
      <section className={card}>
        <SectionTitle icon={Newspaper} title="보고함 · 최근 7일" />
        {reports === null ? (
          <p className="text-sm text-slate-400">불러오는 중…</p>
        ) : reports.length === 0 ? (
          <p className="text-sm text-slate-400">아직 쌓인 보고가 없어요. 매일 아침 보고가 여기에 모여요.</p>
        ) : (
          <ul className="space-y-2">
            {reports.map(({ date, d }) => (
              <li key={date}>
                <button onClick={() => setOpen(open === date ? null : date)} className="w-full rounded-2xl bg-[#F2F3F5] p-3 text-left">
                  <p className="text-[11px] font-extrabold text-slate-400">
                    {Number(date.slice(5, 7))}/{Number(date.slice(8))} ({'일월화수목금토'[new Date(date + 'T00:00:00').getDay()]})
                  </p>
                  <p className={`mt-0.5 text-sm leading-snug text-slate-100 ${open === date ? '' : 'line-clamp-2'}`}>{d.headline}</p>
                  {open === date && (
                    <div className="mt-2 space-y-1 text-[12px] text-slate-300">
                      {d.blog && <p>✍️ 블로그: {d.blog.title}</p>}
                      {d.threads && <p className="line-clamp-2">🧵 스레드: {d.threads.text}</p>}
                      {(d.golden || []).length > 0 && <p>🔑 키워드: {(d.golden || []).map((g) => g.kw).join(', ')}</p>}
                      {(d.issues || []).map((it, i) => (
                        <p key={i}>📰 {it.title}</p>
                      ))}
                    </div>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

interface DayReport { date?: string; at?: string; headline?: string; done?: string[]; tomorrow?: string[]; approvals?: string[] }

/* =========================================================
 *  🔔 알림함 · 📣 오늘 나간 홍보 (대표님 11/19: "여기서 모든 정보·회사 홍보·소식 알림을")
 * ========================================================= */
const goCard = (id: string) => { try { window.dispatchEvent(new CustomEvent('opensec', { detail: id })); } catch { /* 무시 */ } setTimeout(() => { const e = document.getElementById(id); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); };
/* 12/14 대표님: 현장에서 한 손으로 — 원터치 문자 복사 · 네이버 바로가기 · 지난 기록 접기 */
const QT_KEY = 'sec_quick_texts_v1';
interface QuickText { id: string; title: string; text: string; alts?: { label: string; text: string }[] }
const QT_DEFAULT: QuickText[] = [
  {
    id: 'review', title: '⭐ 링크클린 리뷰 부탁 문자', text: '',
    alts: [
      { label: '제주시점', text: '안녕하세요, 링크클린입니다.\n오늘 청소 맡겨 주셔서 감사합니다.\n혹시 마음에 안 드시는 곳이 있으면 이 번호로 편하게 말씀해 주세요. 바로 다시 봐 드리겠습니다.\n괜찮으셨다면 네이버에 짧은 후기 한 줄 남겨 주시면 큰 힘이 됩니다.\n▶ https://m.place.naver.com/place/1564342189/review/visitor\n링크클린 064-763-4545' },
      { label: '서귀포점', text: '안녕하세요, 링크클린입니다.\n오늘 청소 맡겨 주셔서 감사합니다.\n혹시 마음에 안 드시는 곳이 있으면 이 번호로 편하게 말씀해 주세요. 바로 다시 봐 드리겠습니다.\n괜찮으셨다면 네이버에 짧은 후기 한 줄 남겨 주시면 큰 힘이 됩니다.\n▶ https://m.place.naver.com/place/37742213/review/visitor\n링크클린 064-763-4545' },
    ],
  },
  { id: 'ek', title: '🏢 이케이클린 기관·상가 상담 안내', text: '안녕하세요, 이케이클린입니다.\n문의 주셔서 감사합니다.\n저희는 여성기업으로, 관공서·상가·사무실 정기 청소와 준공·입주 청소를 하고 있습니다.\n현장 위치와 면적(평수), 원하시는 청소 범위와 날짜를 알려 주시면 견적을 정리해 보내 드리겠습니다.\n여성기업 확인서와 사업자등록증 등 필요한 서류는 말씀해 주시면 바로 보내 드립니다.\n이케이클린 050-6744-1126' },
  { id: 'biz', title: '🧾 사업자 정보·입금 계좌', text: '링크클린 사업자 정보 안내드립니다.\n상호: 링크클린\n사업자등록번호: 687-54-00154\n입금 계좌: (은행) (계좌번호) (예금주)\n입금 후 문자 주시면 확인해 드리겠습니다.\n링크클린 064-763-4545' },
];
function QuickTextsCard({ toast }: { toast: (m: string) => void }) {
  const [saved, setSaved] = useState<Record<string, string>>(() => { try { return JSON.parse(localStorage.getItem(QT_KEY) || '{}') || {}; } catch { return {}; } });
  const [alt, setAlt] = useState<Record<string, number>>({});
  const [edit, setEdit] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const keyOf = (q: QuickText) => (q.alts ? `${q.id}:${alt[q.id] ?? 0}` : q.id);
  const textOf = (q: QuickText) => saved[keyOf(q)] ?? (q.alts ? q.alts[alt[q.id] ?? 0].text : q.text);
  const store = (k: string, v: string | null) => {
    const n = { ...saved }; if (v == null) delete n[k]; else n[k] = v;
    setSaved(n); try { localStorage.setItem(QT_KEY, JSON.stringify(n)); } catch { /* 저장 실패해도 화면은 유지 */ }
  };
  return (
    <section className={card}>
      <SectionTitle icon={Copy} title="📋 원터치 문자 복사" />
      <div className="space-y-3">
        {QT_DEFAULT.map((q) => {
          const k = keyOf(q); const t = textOf(q); const blank = /\((은행|계좌번호|예금주)\)/.test(t);
          return (
            <div key={q.id} className="rounded-2xl bg-[#F2F3F5] p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[14px] font-extrabold">{q.title}</p>
                <button onClick={() => { setEdit(edit === k ? null : k); setDraft(t); }} className="shrink-0 whitespace-nowrap text-[12px] font-bold text-slate-400">{edit === k ? '닫기' : '✏️ 고치기'}</button>
              </div>
              {q.alts && (
                <div className="mt-2 flex gap-1.5">
                  {q.alts.map((a, i) => (
                    <button key={i} onClick={() => { setAlt({ ...alt, [q.id]: i }); setEdit(null); }} className={`rounded-full px-3 py-1 text-[12px] font-bold ${(alt[q.id] ?? 0) === i ? 'bg-[#191919] text-white' : 'bg-white text-slate-400'}`}>{a.label}</button>
                  ))}
                </div>
              )}
              {edit === k ? (
                <>
                  <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={7} className="mt-2 w-full rounded-xl border border-[#E9EAEE] bg-white p-2 text-[13px] leading-snug" />
                  <div className="mt-2 flex gap-2">
                    <button onClick={() => { store(k, draft); setEdit(null); toast('이 폰에 저장했어요'); }} className="flex-1 rounded-xl bg-[#191919] py-2 text-[13px] font-extrabold text-white">저장</button>
                    <button onClick={() => { store(k, null); setEdit(null); toast('기본 문구로 되돌렸어요'); }} className="rounded-xl bg-white px-3 py-2 text-[13px] font-bold text-slate-400">처음 문구로</button>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">고친 문구는 이 폰에만 저장돼요(인터넷에 올라가지 않음).</p>
                </>
              ) : (
                <>
                  <p className="mt-2 line-clamp-3 whitespace-pre-line text-[12px] leading-snug text-[#45474D]">{t}</p>
                  {blank && <p className="mt-1 text-[11px] font-bold text-[#B54708]">계좌는 '✏️ 고치기'에서 한 번만 넣어 주세요. 이 폰에만 저장돼요.</p>}
                  <button onClick={async () => { if (await copyText(t)) toast('복사했어요 — 문자에 붙여넣기 하세요'); else toast('복사가 안 됐어요. 길게 눌러 복사해 주세요'); }} className="mt-2 w-full rounded-xl bg-[#191919] py-2.5 text-[14px] font-extrabold text-cw active:scale-[0.98]">복사</button>
                </>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
function NaverJump({ blog = true, place = true }: { blog?: boolean; place?: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {blog && <a href="https://m.blog.naver.com/" target="_blank" rel="noreferrer" className={`${place ? '' : 'col-span-2 '}rounded-xl bg-[#03C75A] py-2.5 text-center text-[13px] font-extrabold text-white active:scale-[0.98]`}>📝 네이버 블로그 열기</a>}
      {place && <a href="https://new.smartplace.naver.com/" target="_blank" rel="noreferrer" className={`${blog ? '' : 'col-span-2 '}rounded-xl bg-[#191919] py-2.5 text-center text-[13px] font-extrabold text-white active:scale-[0.98]`}>📍 스마트플레이스 관리 열기</a>}
    </div>
  );
}
/* ✈️ 항공권 지켜보기 — 대표님 12/15 "비서진에 계속 올려줘 볼 수 있게" (flight.json, 화·금 06:43 갱신) */
interface FlightData { route?: string; updatedAt?: string; change?: string; good?: boolean;
  best?: { price?: number; total2?: number; dates?: string; stay?: string; airline?: string; direct?: boolean; site?: string; url?: string; times?: string };
  months?: { m: string; price?: number; site?: string }[]; events?: { name: string; until?: string; what?: string; url?: string; new?: boolean }[] }
function FlightCard() {
  const [f, setF] = useState<FlightData | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => { fetchAgentJson<FlightData>('flight.json').then((x) => setF(x)); }, []);
  if (!f || !f.best) return null;
  const won = (n?: number) => (n ? `${Math.round(n / 1000) / 10}만` : '-');
  return (
    <section className={card}>
      <button onClick={() => setOpen(!open)} className="w-full text-left">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[15px] font-extrabold">✈️ {f.route || '항공권'} · 1월</p>
          <span className="shrink-0 text-[11px] font-bold text-slate-400">{(f.updatedAt || '').slice(5)} 확인 {open ? '▲' : '▼'}</span>
        </div>
        <p className="mt-1 text-[13px] text-[#45474D]">최저 <b className="text-[18px] font-black text-[#191919]">{won(f.best.price)}</b> /1인 · {f.best.dates} {f.best.stay} · {f.best.airline}{f.best.direct ? ' 직항' : ''}{f.change ? <span className="ml-1 text-[11px] font-bold text-[#B54708]">{f.change}</span> : null}</p>
      </button>
      {open && (
        <div className="mt-2 space-y-1.5 text-[12px] leading-snug text-[#45474D]">
          {(f.months || []).map((m, i) => <p key={i}>· <b>{m.m}</b> {won(m.price)} — {m.site}</p>)}
          {f.best.times ? <p className="text-slate-400">시간: {f.best.times}</p> : null}
          {(f.events || []).slice(0, 3).map((e, i) => <p key={i}>🎁 <b>{e.name}</b>{e.until ? ` (~${e.until.slice(5)})` : ''} — {e.what}</p>)}
          {f.best.url ? <a href={f.best.url} target="_blank" rel="noreferrer" className="mt-1 block rounded-xl bg-[#F2F3F5] py-2 text-center text-[13px] font-extrabold">{f.best.site || '가격'} 보러 가기</a> : null}
          <p className="text-[11px] text-slate-400">화·금 아침 자동 확인 · 예약·결제는 하지 않아요</p>
        </div>
      )}
    </section>
  );
}
function ArchiveBox({ today }: { today: string }) {
  const [open, setOpen] = useState(false);
  const [c, setC] = useState<CarryData | null>(null);
  useEffect(() => { if (open && !c) fetchAgentJson<CarryData>('carry.json').then((x) => setC(x)); }, [open, c]);
  const items = c?.items || [];
  const paused = items.filter((x) => (x.state as string) === 'paused');
  const done = items.filter((x) => x.state === 'done');
  return (
    <div className="space-y-3">
      <button onClick={() => setOpen(!open)} className="w-full rounded-[18px] border border-[#E9EAEE] bg-white py-3 text-[14px] font-extrabold text-[#45474D] active:scale-[0.99]">
        {open ? '▲ 지난 기록·보류함 접기' : '🗄 지난 기록·보류함 보기'}
      </button>
      {open && (
        <>
          {paused.length > 0 && (
            <section className={card}>
              <p className="text-[14px] font-extrabold">⏸ 12/31까지 멈춘 일 {paused.length}개</p>
              <ul className="mt-2 space-y-1.5 text-[12px] leading-snug text-[#45474D]">{paused.map((x, i) => <li key={i}>· <b>{x.title}</b>{x.why ? ` — ${x.why}` : ''}</li>)}</ul>
              <p className="mt-2 text-[11px] text-slate-400">1월 1일 아침 보고에서 다시 할지 여쭤요.</p>
            </section>
          )}
          {done.length > 0 && (
            <section className={card}>
              <p className="text-[14px] font-extrabold">✅ 처리 끝난 '못 한 일' {done.length}개</p>
              <ul className="mt-2 space-y-1.5 text-[12px] leading-snug text-[#45474D]">{done.map((x, i) => <li key={i}>· <b>{x.title}</b>{x.result ? ` — ${x.result}` : ''}</li>)}</ul>
            </section>
          )}
          <OrdersCard today={today} />
        </>
      )}
    </div>
  );
}
/* 12/21 대표님 "스크롤이 너무 길고 숨이 막힌다" — 브리핑 칸은 모두 제목 한 줄로 접어 두고, 누르면 펼침 */
function Section({ id, label, children, right }: { id: string; label: string; children: ReactNode; right?: ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const h = (e: Event) => { if ((e as CustomEvent).detail === id) setOpen(true); };
    window.addEventListener('opensec', h);
    return () => window.removeEventListener('opensec', h);
  }, [id]);
  return (
    <div id={id} className={'acc scroll-mt-3' + (open ? ' is-open' : '')}>
      <button className="acc-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="acc-t">{label}</span>
        {right && <span className="acc-r">{right}</span>}
        <ChevronDown className="acc-chev h-4 w-4" />
      </button>
      {open && <div className="acc-body space-y-4">{children}</div>}
    </div>
  );
}

/* 🚨 긴급 한 줄 (12/21): 못 한 일·사진함 연결 끊김만 빨간 한 줄 — 누르면 이유·조치 */
function UrgentLines({ status, today }: { status: AgentStatus | null; today: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const st = status?.date === today ? status.items || {} : {};
  /* 12/24 대표님: 긴급 배너엔 대표님이 직접 승인·눌러야 하는 것만 — 내부 환경 오류(클라우드 근무 등)는 내부 기록으로 */
  const rows = Object.entries(st).filter(([, v]) => v && v.done === false && /^\[긴급\]/.test(String(v.note || '')) && !/클라우드 근무/.test(String(v.note || '')));
  if (!rows.length) return null;
  return (
    <div className="urg">
      {rows.map(([k, v]) => {
        const t = /^\[긴급\]/.test(String(v.note || '')) ? String(v.note) : (SEC_LABEL[k] || k) + ' 못 함' + (v.note ? ' · ' + String(v.note) : '');
        const f = v.fix;
        return (
          <div key={k} className="urg-row">
            <button className="urg-line" onClick={() => setOpen(open === k ? null : k)}>
              <span className="urg-dot" /> <span className="urg-t">{t}</span> <ChevronDown className="h-4 w-4 shrink-0 opacity-60" />
            </button>
            {open === k && (
              <div className="urg-more">
                {f?.why && <p><b>왜</b> {f.why}</p>}
                {f?.act && <p><b>비서실</b> {f.act}</p>}
                {f?.you && f.you !== '없어요.' && <p><b>대표님</b> {f.you}</p>}
                {!f && v.detail && <p>{Array.isArray(v.detail) ? v.detail.join(' / ') : String(v.detail).slice(0, 200)}</p>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
const SEC_LABEL: Record<string, string> = {
  report: '아침 보고서', blog: '네이버 블로그 초안', threads: '아침 스레드', neighbors: '스레드 이웃 댓글', replies: '스레드 댓글 답글', tip: '청소팁 카드',
  placenews: '플레이스 소식', ekpromo: '이케이클린 글', evening: '저녁 6곳 홍보', salim: '살림기록소 게시', salimmorning: '살림기록소 아침 글', coupang: '살림기록소 글 준비',
  google: '구글 순위', bids: '입찰·공고', grants: '지원사업', keywords: '주간 키워드', rankmeeting: '순위 하락 회의', areapage: '홈페이지 동네 페이지', column: '홈페이지 칼럼', pblog: '개인 블로그', appcare: '앱 정비', dayreport: '저녁 보고', sidejobs: '부수입 리포트',
};
/* 대표님 11/21: "메인 위에 내가 승인할 칸을 만들어서 누르면 승인됨이 되면 — 보다가 있는 것도 몰랐어" */
/* 📖 블로그 글 미리보기 — 사진까지 실제 글처럼 (12/16 대표님 "비서실에서 보기 좋게") */
type BlogPv = { id: string; kind: 'linkclean' | 'ek' | 'salim'; title: string; cover: string; status: string; ai: 'ok' | 'skip' | 'none'; photos: number };
function BlogPreviewCard({ today }: { today: string }) {
  const [list, setList] = useState<BlogPv[] | null>(null);
  useEffect(() => {
    const J = (v: any) => { if (typeof v === 'string') { try { return JSON.parse(v); } catch (e) { return v; } } return v; };
    const U = (u: any) => { u = u && typeof u === 'object' ? u.url : u; if (!u) return ''; u = String(u); return u.replace(/^https:\/\/linkcleaning\.github\.io\/ai-secretary\//, './').replace(/^ai-secretary\//, './').replace(/^data\//, './data/'); };
    const cut = new Date(Date.now() + 9 * 3600e3 - 7 * 864e5).toISOString().slice(0, 10);
    Promise.all([
      fetch('./data/draft-queue.json?' + Date.now()).then((r) => r.json()).catch(() => ({})),
      fetch('./data/homepan.json?' + Date.now()).then((r) => r.json()).catch(() => ({})),
    ]).then(([dq, hp]: any[]) => {
      const out: BlogPv[] = [];
      for (const it of dq.items || []) {
        if (['dropped', 'failed', 'cancelled', 'published'].includes(it.status) || String(it.id).slice(0, 10) < cut) continue;
        const ph = J(it.photos) || []; const a = J(it.aiCheck);
        out.push({ id: it.id, kind: /ekclean/.test(it.blog || '') ? 'ek' : 'linkclean', title: it.title, cover: U(it.cover || ph[0]), status: it.status || '', ai: !a ? 'none' : a.skip ? 'skip' : 'ok', photos: ph.length });
      }
      for (const it of hp.items || []) {
        if (it.dropped === true || String(it.id).includes('sample') || String(it.id).slice(0, 10) < cut || it.status === 'published') continue;
        const ph = J(it.images) || []; const a = J(it.aiCheck);
        out.push({ id: it.id, kind: 'salim', title: it.title, cover: U(it.cover || ph[0]), status: it.status || '', ai: !a ? 'none' : a.skip ? 'skip' : 'ok', photos: ph.length });
      }
      out.sort((a, b) => String(b.id).localeCompare(String(a.id)));
      setList(out);
    });
  }, [today]);
  if (!list || !list.length) return null;
  const B = { linkclean: { n: '링크클린', c: '#FF6A00' }, ek: { n: '이케이클린', c: '#D77C67' }, salim: { n: '살림기록소', c: '#1F9D55' } } as const;
  const st = (s: string) => (s === 'saved' ? ['네이버 임시저장됨', 'ok'] : s === 'pending' ? ['네이버 대기', 'wait'] : [s || '초안', '']);
  return (
    <section className={card}>
      <SectionTitle icon={ClipboardList} title="📖 이번 주 블로그 글" right={<a href="./post.html" className="bpv-all">전체 보기 ›</a>} />
      <p className="bpv-lead">사진을 누르면 실제 블로그처럼 사진·영상·키워드·AI 친구 점검까지 한 번에 보여요. <a href="./routine.html" className="bpv-all">🗓 비서실 하루 흐름 ›</a></p>
      <div className="bpv-row">
        {list.map((x) => { const [sl, sc] = st(x.status); return (
          <a key={x.id} href={'./post.html?id=' + encodeURIComponent(x.id)} className="bpv-tile">
            <div className="bpv-im" style={{ backgroundImage: x.cover ? `url('${x.cover}')` : undefined }} />
            <div className="bpv-tx">
              <p className="bpv-who" style={{ color: B[x.kind].c }}>{B[x.kind].n} · {Number(x.id.slice(5, 7))}/{Number(x.id.slice(8, 10))} · 사진 {x.photos}장</p>
              <p className="bpv-t">{x.title}</p>
              <p className="bpv-chips"><span className={sc}>{sl}</span><span className={x.ai === 'ok' ? 'ok' : 'no'}>{x.ai === 'ok' ? 'AI 친구 점검 완료' : 'AI 친구 점검 못 함'}</span></p>
            </div>
          </a>
        ); })}
      </div>
    </section>
  );
}

function ApproveTopCard({ placeNews, ek, today, hubPin, toast }: { placeNews: PlaceNewsData | null; ek: EkData | null; today: string; hubPin: string; toast: (m: string) => void }) {
  const recent = (d?: string) => !!d && d <= today && daysBetween(d, today) <= 3;
  const rows: { id: string; place: 'jeju' | 'seogwipo' | 'ek'; label: string; title: string; body: string; photos: string[]; date: string }[] = [];
  const pn = placeNews?.items?.[0];
  if (pn && recent(pn.date)) rows.push({ id: `pn-${pn.date}-${pn.place || 'jeju'}`, place: pn.place === 'seogwipo' ? 'seogwipo' : 'jeju', label: pn.place === 'seogwipo' ? '🧹 링크클린 · 서귀포점' : '🧹 링크클린 · 제주시점', title: pn.title, body: pn.body, photos: Array.isArray(pn.photos) ? pn.photos : [], date: pn.date });
  if (ek?.place && recent(ek.date)) rows.push({ id: `ek-${ek.date}`, place: 'ek', label: '🌿 이케이클린', title: ek.place.title, body: ek.place.body, photos: [], date: ek.date });
  if (!rows.length) return null;
  return (
    <section className={`${card} border-cw/60`}>
      <SectionTitle icon={ClipboardList} title="✅ 대표님 승인 칸" right={<span className="text-[11px] font-bold text-slate-400">{rows.length}건</span>} />
      <p className="mb-2 text-[12px] leading-snug text-slate-400">누르면 <b className="text-slate-200">승인됨</b>으로 바뀌고, 다음 날 아침 8시에 어사이드가 그 플레이스에 올려요.</p>
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.id} className="rounded-2xl bg-[#F2F3F5] p-3">
            <p className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="rounded-full bg-[#191919] px-2.5 py-0.5 font-extrabold text-cw">📍 {r.label}</span>
              <span className="text-slate-400">{Number(r.date.slice(5, 7))}/{Number(r.date.slice(8))} 준비 · 플레이스 소식</span>
            </p>
            <p className="mt-1.5 text-[14px] font-bold leading-snug text-slate-50">{r.title}</p>
            <button onClick={() => goCard(r.place === 'ek' ? 'sec-naver' : 'sec-naver')} className="mt-0.5 text-[12px] font-bold text-slate-400 underline">글 내용 보기 ›</button>
            <PlaceApprove id={r.id} place={r.place} title={r.title} body={r.body} photos={r.photos} hubPin={hubPin} toast={toast} />
          </li>
        ))}
      </ul>
      <div className="mt-3"><NaverJump blog={false} /></div>
    </section>
  );
}

function InboxCard({ status, bids, grants, dayRep, agent, placeNews, ek, today }: {
  status: AgentStatus | null; bids: BidsData | null; grants: BidsData | null; dayRep: DayReport | null; agent: AgentDaily | null; placeNews: PlaceNewsData | null; ek: EkData | null; today: string;
}) {
  const rows: { icon: string; text: string; sub?: string; go: string; hot?: boolean }[] = [];
  const st = status?.date === today ? status.items || {} : {};
  void st;
  const naver: string[] = [];
  if (agent?.date === today && agent.blog?.title) naver.push('블로그 초안');
  const pn = placeNews?.items?.[0]; if (pn && pn.date === today) naver.push('플레이스 소식');
  if (ek?.date === today && (ek.blog || ek.place)) naver.push('이케이클린 블로그·소식');
  if (naver.length) rows.push({ icon: '📲', text: '네이버에 올릴 것 ' + naver.length + '개', sub: naver.join(' · '), go: 'sec-naver' });
  const ap = dayRep?.date === today ? dayRep.approvals || [] : [];
  void ap;
  const nb = (bids?.items || []).filter((b) => b.new && (!b.deadline || b.deadline >= today));
  if (nb.length) rows.push({ icon: '📋', text: '새 입찰·공고 ' + nb.length + '건', sub: nb[0].title, go: 'sec-money' });
  (grants?.items || []).filter((g) => g.deadline && /^\d{4}-/.test(g.deadline) && g.deadline >= today && daysBetween(today, g.deadline) <= 14).slice(0, 2)
    .forEach((g) => rows.push({ icon: '💰', text: '지원사업 마감 D-' + daysBetween(today, g.deadline!), sub: g.title, go: 'sec-money', hot: true }));
  const ng = (grants?.items || []).filter((g) => g.new);
  if (ng.length) rows.push({ icon: '💰', text: '새 지원사업 ' + ng.length + '건', sub: ng[0].title, go: 'sec-money' });
  (bids?.items || []).filter((b) => b.deadline && /^\d{4}-/.test(b.deadline) && b.deadline >= today && daysBetween(today, b.deadline) <= 7).slice(0, 2)
    .forEach((b) => rows.push({ icon: '⏰', text: '공고 마감 D-' + daysBetween(today, b.deadline!), sub: b.title, go: 'sec-money', hot: true }));
  return (
    <section className={`${card} border-cw/40`}>
      <SectionTitle icon={ClipboardList} title="🔔 오늘 알림" />
      {rows.length === 0 ? (
        <p className="text-sm text-slate-400">새 알림이 없어요. 비서실이 다 잘 돌고 있어요 👍</p>
      ) : (
        <ul className="space-y-1.5">
          {rows.map((r, i) => (
            <li key={i}>
              <button onClick={() => goCard(r.go)} className={`flex w-full items-start gap-2.5 rounded-2xl p-3 text-left active:scale-[0.99] ${r.hot ? 'bg-[#FDECEA]' : 'bg-[#F2F3F5]'}`}>
                <span className="text-lg leading-none">{r.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-[14px] font-extrabold ${r.hot ? 'text-[#C0362C]' : 'text-slate-50'}`}>{r.text}</span>
                  {r.sub && <span className="block truncate text-[12px] text-slate-400">{r.sub}</span>}
                </span>
                <span className="text-slate-400">›</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const FEED: { k: string; icon: string; ch: string }[] = [
  { k: 'threads', icon: '🧵', ch: '링크클린 스레드' },
  { k: 'evening', icon: '📣', ch: '6곳 게시(인스타·스레드·구글·당근·카카오)' },
  { k: 'placenews', icon: '📍', ch: '네이버 플레이스 소식(준비)' },
  { k: 'tip', icon: '🧽', ch: '청소팁 카드' },
  { k: 'ekpromo', icon: '🌸', ch: '이케이클린' },
  { k: 'column', icon: '🌐', ch: '홈페이지 칼럼' },
  { k: 'areapage', icon: '🏘', ch: '홈페이지 동네 페이지' },
  { k: 'blog', icon: '📝', ch: '네이버 블로그 초안' },
  { k: 'pblog', icon: '✍️', ch: '개인 블로그 정보통' },
  { k: 'neighbors', icon: '💬', ch: '스레드 이웃 댓글' },
  { k: 'replies', icon: '↩️', ch: '스레드 댓글 답글' },
  { k: 'salimmorning', icon: '🏠', ch: '살림기록소 아침 글' },
  { k: 'salim', icon: '🏠', ch: '살림기록소 저녁 게시' },
];
function PromoFeedCard({ status, today }: { status: AgentStatus | null; today: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const st = status?.date === today ? status.items || {} : {};
  const done = FEED.filter((f) => st[f.k]?.done);
  const due = new Set(secJobsFor(today).map((j) => j.key));
  const wait = FEED.filter((f) => !st[f.k] && due.has(f.k));
  return (
    <section className={card}>
      <SectionTitle icon={Newspaper} title="📣 오늘 나간 홍보" right={<span className="text-[11px] font-bold text-slate-400">{done.length}건</span>} />
      {done.length === 0 ? (
        <p className="text-sm text-slate-400">아직 오늘 나간 홍보가 없어요. 아침 07:17·낮 13:17·저녁 20:47에 올라가요.</p>
      ) : (
        <ul className="space-y-1.5">
          {done.map((f) => {
            const it = st[f.k]!; const first = (it.detail || it.note || '').split('\n').find((x) => x.trim()) || '';
            const isOpen = open === f.k;
            return (
              <li key={f.k} className="rounded-2xl bg-[#F2F3F5] p-3">
                <button onClick={() => setOpen(isOpen ? null : f.k)} className="flex w-full items-start gap-2.5 text-left">
                  <span className="text-lg leading-none">{f.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-[12px] font-bold text-slate-400">{f.ch}<span className="text-[11px] text-emerald-300">{it.at}</span></span>
                    <span className={`block text-[14px] font-semibold leading-snug text-slate-50 ${isOpen ? 'whitespace-pre-line' : 'truncate'}`}>{isOpen ? (it.detail || it.note) : first}</span>
                  </span>
                </button>
                {it.url && (
                  <a href={it.url} target="_blank" rel="noreferrer" className="mt-2 inline-block rounded-full bg-[#191919] px-3 py-1.5 text-[12px] font-extrabold text-cw">열어 보기 ›</a>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {wait.length > 0 && <p className="mt-2 text-[11px] leading-snug text-slate-500">오늘 남은 것: {wait.map((f) => f.ch.replace(/\(.*\)/, '')).join(' · ')}</p>}
    </section>
  );
}


/* 📋 대표님 지시 처리 현황 (대표님 12/5 19:20 "처리되는 거를 더 정확하게 확인할 수 있게")
   data/orders.json — 대화로 시킨 일마다 말씀 → 비서실이 한 일 → 바뀐 곳 → 실제로 돌아갔는지 */
interface OrderItem { id: string; date: string; at?: string; said: string; what?: string; changed?: string[]; state?: 'wait' | 'applied' | 'verified' | 'done' | 'hold'; check?: string; firstRun?: string; result?: string; resultUrl?: string; you?: string }
const ORDER_STATE: Record<string, { label: string; cls: string }> = {
  wait: { label: '대표님 차례', cls: 'ord-wait' },
  applied: { label: '지침 반영 · 첫 실행 대기', cls: 'ord-applied' },
  verified: { label: '실제 실행 확인', cls: 'ord-verified' },
  done: { label: '완료', cls: 'ord-done' },
  hold: { label: '보류', cls: 'ord-hold' },
};
function OrdersCard({ today }: { today: string }) {
  const [list, setList] = useState<OrderItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'wait' | 'applied' | 'verified'>('all');
  const [open, setOpen] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    fetchAgentJson<{ items?: OrderItem[] }>('orders.json').then((d) => d && Array.isArray(d.items) && setList(d.items));
  }, [today]);
  if (!list.length) return null;
  const cnt = (k: string) => list.filter((o) => (k === 'verified' ? o.state === 'verified' || o.state === 'done' : o.state === k)).length;
  const shownAll = list.filter((o) => filter === 'all' || (filter === 'verified' ? o.state === 'verified' || o.state === 'done' : o.state === filter));
  const shown = more ? shownAll : shownAll.slice(0, 5);
  const chips: { k: 'all' | 'wait' | 'applied' | 'verified'; t: string }[] = [
    { k: 'all', t: `전체 ${list.length}` },
    { k: 'wait', t: `대표님 차례 ${cnt('wait')}` },
    { k: 'applied', t: `실행 대기 ${cnt('applied')}` },
    { k: 'verified', t: `확인·완료 ${cnt('verified')}` },
  ];
  return (
    <section className={card}>
      <SectionTitle icon={ClipboardList} title="📋 대표님 지시 처리 현황" right={<span className="text-[11px] font-bold text-slate-400">말씀 → 한 일 → 실제 확인</span>} />
      <div className="mb-3 flex flex-wrap gap-1.5">
        {chips.map((c) => (
          <button key={c.k} onClick={() => { setFilter(c.k); setMore(false); }} className={`rounded-full px-3 py-1 text-[12px] font-bold ${filter === c.k ? 'bg-[#191919] text-white' : 'bg-[#F2F3F5] text-slate-300'}`}>{c.t}</button>
        ))}
      </div>
      {shown.length === 0 ? <p className="text-sm text-slate-400">해당하는 지시가 없어요.</p> : (
        <ul className="space-y-2">
          {shown.map((o) => {
            const st = ORDER_STATE[o.state || 'applied'] || ORDER_STATE.applied;
            const isOpen = open === o.id;
            return (
              <li key={o.id} className="rounded-2xl bg-[#F2F3F5] p-3">
                <button className="w-full text-left" onClick={() => setOpen(isOpen ? null : o.id)}>
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-400">{o.date.slice(5).replace('-', '/')} {o.at || ''}</span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${st.cls}`}>{st.label}</span>
                  </span>
                  <span className={`mt-1 block text-[14px] font-semibold leading-snug text-slate-50 ${isOpen ? '' : 'line-clamp-2'}`}>“{o.said}”</span>
                  {!isOpen && o.state === 'wait' && o.you && <span className="mt-1 block text-[12px] font-bold leading-snug ord-result" style={{ color: '#8A5300' }}>👉 {o.you}</span>}
                  {!isOpen && o.state !== 'wait' && o.check && <span className="mt-1 block text-[12px] leading-snug text-slate-400">확인: {o.result || o.check}</span>}
                </button>
                {isOpen && (
                  <div className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-slate-200">
                    {o.what && <p><b className="text-slate-50">비서실이 한 일</b> · {o.what}</p>}
                    {o.changed && o.changed.length > 0 && <p><b className="text-slate-50">바뀐 곳</b> · {o.changed.join(' / ')}</p>}
                    {o.check && <p><b className="text-slate-50">확인 방법</b> · {o.check}{o.firstRun ? ` (첫 실행 ${o.firstRun})` : ''}</p>}
                    {o.result && <p className="ord-result"><b>실제 결과</b> · {o.result}{o.resultUrl && <> · <a className="underline" href={o.resultUrl} target="_blank" rel="noreferrer">열어 보기</a></>}</p>}
                    {o.you && <p className="ord-you"><b>대표님 할 일</b> · {o.you}</p>}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {shownAll.length > 5 && <button onClick={() => setMore(!more)} className="mt-2 text-[12px] font-bold text-slate-500">{more ? '접기' : `${shownAll.length - 5}개 더 보기`}</button>}
    </section>
  );
}

/* 비서진 회의록 — 대표님이 요청한 회의 + 정기 회의(순위 하락·AI 노출) 결론 */
interface MeetingItem { id?: string; date: string; at?: string; title: string; kind?: string; request?: string; attendees?: string[]; discussion?: string[]; conclusion?: string; actions?: { who?: string; what: string; when?: string; status?: string }[]; approvals?: string[] }
function MeetingCard({ today }: { today: string }) {
  const [list, setList] = useState<MeetingItem[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    fetchAgentJson<{ items?: MeetingItem[] }>('meetings.json').then((d) => d && Array.isArray(d.items) && setList(d.items.slice(0, 20)));
  }, [today]);
  if (!list.length) return null;
  const shown = more ? list : list.slice(0, 3);
  return (
    <section className="rounded-[28px] bg-[#191919] p-5 text-white shadow-[0_6px_18px_rgba(0,0,0,0.18)]">
      <div className="flex items-center justify-between">
        <span className="rounded-full bg-cw px-2.5 py-1 text-[11px] font-extrabold text-[#191919]">🗂 비서진 회의 결과</span>
        <span className="text-[11px] text-white/50">비서실장 정리</span>
      </div>
      <ul className="mt-3 space-y-2">
        {shown.map((m, i) => (
          <li key={m.id || i} className="rounded-2xl bg-white/10 p-3">
            <button className="w-full text-left" onClick={() => setOpen(open === i ? null : i)}>
              <p className="text-[11px] text-white/50">{m.date.slice(5).replace('-', '/')} {m.at || ''} · {m.kind === 'request' ? '대표님 요청' : '정기 회의'}</p>
              <span className="mt-0.5 flex items-start justify-between gap-2"><span className="text-[15px] font-bold leading-snug">{m.title}</span><span className="shrink-0 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold text-white/80">{open === i ? '접기' : '열기'}</span></span>
            </button>
            {open === i && (
              <div className="mt-2 space-y-2 text-[13px] leading-relaxed text-white/85">
                {m.conclusion && <p className="leading-snug text-amber-200"><b>결론</b> · {m.conclusion}</p>}
                {m.request && <p><b className="text-white">요청</b> · {m.request}</p>}
                {m.attendees && m.attendees.length > 0 && <p><b className="text-white">참석</b> · {m.attendees.join(', ')}</p>}
                {m.discussion && m.discussion.length > 0 && (
                  <div><b className="text-white">논의</b><ul className="mt-1 space-y-1">{m.discussion.map((d, k) => <li key={k}>· {d}</li>)}</ul></div>
                )}
                {m.actions && m.actions.length > 0 && (
                  <div><b className="text-white">할 일</b><ul className="mt-1 space-y-1">{m.actions.map((a, k) => <li key={k}>{a.status && a.status.startsWith('완료') ? '✓' : '○'} {a.who ? a.who + ' — ' : ''}{a.what}{a.when ? ' (' + a.when + ')' : ''}{a.status ? ' · ' + a.status : ''}</li>)}</ul></div>
                )}
                {m.approvals && m.approvals.length > 0 && (
                  <div><b className="text-amber-200">대표님 확인 필요</b><ul className="mt-1 space-y-1">{m.approvals.map((a, k) => <li key={k}>{k + 1}. {a}</li>)}</ul></div>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      {list.length > 3 && <button onClick={() => setMore(!more)} className="mt-2 text-[12px] font-bold text-white/60">{more ? '접기' : `지난 회의 ${list.length - 3}개 더 보기`}</button>}
    </section>
  );
}

function DayReportCard({ rep, today }: { rep: DayReport | null; today: string }) {
  const [openR, setOpenR] = useState(false);
  if (!rep || rep.date !== today) return null;
  return (
    <section className="rounded-[28px] bg-[#191919] p-5 text-white shadow-[0_6px_18px_rgba(0,0,0,0.18)]">
      <div className="flex items-center justify-between">
        <span className="rounded-full bg-cw px-2.5 py-1 text-[11px] font-extrabold text-[#191919]">🌙 비서실장 저녁 보고</span>
        {rep.at && <span className="text-[11px] text-white/50">{rep.at}</span>}
      </div>
      {rep.headline && <p className="mt-3 text-[16px] font-bold leading-snug">{rep.headline}</p>}
      {((rep.done || []).length > 0 || (rep.tomorrow || []).length > 0) && <button onClick={() => setOpenR(!openR)} className="mt-2 rounded-full bg-white/15 px-3 py-1 text-[12px] font-bold text-white/85">{openR ? '접기' : '한 일·내일 할 일 열기'}</button>}
      {openR && (rep.done || []).length > 0 && (
        <ul className="mt-3 space-y-1 text-[13px] leading-snug text-white/85">
          {(rep.done || []).map((x, i) => <li key={i}>✓ {x}</li>)}
        </ul>
      )}
      {openR && (rep.tomorrow || []).length > 0 && (
        <>
          <p className="mt-3 text-[11px] font-extrabold text-cw">내일 비서실이 할 일</p>
          <ul className="mt-1 space-y-1 text-[13px] leading-snug text-white/85">
            {(rep.tomorrow || []).map((x, i) => <li key={i}>· {x}</li>)}
          </ul>
        </>
      )}
      {(rep.approvals || []).length > 0 && (
        <button onClick={() => window.dispatchEvent(new CustomEvent('gotab', { detail: 'approve' }))} className="mt-3 w-full rounded-2xl bg-white/10 p-3 text-left text-[13px] font-extrabold text-cw">
          ✅ 승인 요청 {(rep.approvals || []).length}건은 결재함에 있어요 ›
        </button>
      )}
    </section>
  );
}

/* 📌 어제 못 한 일 (대표님 11/26: "저녁에 오늘 못 한 게 있으면 다음 날 '어제 못 한 일'로 — 이게 우선이고 나머지는 다시 알려 주면")
   저녁 보고(18:57)가 data/carry.json 을 내일 날짜로 쓰고, 다음 날 근무들이 먼저 처리하며 state 를 바꾼다. */
interface CarryItem { key?: string; title: string; why?: string; act?: string; you?: string; state?: 'todo' | 'done' | 'fail'; at?: string; result?: string; since?: string; tries?: number }
interface CarryData { for?: string; from?: string; items?: CarryItem[] }
function CarryBox({ today }: { today: string }) {
  const [c, setC] = useState<CarryData | null>(null);
  useEffect(() => {
    const load = () => fetchAgentJson<CarryData>('carry.json').then((x) => setC(x));
    load();
    const onVis = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);
  const items = (c && c.for && c.for <= today ? c.items || [] : []).filter((x) => x.state !== 'done' && !['paused', 'draft', 'closed'].includes(x.state as string) && !(x as { decide?: string }).decide);
  const daysOf = (d?: string) => (d ? Math.round((Date.parse(today) - Date.parse(d)) / 86400000) + 1 : 0);
  if (!items.length) return null;
  const done = items.filter((x) => x.state === 'done').length;
  return (
    <div className="carry">
      <p className="cr-head">
        📌 비서실이 처리 중인 밀린 일{done ? '' : ''}
      </p>
      <ul className="cr-list">
        {items.map((x, i) => (
          <li key={i} className={x.state === 'done' ? 'cr-done' : x.state === 'fail' ? 'cr-fail' : ''}>
            <span className="cr-ic">{x.state === 'done' ? '✅' : x.state === 'fail' ? '⚠️' : '⏳'}</span>
            <span className="cr-body">
              <b>{x.title || (x as { what?: string }).what || x.key}</b>{x.state !== 'done' && daysOf(x.since) >= 2 && <span className="cr-why" style={{ color: daysOf(x.since) >= 3 ? '#B42318' : undefined, fontWeight: 800 }}> · {daysOf(x.since)}일째{daysOf(x.since) >= 3 ? ' 🚨' : ''}</span>}
              {x.state === 'done' ? (
                <span> · {x.at ? `${x.at} ` : ''}처리함{x.result ? ` — ${x.result}` : ''}</span>
              ) : (
                <>
                  {x.why && <span className="cr-why"> · {x.why}</span>}
                  {(x.result || x.act) && <span className="cr-act">비서실 · {x.result || x.act}</span>}
                  {x.you && !/^없/.test(x.you) && <span className="cr-you">🙋 대표님 할 일 · {x.you}</span>}
                </>
              )}
            </span>
          </li>
        ))}
      </ul>
      <p className="cr-foot">아래는 오늘 일이에요.</p>
    </div>
  );
}

/* 📄 한 일 내용 보기 (대표님 11/26: "일을 했다는데 확인이 안 되네 — 어디 올렸는지, 글 내용·이미지를 보고 싶다")
   글을 만드는 일은 실제 글 전문·그림·올라간 곳(또는 아직 안 올라감)을 그대로 보여 준다. */
const DRAFT_WHERE: Record<string, string> = {
  blog: '링크클린 네이버 블로그(blog.naver.com/linkcleaning) — 다음 날 아침 8시 어사이드가 올려요',
  ekpromo: '이케이클린 네이버 블로그(blog.naver.com/ekclean) — 어사이드가 올려요',
  placenews: '네이버 플레이스 소식 — 앱 「대표님 승인 칸」에서 승인하면 다음 날 아침 어사이드가 올려요',
};
const imgSrc = (p: string) => (/^https?:/.test(p) ? p : './' + p.replace(/^\/?ai-secretary\//, '').replace(/^\.\//, ''));
function TextBlock({ label, title, body }: { label: string; title?: string; body?: string }) {
  if (!title && !body) return null;
  return (
    <div className="wc-block">
      <p className="wc-label">{label}</p>
      {title && <p className="wc-title">{title}</p>}
      {body && <p className="wc-body">{body.replace(/!!(.+?)!!/g, '$1').replace(/==(.+?)==/g, '$1').replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#{2,3}\s*/gm, '■ ')}</p>}
    </div>
  );
}
function Thumbs({ list }: { list: string[] }) {
  if (!list.length) return null;
  return (
    <div className="wc-thumbs">
      {list.map((p, i) => (
        <a key={i} href={imgSrc(p)} target="_blank" rel="noreferrer">
          <img src={imgSrc(p)} alt="" loading="lazy" />
        </a>
      ))}
    </div>
  );
}
interface DoneItem { done?: boolean; at?: string; note?: string; detail?: string | string[]; url?: string; images?: string[]; posted?: boolean; where?: string }
function WorkContent({ k, it, agent, ek, pn, today }: { k: string; it?: DoneItem; agent: AgentDaily | null; ek: EkData | null; pn: PlaceNewsData | null; today: string }) {
  const detail = Array.isArray(it?.detail) ? it?.detail.join('\n') : it?.detail;
  const posted = !!it?.url || it?.posted === true;
  const where = it?.where || DRAFT_WHERE[k];
  let extra: ReactNode = null;
  if (k === 'blog' && agent?.blog && agent.date === today) {
    const b = agent.blog as AgentDaily['blog'] & { cover?: { title?: string; sub?: string; scene?: string }; stickers?: string[]; photos?: string[] };
    extra = (
      <>
        <TextBlock label="블로그 글 전문" title={b.title} body={b.body} />
        {b.cover?.title && <p className="wc-note">🖼 표지 그림(올릴 때 만듦): 「{b.cover.title}{b.cover.sub ? ` · ${b.cover.sub}` : ''}」 {b.cover.scene || ''}</p>}
        <Thumbs list={[...(b.photos || []), ...(b.stickers || []).map((x) => `data/char/linkclean/${x}.jpg`)]} />
      </>
    );
  } else if (k === 'ekpromo' && ek?.date === today) {
    const b = ek.blog as (EkData['blog'] & { photos?: string[] }) | undefined;
    extra = (
      <>
        {b && <TextBlock label="이케이클린 블로그 글 전문" title={b.title} body={b.body} />}
        {b?.photos && <Thumbs list={b.photos} />}
        {ek.place && <TextBlock label="이케이클린 플레이스 소식" title={ek.place.title} body={ek.place.body} />}
        {ek.areaPage && <a href={ek.areaPage} target="_blank" rel="noreferrer" className="wc-link">새 동네 페이지 열어 보기 →</a>}
      </>
    );
  } else if (k === 'placenews') {
    const n = (pn?.items || []).find((x) => x.date === today);
    if (n) extra = (
      <>
        <TextBlock label={`플레이스 소식 · ${PLACE_NAME[n.place || ''] || '링크클린'}`} title={n.title} body={n.body} />
        {Array.isArray(n.photos) && <Thumbs list={n.photos} />}
        {n.clip && <a href={n.clip} target="_blank" rel="noreferrer" className="wc-link">짧은 영상 보기 →</a>}
      </>
    );
  }
  return (
    <div className="wc-wrap">
      {(where || it?.url) && (
        <p className={`wc-where ${posted ? 'ok' : 'wait'}`}>
          {posted ? '📍 올라간 곳 · ' : '⏳ 아직 안 올라감(초안) · 올라갈 곳: '}
          {it?.url ? (
            <a href={it.url} target="_blank" rel="noreferrer" className="underline">{it.url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 48)}</a>
          ) : (
            where
          )}
        </p>
      )}
      {!extra && detail && <p className="wc-detail">{detail}</p>}
      {extra}
      {it?.images && <Thumbs list={it.images} />}
      {it?.url && (
        <a href={it.url} target="_blank" rel="noreferrer" className="mt-1.5 inline-block font-bold text-[#1A73E8]">
          올린 글 열어 보기 →
        </a>
      )}
    </div>
  );
}

function SecretaryWork({ status, agent, today }: { status: AgentStatus | null; agent: AgentDaily | null; today: string }) {
  const jobs = secJobsFor(today);
  const [open, setOpen] = useState<string | null>(null);
  const [ek, setEk] = useState<EkData | null>(null);
  const [pn, setPn] = useState<PlaceNewsData | null>(null);
  useEffect(() => {
    fetchAgentJson<EkData>('ek.json').then(setEk);
    fetchAgentJson<PlaceNewsData>('place-news.json').then(setPn);
  }, []);
  const hasContent = (k: string, it?: DoneItem) => !!(it?.detail || it?.url || it?.images?.length || (it?.done && DRAFT_WHERE[k]));
  const fails = jobs.filter((j) => secJobState(j, status, agent, today) === 'fail');
  const yours = Array.from(new Set(fails.map((j) => explainFail(status?.items?.[j.key]).you).filter((y) => !/^없/.test(y))));
  return (
    <div className="space-y-3">
    <CarryBox today={today} />
    {fails.length > 0 && (
      <div className="fail-sum">
        <p className="fs-head">🔧 내부 기록 · 비서실이 다시 할 일 (대표님 할 일 아님)</p>
        {yours.length > 0 ? (
          <ul className="fs-list">{yours.map((y, i) => <li key={i}>🙋 <b>{y.startsWith('(선택)') ? '해 두면 좋은 일' : '대표님 할 일'}</b> · {y.replace('(선택) ', '')}</li>)}</ul>
        ) : (
          <p className="fs-none">대표님이 하실 일은 없어요. 비서실이 처리해요.</p>
        )}
      </div>
    )}
    {SEC_GROUPS.map(({ g, title }) => {
      const list = jobs.filter((j) => secGroupOf(j.key) === g);
      if (!list.length) return null;
      const n = list.filter((j) => secJobState(j, status, agent, today) === 'done').length;
      return (
    <div key={g}>
    <p className="mb-1 text-[12px] font-extrabold text-slate-300">
      {title} <b className="text-emerald-300">{n}</b>/{list.length}
    </p>
    <ul className="space-y-1.5">
      {list.map((j) => {
        const st = secJobState(j, status, agent, today);
        const it = status && status.date === today ? status.items?.[j.key] : undefined;
        return (
          <li key={j.key} className="rounded-xl bg-[#F2F3F5] p-2.5">
           <button type="button" disabled={!hasContent(j.key, it)} onClick={() => setOpen(open === j.key ? null : j.key)} className="flex w-full items-center gap-2 text-left">
            {st === 'done' ? (
              <CircleCheck className="h-5 w-5 shrink-0 text-emerald-400" />
            ) : st === 'fail' ? (
              <TriangleAlert className="h-5 w-5 shrink-0 text-rose-400" />
            ) : (
              <Circle className="h-5 w-5 shrink-0 text-slate-500" />
            )}
            <div className="min-w-0 flex-1">
              <p className={`text-sm font-semibold leading-snug ${st === 'done' ? 'text-slate-100' : 'text-slate-300'}`}>{j.label}</p>
              <p className="truncate text-[11px] text-slate-400">
                {j.who}
                {it?.note ? ` · ${it.note}` : ''}
                {hasContent(j.key, it) && <b className="text-[#1A73E8]"> · {open === j.key ? '접기' : '내용 보기'}</b>}
              </p>
            </div>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                st === 'done' ? 'bg-emerald-400/15 text-emerald-200' : st === 'fail' ? 'bg-rose-400/15 text-rose-300' : runLabel(j.when, today).includes('예정') || j.when === '버튼' ? 'bg-white text-slate-400' : 'bg-amber-300/20 text-amber-300'
              }`}
            >
              {st === 'done' ? `${it?.at || ''} ${DRAFT_WHERE[j.key] && !it?.url && it?.posted !== true ? '초안 완료' : '완료'}`.trim() : st === 'fail' ? '못 함 · 조치 중' : j.when === '버튼' ? '버튼 대기' : runLabel(j.when, today)}
            </span>
           </button>
           {st === 'fail' && <FailBox it={it} />}
           {open === j.key && <WorkContent k={j.key} it={it} agent={agent} ek={ek} pn={pn} today={today} />}
          </li>
        );
      })}
    </ul>
    </div>
      );
    })}
    </div>
  );
}

function AgentCard({
  agent,
  today,
  toast,
  onDoneTodo,
  doneTodos,
  status,
}: {
  agent: AgentDaily | null;
  today: string;
  toast: (m: string) => void;
  onDoneTodo: (i: number) => void;
  doneTodos: number[];
  status: AgentStatus | null;
}) {
  const [open, setOpen] = useState<'blog' | 'threads' | 'threadsEvening' | null>(null);
  const jobs = secJobsFor(today);
  const secDone = jobs.filter((j) => secJobState(j, status, agent, today) === 'done').length;
  const tomorrow = addDays(today, 1);
  const valid = agent && (agent.date === today || agent.date === tomorrow);

  if (!valid) {
    return (
      <section className={`${card} border-dashed border-cw/30`}>
        <SectionTitle icon={Sparkles} title="비서실장 아침 보고" />
        <p className="text-sm leading-relaxed text-slate-400">
          비서실장이 매일 <b className="text-amber-200">아침 8시 전</b>에 오늘 올릴 블로그 글 초안, 스레드 글, 황금키워드, 현장 메모를 직접 써서 여기에 올려둡니다.
          블로그는 어사이드가 네이버 임시저장에, 스레드는 비서실이 직접 올려요.
        </p>
        <p className="mb-2 mt-4 text-xs font-bold text-slate-300">
          오늘 끝난 일 <b className="text-emerald-300">{secDone}</b>
        </p>
        <SecretaryWork status={status} agent={agent} today={today} />
      </section>
    );
  }

  const a = agent!;
  const isTomorrow = a.date === tomorrow;
  const at = a.generatedAt ? new Date(a.generatedAt) : null;
  const copy = async (t: string, msg: string) => toast((await copyText(t)) ? msg : '복사에 실패했습니다.');
  // 스레드는 본문에 해시태그를 넣지 않고, 주제 태그는 게시할 때 따로 고름
  const threadOf = (th?: { text: string; tags?: string[] }) => th?.text ?? '';
  const threadBlocks = (
    [
      ['threads', '소통수석실 · 아침 스레드 글', a.threads],
      ['threadsEvening', '소통수석실 · 저녁 스레드 글', a.threadsEvening],
    ] as const
  ).filter(([, , th]) => !!th);

  return (
    <section className={`${card} border-cw/40 bg-white`}>
      <SectionTitle
        icon={Sparkles}
        title={isTomorrow ? '비서실장 내일 보고 (미리)' : '비서실장 아침 보고'}
        right={
          at && (
            <span className="text-[11px] text-slate-400">
              {at.getMonth() + 1}/{at.getDate()} {String(at.getHours()).padStart(2, '0')}:{String(at.getMinutes()).padStart(2, '0')} 작성
            </span>
          )
        }
      />
      {a.headline && <p className="mb-4 rounded-2xl bg-cw/10 p-3 text-[15px] font-semibold leading-relaxed text-amber-50">{a.headline}</p>}

      <p className="mb-2 text-xs font-bold text-slate-300">
        <span className="text-amber-200">비서실</span> · 오늘 끝난 일 <b className="text-emerald-300">{secDone}</b>
      </p>
      <div className="mb-4">
        <SecretaryWork status={status} agent={agent} today={today} />
      </div>
      {a.todo && a.todo.length > 0 && (
        <div className="mb-4 rounded-2xl border-2 border-cw bg-cw-soft p-3">
          <p className="mb-1.5 text-xs font-extrabold text-[#191919]">📲 네이버에만 대표님 손이 필요해요</p>
          <ul className="space-y-1.5">
            {a.todo.map((t, i) => {
              const done = doneTodos.includes(i);
              return (
                <li key={i}>
                  <button onClick={() => onDoneTodo(i)} className="flex w-full items-start gap-2 rounded-xl bg-white p-2.5 text-left active:scale-[0.99]">
                    {done ? <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" /> : <Circle className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" />}
                    <span className={`text-sm leading-snug ${done ? 'text-slate-500 line-through' : 'text-slate-100'}`}>{t}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {a.blog && (
        <div className="mb-3 rounded-2xl border border-[#E9EAEE] bg-[#F2F3F5] p-4">
          <p className="text-[11px] font-bold text-sky-300">홍보수석실 · 오늘의 블로그 초안{a.blog.keyword ? ` · #${a.blog.keyword}` : ''}</p>
          <p className="mt-1 font-bold leading-snug text-slate-50">{a.blog.title}</p>
          <p className={`mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-300 ${open === 'blog' ? '' : 'line-clamp-3'}`}>{a.blog.body}</p>
          <div className="mt-3 flex gap-2">
            <button onClick={() => setOpen(open === 'blog' ? null : 'blog')} className={`${btnGhost} text-xs`}>
              {open === 'blog' ? '접기' : '전체 보기'}
            </button>
            <span className="self-center text-[11px] leading-snug text-slate-500">어사이드가 네이버 블로그 <b>임시저장</b>에 넣어 둬요 — 네이버 앱 › 글쓰기 › 임시저장에서 사진 넣고 발행</span>
          </div>
        </div>
      )}

      {threadBlocks.map(([key, label, th]) => (
        <div key={key} className="mb-3 rounded-2xl border border-[#E9EAEE] bg-[#F2F3F5] p-4">
          <p className="text-[11px] font-bold text-violet-300">{label}</p>
          <p className={`mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-200 ${open === key ? '' : 'line-clamp-4'}`}>{th!.text}</p>
          {th!.tags && (Array.isArray(th!.tags) ? th!.tags : [String(th!.tags)]).length > 0 && (
            <p className="mt-1.5 text-xs text-sky-300">
              주제 태그: {(Array.isArray(th!.tags) ? th!.tags : [String(th!.tags)]).map((t) => String(t).replace(/^#/, '')).join(', ')} 
            </p>
          )}
          <div className="mt-3 flex gap-2">
            <button onClick={() => setOpen(open === key ? null : key)} className={`${btnGhost} text-xs`}>
              {open === key ? '접기' : '전체 보기'}
            </button>
            <span className="self-center text-[11px] text-slate-500">비서실이 스레드에 올려요</span>
          </div>
        </div>
      ))}

      {a.fieldMemo && a.fieldMemo.length > 0 && (
        <div className="mb-3 rounded-2xl bg-emerald-400/10 p-3">
          <p className="mb-1 text-[11px] font-bold text-emerald-300">부속실 · 오늘 현장 메모</p>
          <ul className="space-y-1 text-sm leading-relaxed text-emerald-50">
            {a.fieldMemo.map((m, i) => (
              <li key={i}>• {m}</li>
            ))}
          </ul>
        </div>
      )}

      {a.issues && a.issues.length > 0 && (
        <div className="rounded-2xl bg-[#F2F3F5] p-3">
          <p className="mb-1.5 text-[11px] font-bold text-slate-300">전략수석실 · 오늘의 소식</p>
          <ul className="space-y-2">
            {a.issues.map((it, i) => (
              <li key={i} className="text-sm">
                <p className="font-semibold text-slate-100">{it.title}</p>
                <p className="text-xs leading-relaxed text-slate-400">
                  {it.desc}
                  {it.url ? (
                    <>
                      {' '}
                      <a href={it.url} target="_blank" rel="noreferrer" className="text-sky-300 underline underline-offset-2">
                        {it.source || '원문'} ↗
                      </a>
                    </>
                  ) : it.source ? (
                    ` (${it.source})`
                  ) : (
                    ''
                  )}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/* =========================================================
 *  경영 브리핑 · 순위 변동 · 주간 리포트
 * ========================================================= */
interface RankMove {
  kw: string;
  label: string;
  cur: number;
  prev: number;
  diff: number; // +면 상승
}

/** baseBefore 이전(미만) 마지막 기록 vs curUpTo 이하 마지막 기록 비교 */
function rankMovesBetween(ranks: RankBook, keywords: Keyword[], curUpTo: string, baseBefore: string): RankMove[] {
  const dates = Object.keys(ranks).sort().reverse();
  const out: RankMove[] = [];
  keywords.forEach((k) =>
    RANK_FIELDS.forEach(({ key, label }) => {
      let cur: number | undefined;
      let curDate = '';
      for (const d of dates) {
        if (d > curUpTo) continue;
        const v = ranks[d]?.[k.id]?.[key];
        if (typeof v === 'number') {
          cur = v;
          curDate = d;
          break;
        }
      }
      if (cur === undefined) return;
      let prev: number | undefined;
      for (const d of dates) {
        if (d >= baseBefore || d >= curDate) continue;
        const v = ranks[d]?.[k.id]?.[key];
        if (typeof v === 'number') {
          prev = v;
          break;
        }
      }
      if (prev === undefined) return;
      const c = cur === 0 ? 101 : cur;
      const p = prev === 0 ? 101 : prev;
      if (c !== p) out.push({ kw: k.text, label, cur, prev, diff: p - c });
    }),
  );
  return out.sort((a, b) => b.diff - a.diff);
}

const rankText = (n: number) => (n === 0 ? '권외' : `${n}위`);

function ExecBrief({
  stats,
  moves,
  goTab,
  deals,
  setDeals,
  setTarget,
  today,
  toast,
}: {
  stats: SalesStats;
  moves: RankMove[];
  goTab: (t: Tab) => void;
  deals: Deal[];
  setDeals: (f: (p: Deal[]) => Deal[]) => void;
  setTarget: (won: number) => void;
  today: string;
  toast: (m: string) => void;
}) {
  // 금액을 누르면 이번 달 계약 매출을 바로 입력 (대표님 11/18)
  const [edit, setEdit] = useState(false);
  const [man, setMan] = useState('');
  const [memo, setMemo] = useState('');
  const [day, setDay] = useState(today);
  const [tgt, setTgt] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const monthWon = deals
    .filter((d) => (d.stage === 'won' || d.stage === 'done') && (d.wonAt ?? d.date).startsWith(stats.month) && (d.amount ?? 0) > 0)
    .sort((a, b) => (b.wonAt ?? b.date).localeCompare(a.wonAt ?? a.date));
  const add = () => {
    const n = Number(man.replace(/[,\s]/g, ''));
    if (!Number.isFinite(n) || n <= 0) { toast('금액을 만원 단위 숫자로 넣어 주세요. 예: 35'); return; }
    const won = Math.round((n * 10000) / SALES_X);
    const d = day || today;
    setDeals((prev) => [{ id: uid(), createdAt: Date.now(), date: d, name: memo.trim() || '계약', service: '', channel: '기타', stage: 'won', stageAt: d, wonAt: d, amount: won, note: '경영 현황에서 입력' }, ...prev]);
    setMan(''); setMemo('');
    toast(`${fmtSales(won)} 매출에 넣었어요.`);
  };
  const ups = moves.filter((m) => m.diff > 0).slice(0, 3);
  const downs = moves.filter((m) => m.diff < 0).slice(-3).reverse();
  const todo = stats.followUps.length + stats.reviewAsks.length;
  return (
    <section className={`${card} border-emerald-400/25`}>
      <SectionTitle icon={Flame} title="영업수석실 · 경영 현황" />
      <button onClick={() => { setEdit((v) => !v); setTgt(stats.target > 0 ? String(Math.round((stats.target * SALES_X) / 10000)) : ''); }} className="w-full text-left">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-slate-400">{Number(stats.month.slice(5))}월 계약 매출</p>
            <p className="text-3xl font-num font-normal tabular-nums text-[#191919]">{fmtSales(stats.revenue)}</p>
          </div>
          <p className="text-right text-xs text-slate-400">
            {stats.target > 0 ? (
              <>
                목표 {fmtSales(stats.target)}
                <br />
                <b className="text-xl text-amber-300">{stats.pct}%</b>
              </>
            ) : (
              <span className="font-bold text-amber-200 underline underline-offset-2">월 목표 설정하기 ›</span>
            )}
          </p>
        </div>
        {stats.target > 0 && (
          <div className="mt-2">
            <ProgressBar pct={stats.pct} />
          </div>
        )}
        {!edit && <p className="mt-1.5 text-[11px] font-bold text-[#1A73E8]">눌러서 계약 금액 넣기 ›</p>}
      </button>
      {edit && (
        <div className="mt-3 space-y-2 rounded-2xl bg-[#F2F3F5] p-3">
          <p className="text-xs font-extrabold text-slate-300">계약 매출 넣기</p>
          <div className="grid grid-cols-2 gap-2">
            <input className={input} value={man} onChange={(e) => setMan(e.target.value)} inputMode="decimal" placeholder="금액(만원) 예: 35" />
            <input className={input} type="date" value={day} onChange={(e) => setDay(e.target.value)} />
          </div>
          <input className={input} value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="메모(선택) 예: 노형동 입주청소" />
          <button onClick={add} className="w-full rounded-xl bg-cw py-3 font-bold text-[#191919] active:scale-95">매출에 넣기</button>
          {monthWon.length > 0 && (
            <ul className="space-y-1 pt-1">
              {monthWon.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-[13px]">
                  <span className="min-w-0 truncate text-slate-200">
                    {Number((d.wonAt ?? d.date).slice(5, 7))}/{Number((d.wonAt ?? d.date).slice(8))} · {d.name || '계약'}
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <b className="tabular-nums text-slate-50">{fmtSales(d.amount ?? 0)}</b>
                    <button
                      onClick={() => { if (window.confirm(`${fmtSales(d.amount ?? 0)} 기록을 지울까요?`)) setDeals((prev) => prev.filter((x) => x.id !== d.id)); }}
                      className="rounded-full bg-[#F2F3F5] px-2 py-0.5 text-[11px] font-bold text-slate-400"
                    >
                      지우기
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="flex gap-2 pt-1">
            <input className={`${input} flex-1`} value={tgt} onChange={(e) => setTgt(e.target.value)} inputMode="decimal" placeholder="이번 달 목표(만원)" />
            <button
              onClick={() => { const t = Number(tgt.replace(/[,\s]/g, '')); setTarget(Number.isFinite(t) && t > 0 ? Math.round((t * 10000) / SALES_X) : 0); toast('목표를 저장했어요.'); }}
              className={`${btnGhost} shrink-0 text-xs`}
            >
              목표 저장
            </button>
          </div>
          <button onClick={() => setEdit(false)} className="w-full py-1 text-xs font-bold text-slate-400">닫기</button>
        </div>
      )}

      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        {([
          ['today', stats.todayJobs.length, '오늘 작업', false],
          ['tomorrow', stats.tomorrowJobs.length, '내일 작업', false],
          ['todo', todo, '연락할 고객', todo > 0],
        ] as [string, number, string, boolean][]).map(([k, n, label, hot]) => (
          <button
            key={k}
            onClick={() => setOpen((v) => (v === k ? null : k))}
            className={`rounded-2xl p-3 active:scale-95 ${open === k ? 'ring-2 ring-cw' : ''} ${hot ? 'bg-cw/15' : 'bg-[#F2F3F5]'}`}
          >
            <p className={`text-2xl font-num font-normal ${hot ? 'text-amber-300' : 'text-slate-50'}`}>{n}</p>
            <p className="text-[11px] text-slate-400">{label} {open === k ? '▴' : '▾'}</p>
          </button>
        ))}
      </div>
      {open && (() => {
        // 칸을 누르면 고객 탭으로 넘어가지 않고 여기서 바로 목록을 펼침 (대표님 11/19)
        const rows: { d: Deal; tag: string }[] =
          open === 'today' ? stats.todayJobs.map((d) => ({ d, tag: '작업' }))
          : open === 'tomorrow' ? stats.tomorrowJobs.map((d) => ({ d, tag: '작업' }))
          : [...stats.followUps.map((d) => ({ d, tag: '견적 후 연락' })), ...stats.reviewAsks.map((d) => ({ d, tag: '후기 요청' }))];
        return (
          <div className="mt-2 rounded-2xl bg-[#F2F3F5] p-3">
            {rows.length === 0 ? (
              <p className="text-[13px] text-slate-400">
                {open === 'todo' ? '지금 연락할 고객이 없어요.' : `${open === 'today' ? '오늘' : '내일'} 앱에 넣은 작업이 없어요.`}
                <br />
                <span className="text-[11px]">견적·현장 일정은 아이폰 캘린더에 있고, 아침 보고에서 알려 드려요.</span>
              </p>
            ) : (
              <ul className="space-y-1">
                {rows.map(({ d, tag }) => (
                  <li key={tag + d.id} className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-[13px]">
                    <span className="min-w-0 truncate text-slate-200">
                      <b className="mr-1 text-[11px] text-amber-300">{tag}</b>
                      {d.name || '고객'}{d.service ? ` · ${d.service}` : ''}{d.note ? ` · ${d.note}` : ''}
                    </span>
                    {d.phone && (
                      <a href={`tel:${d.phone}`} className="shrink-0 rounded-full bg-cw px-2.5 py-1 text-[11px] font-bold text-[#191919]">전화</a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })()}

      {(ups.length > 0 || downs.length > 0) && (
        <button onClick={() => goTab('keyword')} className="mt-4 w-full rounded-2xl bg-[#F2F3F5] p-3 text-left">
          <p className="mb-1.5 text-xs font-bold text-slate-300">네이버 순위 변동</p>
          <ul className="space-y-1 text-sm">
            {ups.map((m) => (
              <li key={'u' + m.kw + m.label} className="flex justify-between gap-2">
                <span className="truncate text-slate-200">
                  {m.kw} <span className="text-xs text-slate-500">{m.label}</span>
                </span>
                <span className="shrink-0 font-bold text-emerald-300">
                  {rankText(m.prev)} → {rankText(m.cur)} ▲
                </span>
              </li>
            ))}
            {downs.map((m) => (
              <li key={'d' + m.kw + m.label} className="flex justify-between gap-2">
                <span className="truncate text-slate-200">
                  {m.kw} <span className="text-xs text-slate-500">{m.label}</span>
                </span>
                <span className="shrink-0 font-bold text-rose-300">
                  {rankText(m.prev)} → {rankText(m.cur)} ▼
                </span>
              </li>
            ))}
          </ul>
        </button>
      )}
    </section>
  );
}

/* =========================================================
 *  🔗 링크 허브 — 세무장부 · 순위노트 · 자동콜백 앱이 보내준 자료
 * ========================================================= */
const HUB_BASE = 'https://linkclean-promo.han0829.workers.dev/api/hub';
interface HubLedgerBiz { sales: number; salesVat: number; salesCount: number; purchase: number; purchaseVat: number; labor: number; cats?: Record<string, number> }
interface HubCall { id: string; t: number; n: string; k: string; s?: string; tpl?: string; a?: boolean }
interface HubData {
  at?: string;
  ledger?: { updatedAt?: string; data?: { bizList?: { id: string; name: string }[]; months?: Record<string, Record<string, HubLedgerBiz>> } } | null;
  rank?: { updatedAt?: string; data?: { keywords?: { id: string; name: string }[]; places?: string[]; ranks?: Record<string, Record<string, (number | null)[]>> } } | null;
  calls?: { updatedAt?: string; events?: HubCall[] } | null;
}

async function fetchHub(pin: string): Promise<HubData | 'badpin' | null> {
  try {
    const r = await fetch(`${HUB_BASE}?hpin=${encodeURIComponent(pin)}&t=${Date.now()}`, { cache: 'no-store' });
    if (r.status === 401 || r.status === 403) return 'badpin';
    if (!r.ok) return null;
    const j = await r.json();
    return j && j.ok ? (j as HubData) : null;
  } catch {
    return null;
  }
}

const phoneDigits = (s?: string) => (s || '').replace(/\D/g, '');
const prettyPhone = (s: string) => {
  const d = phoneDigits(s);
  if (d.length === 11) return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
  if (d.length === 10) return d.startsWith('02') ? `${d.slice(0, 2)}-${d.slice(2, 6)}-${d.slice(6)}` : `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  return s;
};
/** 숫자(ms) 또는 허브의 'YYYY-MM-DD HH:MM'(한국시간) 문자열 */
const hubTime = (t?: number | string) => {
  if (typeof t === 'number') return t;
  const mm = typeof t === 'string' ? t.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/) : null;
  return mm ? Date.UTC(+mm[1], +mm[2] - 1, +mm[3], +mm[4] - 9, +mm[5]) : 0;
};
const agoText = (t0?: number | string) => {
  const t = hubTime(t0);
  if (!t) return '';
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return '방금';
  if (m < 60) return `${m}분 전`;
  if (m < 1440) return `${Math.round(m / 60)}시간 전`;
  return `${Math.round(m / 1440)}일 전`;
};

function HubCard({
  hub,
  hasPin,
  status,
  today,
  deals,
  onRefresh,
  onAddDeal,
  onOpenSettings,
  only,
}: {
  hub: HubData | null;
  hasPin: boolean;
  status: '' | 'loading' | 'badpin' | 'error';
  today: string;
  deals: Deal[];
  onRefresh: () => void;
  onAddDeal: (c: HubCall) => void;
  onOpenSettings: () => void;
  only?: 'rank';
}) {
  const [showAll, setShowAll] = useState(false);
  if (!hasPin) {
    return (
      <section className={`${card} border-dashed`}>
        <SectionTitle icon={Sparkles} title="🔗 링크 허브 · 다른 앱 연결" />
        <p className="text-sm leading-relaxed text-slate-400">
          세무장부 매출, 자동콜백 통화 기록, 순위노트 플레이스 순위를 이 화면에서 함께 봅니다. 비밀번호를 한 번만 넣어주세요.
        </p>
        <button onClick={onOpenSettings} className="mt-3 rounded-xl bg-cw px-4 py-2.5 text-sm font-bold text-[#191919] active:scale-95">
          허브 비밀번호 넣기
        </button>
      </section>
    );
  }

  const ym = today.slice(0, 7);
  const [y, m] = ym.split('-').map(Number);
  const prevYm = `${m === 1 ? y - 1 : y}-${String(m === 1 ? 12 : m - 1).padStart(2, '0')}`;
  const L = hub?.ledger?.data;
  const sumMonth = (k: string) => {
    const M = L?.months?.[k];
    const o = { sales: 0, salesVat: 0, salesCount: 0, purchase: 0, purchaseVat: 0, labor: 0 };
    if (M) Object.values(M).forEach((b) => (Object.keys(o) as (keyof typeof o)[]).forEach((x) => (o[x] += Number(b[x]) || 0)));
    return o;
  };
  const cur = sumMonth(ym);
  const prev = sumMonth(prevYm);
  const vatDue = cur.salesVat - cur.purchaseVat;

  const known = new Set(deals.map((d) => phoneDigits(d.phone)).filter(Boolean));
  const since = Date.now() - 3 * 86400000;
  const calls = (hub?.calls?.events ?? [])
    .filter((c) => (c.k === '수신' || c.k === '부재중') && c.t >= since)
    .sort((a, b) => hubTime(b.t) - hubTime(a.t));
  const seen = new Set<string>();
  const uniq = calls.filter((c) => {
    const d = phoneDigits(c.n);
    if (!d || seen.has(d)) return false;
    seen.add(d);
    return true;
  });
  const shown = showAll ? uniq : uniq.slice(0, 5);

  const R = hub?.rank?.data;
  const rDates = Object.keys(R?.ranks ?? {}).sort();
  const lastD = rDates[rDates.length - 1];
  const prevD = rDates[rDates.length - 2];
  const places = R?.places?.length ? R.places : ['제주시점', '서귀포점'];
  const rk = (d: string | undefined, kid: string, i: number) => {
    const v = d ? R?.ranks?.[d]?.[kid]?.[i] : undefined;
    return v === undefined || v === null ? null : Number(v);
  };
  const rt = (v: number | null) => (v === null ? '-' : v === 0 ? '권외' : `${v}위`);

  return (
    <section className={`${card} border-[#191919]/20`}>
      <SectionTitle
        icon={Sparkles}
        title={only ? "📍 네이버 플레이스 순위" : "🔗 링크 허브 · 연결된 앱"}
        right={
          <button onClick={onRefresh} className="flex items-center gap-1 text-[11px] text-slate-400" aria-label="허브 새로고침">
            <RefreshCw className={`h-3.5 w-3.5 ${status === 'loading' ? 'animate-spin' : ''}`} />
            {hub?.at ? agoText(hub.at) : ''}
          </button>
        }
      />
      {status === 'badpin' && (
        <p className="mb-3 rounded-xl bg-rose-400/10 p-3 text-sm text-rose-300">
          허브 비밀번호가 맞지 않습니다.{' '}
          <button onClick={onOpenSettings} className="font-bold underline">
            설정에서 다시 넣기
          </button>
        </p>
      )}
      {status === 'error' && !hub && <p className="mb-3 text-sm text-slate-400">허브에 연결하지 못했습니다. 잠시 후 새로고침을 눌러주세요.</p>}

      {!only && <a href="#" onClick={(e) => { e.preventDefault(); window.dispatchEvent(new CustomEvent('gotab', { detail: 'routine' })); }} className="mb-3 block rounded-2xl bg-[#F2F3F5] px-3 py-2.5 text-[12px] font-bold text-slate-300">📒 세무장부(매출·매입·예상 부가세)는 <span className="text-[#1A73E8]">총무부 탭</span>에서 볼 수 있어요 ›</a>}

      {/* 자동콜백 */}
      {!only && <div className="mb-3 rounded-2xl bg-[#F2F3F5] p-3">
        <p className="mb-1.5 flex justify-between text-[11px] font-bold text-slate-300">
          <span>📞 자동콜백 · 최근 3일 걸려온 전화</span>
          {hub?.calls?.updatedAt && <span className="font-normal text-slate-500">{agoText(hub.calls.updatedAt)} 갱신</span>}
        </p>
        {uniq.length === 0 ? (
          <p className="text-xs text-slate-400">{hub?.calls ? '최근 3일 동안 들어온 전화가 없습니다.' : '안드로이드 자동콜백 앱을 업데이트하면 통화 기록이 여기로 옵니다.'}</p>
        ) : (
          <ul className="space-y-1.5">
            {shown.map((c) => {
              const reg = known.has(phoneDigits(c.n));
              return (
                <li key={c.id + c.t} className="flex items-center gap-2 rounded-xl bg-white p-2">
                  <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${c.k === '부재중' ? 'bg-rose-400/15 text-rose-300' : 'bg-sky-400/15 text-sky-200'}`}>{c.k}</span>
                  <a href={`tel:${phoneDigits(c.n)}`} className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-100">
                    {prettyPhone(c.n)}
                    <span className="ml-1.5 text-[11px] font-normal text-slate-500">{agoText(c.t)}</span>
                  </a>
                  {reg ? (
                    <span className="shrink-0 text-[11px] text-slate-500">등록됨</span>
                  ) : (
                    <button onClick={() => onAddDeal(c)} className="shrink-0 rounded-lg bg-[#191919] px-2.5 py-1.5 text-[11px] font-bold text-white active:scale-95">
                      문의로 등록
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {uniq.length > 5 && (
          <button onClick={() => setShowAll(!showAll)} className="mt-1.5 w-full text-center text-[11px] text-slate-400">
            {showAll ? '접기' : `${uniq.length - 5}건 더 보기`}
          </button>
        )}
      </div>}

      {/* 순위노트 */}
      <div className="rounded-2xl bg-[#F2F3F5] p-3">
        <p className="mb-1.5 flex justify-between text-[11px] font-bold text-slate-300">
          <span>📍 순위노트 · 플레이스 순위{lastD ? ` (${Number(lastD.slice(5, 7))}/${Number(lastD.slice(8))})` : ''}</span>
          {hub?.rank?.updatedAt && <span className="font-normal text-slate-500">{agoText(hub.rank.updatedAt)} 갱신</span>}
        </p>
        {R?.keywords?.length && lastD ? (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[11px] text-slate-500">
                <th className="py-1 text-left font-normal">키워드</th>
                {places.slice(0, 2).map((p) => (
                  <th key={p} className="py-1 text-right font-normal">{p}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...R.keywords].sort((x, y) => Number(x.name.startsWith('서귀포')) - Number(y.name.startsWith('서귀포'))).slice(0, 12).map((k) => (
                <tr key={k.id} className="border-t border-[#E9EAEE]">
                  <td className="truncate py-1.5 pr-2 text-slate-200">{k.name}</td>
                  {places.slice(0, 2).map((p, i) => {
                    const v = rk(lastD, k.id, i);
                    const pv = rk(prevD, k.id, i);
                    const better = v !== null && pv !== null && v > 0 && (pv === 0 || v < pv);
                    const worse = v !== null && pv !== null && pv > 0 && (v === 0 || v > pv);
                    return (
                      <td key={p} className={`py-1.5 text-right font-bold tabular-nums ${better ? 'text-emerald-300' : worse ? 'text-rose-300' : 'text-slate-100'}`}>
                        {rt(v)}
                        {better ? ' ▲' : worse ? ' ▼' : ''}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-xs text-slate-400">순위노트 앱에 순위를 기록하면 여기에 함께 보입니다.</p>
        )}
      </div>
    </section>
  );
}

function mondayOf(date: string) {
  const [y, m, d] = date.split('-').map(Number);
  const wd = new Date(y, m - 1, d).getDay(); // 0=일
  return addDays(date, wd === 0 ? -6 : 1 - wd);
}

function WeeklyReport({
  today,
  history,
  progress,
  deals,
  ranks,
  keywords,
  settings,
  toast,
}: {
  today: string;
  history: History;
  progress: { done: number; total: number };
  deals: Deal[];
  ranks: RankBook;
  keywords: Keyword[];
  settings: AppSettings;
  toast: (m: string) => void;
}) {
  const start = mondayOf(today);
  const days: string[] = [];
  for (let d = start; d <= today; d = addDays(d, 1)) days.push(d);
  const h = { ...history, [today]: progress };
  const perfect = days.filter((d) => isComplete(h[d])).length;
  const avg = Math.round(
    (days.reduce((a, d) => a + (h[d]?.total ? h[d].done / h[d].total : 0), 0) / Math.max(1, days.length)) * 100,
  );
  const inRange = (x?: string) => !!x && x >= start && x <= today;
  const inq = deals.filter((d) => inRange(d.date)).length;
  const wonList = deals.filter((d) => (d.stage === 'won' || d.stage === 'done') && inRange(d.wonAt));
  const rev = wonList.reduce((a, d) => a + (d.amount ?? 0), 0);
  const done = deals.filter((d) => d.stage === 'done' && inRange(d.doneAt)).length;
  const reviews = deals.filter((d) => d.reviewAsked && inRange(d.doneAt)).length;
  const moves = rankMovesBetween(ranks, keywords, today, start);
  const ups = moves.filter((m) => m.diff > 0);
  const downs = moves.filter((m) => m.diff < 0);
  const [, mm, dd] = start.split('-').map(Number);

  const lines = [
    `📋 ${settings.company || '우리 회사'} 주간 리포트 (${mm}/${dd}~${Number(today.slice(5, 7))}/${Number(today.slice(8))})`,
    '',
    `💰 계약 ${wonList.length}건 · 매출 ${fmtSales(rev)}`,
    `📞 신규 문의 ${inq}건 · 작업 완료 ${done}건 · 후기 요청 ${reviews}건`,
    `✅ 루틴 완벽 달성 ${perfect}/${days.length}일 (평균 ${avg}%)`,
    ups.length ? `📈 순위 상승: ${ups.slice(0, 5).map((m) => `${m.kw}(${m.label} ${rankText(m.prev)}→${rankText(m.cur)})`).join(', ')}` : '📈 순위 상승: 없음',
    downs.length ? `📉 순위 하락: ${downs.slice(-5).map((m) => `${m.kw}(${m.label} ${rankText(m.prev)}→${rankText(m.cur)})`).join(', ')}` : '',
  ].filter((l, i) => i === 1 || l);

  return (
    <section className={card}>
      <SectionTitle icon={Newspaper} title="이번 주 리포트" />
      <div className="grid grid-cols-2 gap-2 text-center">
        <div className="rounded-2xl bg-[#F2F3F5] p-3">
          <p className="text-xl font-extrabold text-emerald-300">{fmtSales(rev)}</p>
          <p className="text-[11px] text-slate-400">계약 {wonList.length}건</p>
        </div>
        <div className="rounded-2xl bg-[#F2F3F5] p-3">
          <p className="text-xl font-extrabold text-slate-50">{inq}건</p>
          <p className="text-[11px] text-slate-400">신규 문의</p>
        </div>
        <div className="rounded-2xl bg-[#F2F3F5] p-3">
          <p className="text-xl font-extrabold text-amber-300">
            {perfect}/{days.length}일
          </p>
          <p className="text-[11px] text-slate-400">루틴 완벽 달성</p>
        </div>
        <div className="rounded-2xl bg-[#F2F3F5] p-3">
          <p className="text-xl font-extrabold text-sky-300">
            ▲{ups.length} <span className="text-rose-300">▼{downs.length}</span>
          </p>
          <p className="text-[11px] text-slate-400">순위 변동 키워드</p>
        </div>
      </div>
      <button
        onClick={async () => toast((await copyText(lines.join('\n'))) ? '주간 리포트를 복사했습니다. 카톡 ‘나와의 채팅’에 붙여넣어 보관하세요.' : '복사에 실패했습니다.')}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#F2F3F5] py-3 font-bold active:scale-95"
      >
        <Copy className="h-4 w-4" /> 카톡용 리포트 복사
      </button>
    </section>
  );
}

/* =========================================================
 *  [탭 5] 3초 메모장
 * ========================================================= */
function MemoTab({
  memos,
  setMemos,
  toast,
}: {
  memos: Memo[];
  setMemos: React.Dispatch<React.SetStateAction<Memo[]>>;
  toast: (m: string) => void;
}) {
  const [text, setText] = useState('');
  const [tag, setTag] = useState(MEMO_TAGS[0].key);
  const [filter, setFilter] = useState<string>('전체');
  const [listening, setListening] = useState(false);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const recRef = useRef<SRLike | null>(null);

  useEffect(() => () => recRef.current?.stop(), []);

  const toggleMic = () => {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const SR = getSpeechRecognition();
    if (!SR) {
      toast('이 브라우저는 음성 인식을 지원하지 않습니다. 키보드의 🎤 받아쓰기 버튼을 이용해 주세요.');
      taRef.current?.focus();
      return;
    }
    const rec = new SR();
    rec.lang = 'ko-KR';
    rec.interimResults = true;
    rec.continuous = false;
    const base = text ? text.trimEnd() + ' ' : '';
    rec.onresult = (e) => {
      let said = '';
      for (let i = 0; i < e.results.length; i++) said += e.results[i][0].transcript;
      setText(base + said);
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed') toast('마이크 권한을 허용해 주세요. (설정 › Safari › 마이크)');
      else if (e.error !== 'aborted' && e.error !== 'no-speech') toast('음성 인식 중 문제가 발생했습니다. 다시 시도해 주세요.');
    };
    rec.onend = () => {
      setListening(false);
      recRef.current = null;
    };
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      toast('음성 인식을 시작하지 못했습니다. 키보드 🎤 받아쓰기를 이용해 주세요.');
    }
  };

  const add = () => {
    const t = text.trim();
    if (!t) return;
    setMemos((l) => [{ id: uid(), text: t, tag, done: false, createdAt: Date.now() }, ...l]);
    setText('');
    taRef.current?.focus();
  };

  const visible = memos
    .filter((m) => filter === '전체' || m.tag === filter)
    .sort((a, b) => Number(a.done) - Number(b.done) || b.createdAt - a.createdAt);
  const doneCount = memos.filter((m) => m.done).length;
  const tagCls = (k: string) => MEMO_TAGS.find((t) => t.key === k)?.cls ?? 'bg-[#F2F3F5] text-slate-300 border-[#E9EAEE]';

  return (
    <div className="space-y-4">
      <section className={card}>
        <SectionTitle icon={StickyNote} title="비서실 3초 메모" />
        <div className="mb-2 flex flex-wrap gap-2">
          {MEMO_TAGS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTag(t.key)}
              className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition ${
                tag === t.key ? t.cls + ' ring-2 ring-[#191919]/30' : 'border-[#E9EAEE] text-slate-400'
              }`}
            >
              {t.key}
            </button>
          ))}
        </div>
        <textarea
          ref={taRef}
          rows={3}
          className={`${input} resize-none`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) add();
          }}
          placeholder="현장 아이디어, 고객 특이사항, 주문할 용품을 바로 적으세요"
        />
        {listening && (
          <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-rose-300">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-400" /> 듣고 있습니다… 말씀이 끝나면 자동으로 멈춥니다.
          </p>
        )}
        <div className="mt-2 grid grid-cols-[auto_1fr] gap-2">
          <button
            onClick={toggleMic}
            className={`flex items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-base font-bold active:scale-95 ${
              listening ? 'bg-rose-500 text-white' : 'bg-[#F2F3F5] text-slate-100'
            }`}
            aria-label="음성으로 메모"
          >
            {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            {listening ? '중지' : '말로'}
          </button>
          <button
            onClick={add}
            className="flex items-center justify-center gap-2 rounded-xl bg-cw py-3.5 text-base font-bold text-[#191919] active:scale-[0.98]"
          >
            <Save className="h-5 w-5" /> 저장
          </button>
        </div>
      </section>

      <section className={card}>
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
          {['전체', ...MEMO_TAGS.map((t) => t.key)].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold ${
                filter === f ? 'bg-cw text-[#191919]' : 'bg-[#F2F3F5] text-slate-300'
              }`}
            >
              {f} {f === '전체' ? memos.length : memos.filter((m) => m.tag === f).length}
            </button>
          ))}
        </div>

        {visible.length === 0 && <p className="py-8 text-center text-sm text-slate-500">아직 메모가 없습니다.</p>}

        <ul className="space-y-2">
          {visible.map((m) => (
            <li key={m.id} className={`flex items-start gap-3 rounded-2xl p-3 ${m.done ? 'bg-[#F2F3F5]/60' : 'bg-[#F2F3F5]'}`}>
              <button
                onClick={() => setMemos((l) => l.map((x) => (x.id === m.id ? { ...x, done: !x.done } : x)))}
                className="mt-0.5 shrink-0"
                aria-label="완료"
              >
                {m.done ? <CircleCheck className="h-7 w-7 text-emerald-400" /> : <Circle className="h-7 w-7 text-slate-500" />}
              </button>
              <div className="min-w-0 flex-1">
                <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${tagCls(m.tag)}`}>{m.tag}</span>
                <p className={`mt-1 whitespace-pre-wrap break-words text-base ${m.done ? 'text-slate-500 line-through' : 'text-slate-100'}`}>
                  {m.text}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  {new Date(m.createdAt).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
              <button onClick={() => setMemos((l) => l.filter((x) => x.id !== m.id))} className="shrink-0 rounded-lg p-2 text-slate-500" aria-label="삭제">
                <Trash2 className="h-5 w-5" />
              </button>
            </li>
          ))}
        </ul>

        {doneCount > 0 && (
          <button
            onClick={() => setMemos((l) => l.filter((m) => !m.done))}
            className="mt-4 w-full rounded-xl border border-rose-400/30 bg-rose-500/10 py-3 font-bold text-rose-200 active:scale-[0.98]"
          >
            완료한 메모 {doneCount}개 지우기
          </button>
        )}
      </section>
    </div>
  );
}

/* =========================================================
 *  [탭 5] 시리 연동 가이드
 * ========================================================= */
function SiriTab({
  toast,
  onSpeakTest,
  iconStyle,
  onIconStyle,
}: {
  toast: (m: string) => void;
  onSpeakTest: () => void;
  iconStyle: IconStyle;
  onIconStyle: (s: IconStyle) => void;
}) {
  const base = `${location.origin}${location.pathname}`;
  const [importText, setImportText] = useState('');

  const shortcuts = [
    { phrase: '비서 브리핑', desc: '앱을 열고 음성 브리핑을 바로 재생합니다.', url: `${base}?action=briefing` },
    { phrase: '약 먹었어', desc: '지금 시간대(아침/점심/저녁) 약 복용을 체크합니다.', url: `${base}?action=medicine` },
    { phrase: '거울샷 완료', desc: '출근 거울샷 촬영 루틴을 완료 처리합니다.', url: `${base}?action=mirror` },
    { phrase: '블로그 완료', desc: '블로그 포스팅 루틴을 완료 처리합니다.', url: `${base}?action=blog` },
  ];

  const copy = async (t: string, label = '링크를 복사했습니다.') => toast((await copyText(t)) ? label : '복사에 실패했습니다.');

  const exportData = async () => {
    const data: Record<string, unknown> = {};
    STORAGE_KEYS.forEach((k) => {
      const raw = localStorage.getItem(SK + k);
      if (raw) data[k] = JSON.parse(raw);
    });
    copy(JSON.stringify(data), '전체 데이터를 복사했습니다. 다른 곳의 [데이터 붙여넣기]에 넣어주세요.');
  };

  const importData = () => {
    try {
      const data = JSON.parse(importText) as Record<string, unknown>;
      const keys = Object.keys(data).filter((k) => STORAGE_KEYS.includes(k));
      if (!keys.length) throw new Error('empty');
      if (!confirm('현재 기기의 데이터를 붙여넣은 데이터로 덮어쓸까요?')) return;
      keys.forEach((k) => localStorage.setItem(SK + k, JSON.stringify(data[k])));
      location.reload();
    } catch {
      toast('데이터 형식이 올바르지 않습니다.');
    }
  };

  return (
    <div className="space-y-4">
      <section className={card}>
        <SectionTitle icon={Smartphone} title="아이폰 시리 연동" />
        <p className="text-sm leading-relaxed text-slate-300">
          아이폰 기본 <b className="text-amber-200">‘단축어’</b> 앱에 아래 링크를 등록하면, “시리야 비서 브리핑”처럼 말로 비서실을 부를 수 있습니다.
        </p>
        <div className="mt-3 rounded-2xl bg-[#F2F3F5] p-3">
          <p className="text-[11px] text-slate-400">감지된 내 앱 주소</p>
          <p className="mt-1 break-all font-mono text-sm text-emerald-300">{base}</p>
        </div>
        <button onClick={onSpeakTest} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#F2F3F5] py-3 font-bold active:scale-95">
          <Volume2 className="h-5 w-5" /> 음성 브리핑 미리 듣기
        </button>
      </section>

      <section className={card}>
        <SectionTitle icon={ClipboardList} title="1분 등록법 (링크형)" />
        <ol className="mb-4 space-y-2 text-sm leading-relaxed text-slate-300">
          <li><b className="text-amber-200">①</b> 아래에서 원하는 명령의 <b>[복사]</b>를 누릅니다.</li>
          <li><b className="text-amber-200">②</b> ‘단축어’ 앱 → 우측 상단 <b>＋</b> → <b>동작 추가</b> → <b>‘URL 열기’</b> 검색·선택</li>
          <li><b className="text-amber-200">③</b> URL 칸에 붙여넣기</li>
          <li><b className="text-amber-200">④</b> 맨 위 단축어 이름을 <b>시리에게 말할 문장</b>(예: 비서 브리핑)으로 바꾸고 완료</li>
          <li><b className="text-amber-200">⑤</b> “시리야, 비서 브리핑” 하고 말해보세요.</li>
        </ol>
        <ul className="space-y-3">
          {shortcuts.map((s) => (
            <li key={s.phrase} className="rounded-2xl border border-[#E9EAEE] bg-[#F2F3F5] p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-extrabold text-amber-200">“시리야, {s.phrase}”</p>
                <button onClick={() => copy(s.url)} className="flex shrink-0 items-center gap-1 rounded-xl bg-cw px-3 py-2 text-sm font-bold text-[#191919] active:scale-95">
                  <Copy className="h-4 w-4" /> 복사
                </button>
              </div>
              <p className="mt-1 text-sm text-slate-300">{s.desc}</p>
              <p className="mt-1 break-all font-mono text-[11px] text-slate-500">{s.url}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={card}>
        <SectionTitle icon={Mic} title="“시리야, 비서 메모” 등록법" />
        <ol className="space-y-2 text-sm leading-relaxed text-slate-300">
          <li><b className="text-amber-200">①</b> 새 단축어 → 동작 <b>‘텍스트 받아쓰기’</b> 추가</li>
          <li><b className="text-amber-200">②</b> 동작 <b>‘URL 인코딩’</b> 추가 (입력: 받아쓴 텍스트)</li>
          <li>
            <b className="text-amber-200">③</b> 동작 <b>‘텍스트’</b> 추가 → 아래 주소를 붙여넣고, 맨 끝에 변수 <b>‘URL 인코딩된 텍스트’</b>를 삽입
          </li>
          <li><b className="text-amber-200">④</b> 동작 <b>‘URL 열기’</b> 추가 (입력: 텍스트)</li>
          <li><b className="text-amber-200">⑤</b> 이름을 <b>비서 메모</b>로 저장 → “시리야, 비서 메모” 후 내용을 말하면 메모장에 자동 저장</li>
        </ol>
        <button onClick={() => copy(`${base}?memo=`)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-cw py-3 font-bold text-[#191919] active:scale-95">
          <Copy className="h-4 w-4" /> 메모용 주소 복사
        </button>
        <p className="mt-2 break-all font-mono text-[11px] text-slate-500">{base}?memo=</p>
        <p className="mt-3 text-xs leading-relaxed text-slate-400">
          약 복용 시간대를 직접 지정하려면 주소 뒤에 <span className="font-mono text-slate-300">&amp;slot=아침</span>을 붙이세요. 메모 분류는{' '}
          <span className="font-mono text-slate-300">&amp;tag=주문</span>처럼 지정할 수 있습니다.
        </p>
      </section>

      <section className={`${card} border-yellow-400/30`}>
        <SectionTitle icon={TriangleAlert} title="꼭 알아두실 점" />
        <ul className="space-y-2 text-sm leading-relaxed text-slate-300">
          <li>• 단축어의 ‘URL 열기’는 <b>사파리</b>로 열립니다. 아이폰은 홈 화면 앱과 사파리의 저장공간이 분리되어 있어, 시리로 체크한 기록은 사파리 쪽에 저장됩니다.</li>
          <li>• 시리를 자주 쓰신다면 <b>사파리에서 이 앱을 즐겨찾기</b>해 그쪽으로 통일해 쓰시는 것을 권장합니다.</li>
          <li>• 아이폰 정책상 음성은 화면을 한 번 터치해야 재생됩니다. 시리로 브리핑을 열면 <b>재생 버튼</b>이 크게 뜹니다.</li>
        </ul>
      </section>

      <section className={card}>
        <SectionTitle icon={Save} title="데이터 옮기기 (홈 화면 앱 ↔ 사파리)" />
        <button onClick={exportData} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#F2F3F5] py-3 font-bold active:scale-95">
          <Copy className="h-4 w-4" /> 이 기기 데이터 복사
        </button>
        <textarea
          rows={3}
          className={`${input} mt-3 resize-none font-mono text-xs`}
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
          placeholder="복사한 데이터를 여기에 붙여넣기"
        />
        <button
          onClick={importData}
          disabled={!importText.trim()}
          className="mt-2 w-full rounded-xl bg-cw py-3 font-bold text-[#191919] active:scale-95 disabled:opacity-40"
        >
          데이터 붙여넣기 (덮어쓰기)
        </button>
      </section>

      <IconStudio iconStyle={iconStyle} onChange={onIconStyle} toast={toast} />
    </div>
  );
}

/* =========================================================
 *  아이폰 바탕화면 아이콘 꾸미기 & 다운로드
 * ========================================================= */
function IconStudio({
  iconStyle,
  onChange,
  toast,
}: {
  iconStyle: IconStyle;
  onChange: (s: IconStyle) => void;
  toast: (m: string) => void;
}) {
  const previews = useMemo(() => {
    const out = {} as Record<IconStyle, string>;
    ICON_STYLES.forEach((s) => (out[s.key] = iconDataUrl(s.key, 240)));
    return out;
  }, []);
  const big = useMemo(() => iconDataUrl(iconStyle, 512), [iconStyle]);

  const download = () => {
    const canvas = renderIconCanvas(iconStyle, 512);
    const save = (href: string, revoke: boolean) => {
      const a = document.createElement('a');
      a.href = href;
      a.download = 'icon-512.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (revoke) setTimeout(() => URL.revokeObjectURL(href), 4000);
      toast('icon-512.png 저장을 시작했습니다. (아이폰은 ‘파일’ 앱 › 다운로드)');
    };
    try {
      canvas.toBlob((blob) => (blob ? save(URL.createObjectURL(blob), true) : save(big, false)), 'image/png');
    } catch {
      save(big, false);
    }
  };

  return (
    <section className={`${card} border-cw/30`}>
      <SectionTitle icon={Sparkles} title="📱 아이폰 바탕화면 아이콘 꾸미기 & 다운로드" />
      <p className="-mt-2 mb-4 text-sm leading-relaxed text-slate-300">
        디자인을 고르면 이 앱의 홈 화면 아이콘으로 바로 적용됩니다. 고른 뒤 사파리 공유 버튼 › <b className="text-amber-200">홈 화면에 추가</b>를 누르세요.
      </p>

      <div className="grid grid-cols-3 gap-3">
        {ICON_STYLES.map((s) => {
          const on = s.key === iconStyle;
          return (
            <button
              key={s.key}
              onClick={() => {
                onChange(s.key);
                toast(`${s.name} 아이콘을 적용했습니다.`);
              }}
              className={`rounded-2xl p-2 text-center transition active:scale-95 ${
                on ? 'bg-cw/15 ring-2 ring-cw' : 'bg-[#F2F3F5]'
              }`}
              aria-pressed={on}
            >
              <img src={previews[s.key]} alt={s.name} className="mx-auto aspect-square w-full rounded-[22%]" />
              <p className={`mt-2 text-[11px] font-bold leading-tight ${on ? 'text-amber-200' : 'text-slate-300'}`}>{s.short}</p>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex items-center gap-4 rounded-2xl bg-[#F2F3F5] p-4">
        <img src={big} alt="선택한 아이콘 512px" className="h-24 w-24 shrink-0 rounded-[22%]" />
        <div className="min-w-0">
          <p className="font-extrabold text-amber-200">{ICON_STYLES.find((s) => s.key === iconStyle)?.name}</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">{ICON_STYLES.find((s) => s.key === iconStyle)?.desc}</p>
          <p className="mt-1 text-[11px] text-slate-500">512×512 PNG · 왼쪽 이미지를 길게 눌러 ‘사진에 저장’도 됩니다.</p>
        </div>
      </div>

      <button
        onClick={download}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#191919] py-3.5 text-base font-extrabold text-white active:scale-[0.98]"
      >
        <Download className="h-5 w-5" /> icon-512.png 다운로드
      </button>

      <div className="mt-4 rounded-2xl border border-yellow-400/30 bg-yellow-500/10 p-3 text-xs leading-relaxed text-yellow-100">
        이미 홈 화면에 추가한 아이콘은 아이폰이 바꿔주지 않습니다. 새 디자인을 쓰려면 기존 아이콘을 길게 눌러 <b>앱 제거</b> 후, 사파리에서 다시 <b>홈 화면에 추가</b>해 주세요. (데이터는 그대로 남습니다)
      </div>
    </section>
  );
}

/* =========================================================
 *  설정 모달
 * ========================================================= */
function SettingsModal({
  settings,
  onSave,
  onClose,
  onOpenCenter,
}: {
  settings: AppSettings;
  onSave: (s: AppSettings) => void;
  onClose: () => void;
  onOpenCenter: () => void;
}) {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [showKey, setShowKey] = useState(false);
  const [test, setTest] = useState('');
  const set = <K extends keyof AppSettings>(k: K, v: AppSettings[K]) => setDraft((d) => ({ ...d, [k]: v }));

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/60 sm:items-center sm:justify-center" onClick={onClose}>
      <div
        className="max-h-[90vh] w-full overflow-y-auto rounded-t-3xl border-t border-[#E9EAEE] bg-white p-5 pb-[calc(env(safe-area-inset-bottom)+20px)] sm:max-w-md sm:rounded-[14px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <p className="flex items-center gap-2 text-lg font-bold">
            <Settings className="h-5 w-5 text-amber-300" /> 비서실 설정
          </p>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-400">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          <button
            onClick={onOpenCenter}
            className="flex w-full items-center justify-between rounded-2xl border border-cw/30 bg-cw/10 p-4 text-left active:scale-[0.98]"
          >
            <span>
              <span className="block font-bold text-amber-200">📱 시리 · 아이콘 · 백업 센터</span>
              <span className="mt-0.5 block text-xs text-slate-400">시리 단축어 등록, 홈 화면 아이콘 꾸미기, 데이터 옮기기</span>
            </span>
            <ChevronDown className="h-5 w-5 -rotate-90 text-amber-200" />
          </button>
          <label className="block">
            <span className="mb-1 block text-sm text-slate-300">업체명</span>
            <input className={input} value={draft.company} onChange={(e) => set('company', e.target.value)} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-slate-300">업력 (년)</span>
            <input
              className={input}
              type="number"
              inputMode="numeric"
              value={draft.years}
              onChange={(e) => set('years', Number(e.target.value) || 0)}
            />
          </label>
          <div>
            <span className="mb-1 block text-sm text-slate-300">위치를 못 찾을 때 보여줄 기본 지역</span>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(CITIES) as CityKey[]).map((c) => (
                <button
                  key={c}
                  onClick={() => set('defaultCity', c)}
                  className={`rounded-xl py-3 font-bold ${draft.defaultCity === c ? 'bg-cw text-[#191919]' : 'bg-[#F2F3F5] text-slate-200'}`}
                >
                  {CITIES[c].name}
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-sm text-slate-300">링크 허브 비밀번호 <span className="text-slate-500">(세무장부·순위노트·자동콜백 연결)</span></span>
            <input className={input} value={draft.hubPin ?? ''} onChange={(e) => set('hubPin', e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder="숫자 6자리" />
          </label>

          <details className="rounded-2xl border border-[#E9EAEE] bg-[#F2F3F5] p-4" open={!!draft.rankWorkerUrl}>
            <summary className="cursor-pointer text-sm font-bold text-slate-300">
              고급 · 네이버 자동화 <span className="font-normal text-slate-500">(선택 · 네이버 등록 필요, 없어도 앱은 그대로 작동)</span>
            </summary>
            <p className="mb-2 mt-3 flex items-center gap-2 text-sm font-bold text-emerald-200">
              <RefreshCw className="h-4 w-4" /> 네이버 순위 자동 체크
            </p>
            <label className="block">
              <span className="mb-1 block text-xs text-slate-400">중계 서버 주소 (Cloudflare Worker)</span>
              <input
                className={input}
                value={draft.rankWorkerUrl ?? ''}
                onChange={(e) => set('rankWorkerUrl', e.target.value)}
                placeholder="https://naver-rank.내계정.workers.dev"
                autoComplete="off"
                inputMode="url"
              />
            </label>
            <label className="mt-3 block">
              <span className="mb-1 block text-xs text-slate-400">내 네이버 블로그 ID 또는 주소</span>
              <input
                className={input}
                value={draft.blogId ?? ''}
                onChange={(e) => set('blogId', e.target.value)}
                placeholder="예: blog.naver.com/linkclean"
                autoComplete="off"
              />
            </label>
            <label className="mt-3 block">
              <span className="mb-1 block text-xs text-slate-400">내 홈페이지 주소</span>
              <input
                className={input}
                value={draft.siteDomain ?? ''}
                onChange={(e) => set('siteDomain', e.target.value)}
                placeholder="예: linkclean.co.kr"
                autoComplete="off"
                inputMode="url"
              />
            </label>
            <button
              onClick={async () => {
                const base = (draft.rankWorkerUrl || '').trim().replace(/\/+$/, '');
                if (!base) return setTest('서버 주소를 입력해 주세요.');
                setTest('연결 확인 중…');
                try {
                  const r = await fetch(base + '/');
                  const d = await r.json();
                  setTest(
                    `✅ 서버 연결 성공\n${d.ready ? '✅' : '❌'} 순위 체크 키 (NAVER_CLIENT_ID / SECRET)\n${
                      d.keywordReady ? '✅' : '❌'
                    } 황금키워드 키 (SEARCHAD_API_KEY / SECRET_KEY / CUSTOMER_ID)`,
                  );
                } catch {
                  setTest('❌ 연결 실패 · 주소를 다시 확인해 주세요.');
                }
              }}
              className={`${btnGhost} mt-3 w-full font-bold`}
            >
              연결 테스트
            </button>
            {test && <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-slate-300">{test}</p>}
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">블로그 ID를 비워두면 블로그 이름에 업체명이 들어간 글을 찾습니다.</p>
          </details>

          <div className="rounded-2xl border border-cw/20 bg-[#F2F3F5] p-4">
            <p className="mb-2 flex items-center gap-2 text-sm font-bold text-amber-200">
              <Sparkles className="h-4 w-4" /> Gemini AI (선택)
            </p>
            <label className="block">
              <span className="mb-1 block text-xs text-slate-400">API 키 — Google AI Studio에서 무료 발급</span>
              <div className="flex gap-2">
                <input
                  className={input}
                  type={showKey ? 'text' : 'password'}
                  value={draft.geminiKey}
                  onChange={(e) => set('geminiKey', e.target.value)}
                  placeholder="AIza..."
                  autoComplete="off"
                />
                <button onClick={() => setShowKey((v) => !v)} className={`${btnGhost} shrink-0 text-xs`}>
                  {showKey ? '숨김' : '보기'}
                </button>
              </div>
            </label>
            <label className="mt-3 block">
              <span className="mb-1 block text-xs text-slate-400">모델명</span>
              <input className={input} value={draft.geminiModel} onChange={(e) => set('geminiModel', e.target.value)} />
            </label>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
              키는 이 기기의 브라우저에만 저장됩니다. 키가 없어도 내장 추천 알고리즘으로 바로 작동합니다.
            </p>
          </div>
        </div>

        <button
          onClick={() => onSave(draft)}
          className="mt-5 w-full rounded-xl bg-cw py-3.5 text-base font-bold text-[#191919] active:scale-[0.98]"
        >
          저장
        </button>
      </div>
    </div>
  );
}

/* =========================================================
 *  ✅ 결재함 (12/21 대표님 "승인할 것만 한곳에 — 제목 한 줄 + [승인]/[보류], 터치 한 번으로")
 *  - 플레이스 소식: [승인] = 허브 placeok 승인(다음 날 08:00 어사이드가 올림)
 *  - 그 밖(서랍 블로그·저녁 보고 승인 요청·회의 확인·사진함 재승인): 허브 /decide 에 기록 → PC 근무가 읽어 처리
 * ========================================================= */
type KjItem = { id: string; kind: 'place' | 'blog' | 'day' | 'meet' | 'photo' | 'carry'; tag: string; title: string; place?: 'jeju' | 'seogwipo' | 'ek'; body?: string; photos?: string[]; link?: string; clip?: string; info?: { k: string; v: string | string[] }[] };
type KjDec = { id: string; decision: 'ok' | 'hold'; at?: string; done?: boolean };
function useKyeol({ today, placeNews, ek, dayRep, status, hubPin, toast }: { today: string; placeNews: PlaceNewsData | null; ek: EkData | null; dayRep: DayReport | null; status: AgentStatus | null; hubPin: string; toast: (m: string) => void }) {
  const [dec, setDec] = useState<KjDec[]>([]);
  const [pok, setPok] = useState<PlaceOkItem[]>([]);
  const [drawer, setDrawer] = useState<{ id: string; title: string }[]>([]);
  const [meets, setMeets] = useState<MeetingItem[]>([]);
  const [carryAsk, setCarryAsk] = useState<{ key: string; title: string; since?: string; info: { k: string; v: string | string[] }[] }[]>([]);
  const [busy, setBusy] = useState('');
  const load = useCallback(() => {
    fetch(`${HUB_BASE}/decide?t=${Date.now()}`, { cache: 'no-store' }).then((r) => r.json()).then((j) => setDec(Array.isArray(j.items) ? j.items : [])).catch(() => {});
    fetch(`${HUB_BASE}/placeok?t=${Date.now()}`, { cache: 'no-store' }).then((r) => r.json()).then((j) => setPok(Array.isArray(j.items) ? j.items : [])).catch(() => {});
    fetch('./data/draft-queue.json?' + Date.now()).then((r) => r.json()).then((d) => setDrawer(((d && d.items) || []).filter((x: any) => x && x.status === 'drawer').map((x: any) => ({ id: String(x.id), title: String(x.title || '') })))).catch(() => {});
    fetchAgentJson<{ items?: MeetingItem[] }>('meetings.json').then((d) => setMeets(d && Array.isArray(d.items) ? d.items.slice(0, 10) : []));
    fetchAgentJson<CarryData>('carry.json').then((d) => setCarryAsk(((d && d.items) || []).filter((x) => (x as { decide?: string }).decide === 'keep-drop' && x.state !== 'done').map((x) => { const y = x as unknown as Record<string, unknown>; const t = (v: unknown) => (typeof v === 'string' && v.trim() ? v : ''); return { key: String(x.key || x.title), title: String((x as { ask?: string }).ask || x.title), since: x.since, info: [{ k: '원래 할 일', v: t(y.title) }, { k: '왜 밀렸나', v: t(y.why) }, { k: '비서실이 하는 일', v: t(y.act) }, { k: '지금까지 결과', v: t(y.result) }, { k: '대표님 할 일', v: t(y.you) }, { k: '시도', v: y.tries ? String(y.tries) + '번' : '' }].filter((r) => r.v) }; })));
  }, []);
  useEffect(() => { load(); const h = () => { if (!document.hidden) load(); }; document.addEventListener('visibilitychange', h); return () => document.removeEventListener('visibilitychange', h); }, [load, today]);
  const items: KjItem[] = [];
  const recent = (d?: string) => !!d && d <= today && daysBetween(d, today) <= 3;
  const pn = placeNews?.items?.[0];
  if (pn && recent(pn.date)) items.push({ id: `pn-${pn.date}-${pn.place || 'jeju'}`, kind: 'place', tag: pn.place === 'seogwipo' ? '플레이스 · 링크클린 서귀포점' : '플레이스 · 링크클린 제주시점', title: pn.title, place: pn.place === 'seogwipo' ? 'seogwipo' : 'jeju', body: pn.body, photos: Array.isArray(pn.photos) ? pn.photos : [], clip: pn.clip });
  if (ek?.place && recent(ek.date)) items.push({ id: `ek-${ek.date}`, kind: 'place', tag: '플레이스 · 이케이클린', title: ek.place.title, place: 'ek', body: ek.place.body, photos: [] });
  const ps = status?.date === today ? status.items?.photobox : undefined;
  if (ps && ps.done === false) items.push({ id: `photo-${today}`, kind: 'photo', tag: '긴급 · 데스크톱 앱에서', title: '사진함 폴더 재승인 — 다 하셨으면 [승인]', info: [{ k: '할 일', v: 'PC의 Claude 데스크톱 앱에서 사진함 폴더 접근을 다시 허락해 주세요. 끝나면 여기서 [승인]만 누르시면 돼요.' }, { k: '상태', v: String((ps as { note?: string }).note || '') }].filter((r) => r.v) });
  carryAsk.forEach((c) => items.push({ id: `carry-${c.key}`, kind: 'carry', tag: '밀린 일 정리' + (c.since ? ' · ' + (daysBetween(c.since, today) + 1) + '일째' : '') + ' · 진행 / 그만', title: c.title, info: c.info }));
  drawer.forEach((d) => items.push({ id: `blog-${d.id}`, kind: 'blog', tag: '블로그 발행 · 서랍 글', title: d.title, link: './post.html?id=' + encodeURIComponent(d.id) }));
  if (dayRep?.date === today) (dayRep.approvals || []).forEach((x, i) => items.push({ id: `day-${today}-${i + 1}`, kind: 'day', tag: '저녁 보고 승인 요청', title: String(x).replace(/^\s*\d+[.)]\s*/, ''), info: [{ k: '요청 전문', v: String(x) }, { k: '오늘 저녁 보고 요약', v: dayRep.headline || '' }, { k: '오늘 끝난 일', v: dayRep.done || [] }, { k: '내일 준비', v: dayRep.tomorrow || [] }].filter((r) => (Array.isArray(r.v) ? r.v.length : r.v)) }));
  meets.filter((m) => m.date && recent(m.date)).forEach((m) => (m.approvals || []).forEach((a, k) => items.push({ id: `meet-${m.id || m.date}-${k + 1}`, kind: 'meet', tag: '회의 결론 확인 · ' + (m.title || '').slice(0, 18), title: String(a), info: [{ k: '회의', v: (m.title || '') + (m.date ? ' (' + m.date.slice(5).replace('-', '/') + ')' : '') }, { k: '요청', v: m.request || '' }, { k: '논의', v: m.discussion || [] }, { k: '결론', v: m.conclusion || '' }, { k: '할 일', v: (m.actions || []).map((q) => (q.who ? q.who + ': ' : '') + q.what + (q.when ? ' (' + q.when + ')' : '')) }].filter((r) => (Array.isArray(r.v) ? r.v.length : r.v)) })));
  const state = (it: KjItem): 'ok' | 'hold' | 'posted' | '' => {
    if (it.kind === 'place') { const p = pok.find((x) => x.id === it.id); if (p?.status === 'posted') return 'posted'; if (p?.status === 'approved') return 'ok'; }
    const d = dec.find((x) => x.id === it.id); return d ? d.decision : '';
  };
  const pending = items.filter((it) => !state(it)).length;
  const post = async (url: string, body: unknown) => {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Hub-Pin': hubPin }, body: JSON.stringify(body) });
    const j = await r.json(); if (!r.ok || !j.ok) throw new Error(j.error || String(r.status)); return j;
  };
  const decide = async (it: KjItem, d: 'ok' | 'hold' | 'undo') => {
    if (!hubPin) { toast('설정(⚙️)에서 허브 비밀번호를 먼저 넣어 주세요.'); return; }
    setBusy(it.id);
    try {
      if (it.kind === 'place' && d === 'ok') { const j = await post(`${HUB_BASE}/placeok`, { approve: { id: it.id, place: it.place, title: it.title, body: it.body, photos: it.photos || [] } }); setPok(j.items || []); }
      else if (it.kind === 'place' && d === 'undo' && state(it) === 'ok') { const j = await post(`${HUB_BASE}/placeok`, { cancel: it.id }); setPok(j.items || []); }
      if (!(it.kind === 'place' && d === 'ok')) { const j = await post(`${HUB_BASE}/decide`, d === 'undo' ? { id: it.id, undo: true } : { id: it.id, kind: it.kind, title: it.title, decision: d }); setDec(j.items || []); }
      toast(it.kind === 'carry' && d !== 'undo' ? (d === 'ok' ? '진행으로 정했어요. 다음 근무가 맨 먼저 처리해요.' : '그만하기로 했어요. 목록에서 지울게요.') : d === 'ok' ? '승인했어요.' : d === 'hold' ? '보류했어요.' : '되돌렸어요.');
    } catch (e) { toast('보내지 못했어요: ' + String((e as Error).message || e)); } finally { setBusy(''); }
  };
  return { items, state, pending, decide, busy, reload: load };
}

function KjDetail({ it }: { it: KjItem }) {
  const [open, setOpen] = useState(false);
  const has = !!(it.body || (it.photos && it.photos.length) || it.clip || (it.info && it.info.length));
  if (it.link && !has) return <a href={it.link} className="kj-more">📄 글 전체 미리보기 (사진 포함) ›</a>;
  if (!has) return null;
  return (
    <div className="kj-detail">
      <button className="kj-more" onClick={() => setOpen(!open)}>{open ? '내용 접기 ▴' : '📄 내용 보기 ▾'}</button>
      {open && (
        <div className="kj-box">
          {it.body && <p className="kj-body">{it.body}</p>}
          {it.photos && it.photos.length > 0 && <Thumbs list={it.photos} />}
          {it.clip && <a href={it.clip} target="_blank" rel="noreferrer" className="kj-link">🎬 영상 미리보기 ›</a>}
          {(it.info || []).map((r, i) => (
            <div key={i} className="kj-row">
              <p className="kj-k">{r.k}</p>
              {Array.isArray(r.v) ? <ul className="kj-ul">{r.v.map((t, j) => <li key={j}>{t}</li>)}</ul> : <p className="kj-v">{r.v}</p>}
            </div>
          ))}
          {it.link && <a href={it.link} className="kj-link">📄 글 전체 미리보기 ›</a>}
        </div>
      )}
    </div>
  );
}

function ApproveTab({ kj }: { kj: ReturnType<typeof useKyeol> }) {
  const [showDone, setShowDone] = useState(false);
  const todo = kj.items.filter((it) => !kj.state(it));
  const done = kj.items.filter((it) => kj.state(it));
  const lab = (s: string, k?: string) => (k === 'carry' ? (s === 'ok' ? '▶ 진행하기로 함' : '🗑 그만하기로 함') : s === 'ok' ? '✅ 승인함' : s === 'posted' ? '✓ 올라감' : '⏸ 보류함');
  return (
    <div className="kj">
      <div className="kj-head">
        <p className="kj-h1">결재함</p>
        <p className="kj-h2">{todo.length ? `결재할 것 ${todo.length}건` : '결재할 것이 없어요 👍'}</p>
      </div>
      {todo.map((it) => (
        <div key={it.id} className={'kj-item' + (it.kind === 'photo' ? ' is-hot' : '')}>
          <p className="kj-tag">{it.tag}</p>
          <p className="kj-title">{it.title}</p>
          <KjDetail it={it} />
          <div className="kj-btns">
            <button disabled={kj.busy === it.id} className="kj-ok" onClick={() => kj.decide(it, 'ok')}>{kj.busy === it.id ? '…' : it.kind === 'carry' ? '▶ 진행' : '승인'}</button>
            <button disabled={kj.busy === it.id} className="kj-hold" onClick={() => kj.decide(it, 'hold')}>{it.kind === 'carry' ? '🗑 그만' : '보류'}</button>
          </div>
        </div>
      ))}
      {done.length > 0 && (
        <button className="kj-donebtn" onClick={() => setShowDone(!showDone)}>처리한 것 {done.length}건 {showDone ? '접기' : '보기'}</button>
      )}
      {showDone && done.map((it) => (
        <div key={it.id} className="kj-item is-done">
          <p className="kj-tag">{it.tag} · {lab(kj.state(it), it.kind)}</p>
          <p className="kj-title">{it.title}</p>
          {kj.state(it) !== 'posted' && <button className="kj-undo" disabled={kj.busy === it.id} onClick={() => kj.decide(it, 'undo')}>되돌리기</button>}
        </div>
      ))}
      <p className="kj-foot">밀린 일: ▶ 진행 = 비서실이 맨 먼저 다시 처리(대표님 할 일이 있으면 아침 보고 맨 위에), 🗑 그만 = 목록에서 지움, 안 누르면 그대로 남아 있어요. 승인·보류는 허브에 바로 저장되고, 비서실 PC 근무가 읽어서 처리해요. 플레이스 소식은 다음 날 아침 8시에 어사이드가 올려요.</p>
    </div>
  );
}

/* =========================================================
 *  메인 App
 * ========================================================= */
const TABS: { key: Tab; label: string; Icon: LucideIcon }[] = [
  { key: 'brief', label: '브리핑', Icon: Newspaper },
  { key: 'approve', label: '결재함', Icon: ClipboardCheck },
  { key: 'routine', label: '총무부', Icon: Wallet },
  { key: 'sales', label: '고객지원팀', Icon: Phone },
  { key: 'keyword', label: '홍보지원팀', Icon: KeyRound },
  { key: 'memo', label: '서랍', Icon: LayoutGrid },
];

/** 이름/분류로 기본 루틴 찾기 (사용자가 수정해도 최대한 찾아냄) */
function findRoutine(routines: Routine[], id: string, words: string[]) {
  return routines.find((r) => r.id === id) ?? routines.find((r) => words.some((w) => (r.title + r.category).includes(w)));
}

export default function App() {
  const today = useToday();

  const [tab, setTab] = useLocal<Tab>('tab', 'brief');
  useEffect(() => { const h = (e: Event) => { const t = (e as CustomEvent).detail as Tab; if (t) { setTab(t); window.scrollTo({ top: 0 }); } }; window.addEventListener('gotab', h); return () => window.removeEventListener('gotab', h); }, [setTab]);
  const [settings, setSettings] = useLocal<AppSettings>('settings', DEFAULT_SETTINGS);
  const iconStyle: IconStyle = ICON_STYLES.some((s) => s.key === settings.iconStyle) ? (settings.iconStyle as IconStyle) : 'vip';
  usePwaSetup(iconStyle);
  const [routines, setRoutines] = useLocal<Routine[]>('routines', DEFAULT_ROUTINES);
  const [day, setDay] = useLocal<RoutineDay>('routineDay', { date: today, checks: {} });
  const [history, setHistory] = useLocal<History>('history', {});
  const [keywords, setKeywords] = useLocal<Keyword[]>('keywords', DEFAULT_KEYWORDS);
  const [ranks, setRanks] = useLocal<RankBook>('ranks', {});
  const [golden, setGolden] = useLocal<Golden | null>('golden', null);
  const [memos, setMemos] = useLocal<Memo[]>('memos', []);
  const [deals, setDeals] = useLocal<Deal[]>('deals', []);
  const [agent, setAgent] = useLocal<AgentDaily | null>('agent', null);
  const [agentRanks, setAgentRanks] = useLocal<AgentRanks | null>('agentRanks', null);
  const [agentStatus, setAgentStatus] = useLocal<AgentStatus | null>('agentStatus', null);
  const [salimClicks, setSalimClicks] = useState<number | null>(null);
  const [bids, setBids] = useLocal<BidsData | null>('bids', null);
  const [grants, setGrants] = useLocal<BidsData | null>('grants', null);
  const [salim, setSalim] = useLocal<SalimStats | null>('salimStats', null);
  const [dayRep, setDayRep] = useLocal<DayReport | null>('dayrep', null);
  const [gRank, setGRank] = useLocal<GoogleData | null>('gRank', null);
  const [placeNews, setPlaceNews] = useLocal<PlaceNewsData | null>('placeNews', null);
  const [ekData, setEkData] = useLocal<EkData | null>('ekData', null);
  const [agentDone, setAgentDone] = useLocal<{ date: string; idx: number[] }>('agentDone', { date: '', idx: [] });
  const [hub, setHub] = useLocal<HubData | null>('hub', null);
  const [hubStatus, setHubStatus] = useState<'' | 'loading' | 'badpin' | 'error'>('');
  const hubPin = settings.hubPin ?? '';
  const loadHub = useCallback(async (pin: string) => {
    if (!pin) return;
    setHubStatus('loading');
    const r = await fetchHub(pin);
    if (r === 'badpin') setHubStatus('badpin');
    else if (!r) setHubStatus('error');
    else {
      setHub(r);
      setHubStatus('');
    }
  }, [setHub]);
  // ?hpin=xxxxxx 로 열면 비밀번호를 이 폰에 저장하고 주소창에서는 지움
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const hp = sp.get('hpin');
    if (!hp) return;
    const pin = hp.replace(/\D/g, '');
    if (pin) setSettings((p) => ({ ...p, hubPin: pin }));
    sp.delete('hpin');
    const q = sp.toString();
    try {
      window.history.replaceState(null, '', window.location.pathname + (q ? '?' + q : '') + window.location.hash);
    } catch {
      /* ignore */
    }
  }, [setSettings]);
  useEffect(() => {
    if (!hubPin) return;
    loadHub(hubPin);
    const onVis = () => document.visibilityState === 'visible' && loadHub(hubPin);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [hubPin, loadHub]);
  const salesStats = useMemo(() => computeSales(deals, today, settings.monthlyTarget ?? 0), [deals, today, settings.monthlyTarget]);
  const salesTodo = salesStats.followUps.length + salesStats.reviewAsks.length + salesStats.todayJobs.length;
  const secJobs = secJobsFor(today);
  const secDone = secJobs.filter((jb) => secJobState(jb, agentStatus, agent, today) === 'done').length;
  const secPct = secJobs.length ? Math.round((secDone / secJobs.length) * 100) : 0;
  const [doneOpen, setDoneOpen] = useState(false); // 12/30 대표님: 오늘 끝난 일을 누르면 무슨 일이 끝났는지 바로 보이게
  const [carryN, setCarryN] = useState(0);
  useEffect(() => { fetchAgentJson<CarryData>('carry.json').then((d) => setCarryN(((d && d.for && d.for <= today && d.items) || []).filter((x) => x.state !== 'done' && !['paused', 'draft', 'closed'].includes(x.state as string) && !(x as { decide?: string }).decide).length)); }, [today]);
  const secRemain = Math.max(0, secJobs.length - secDone) + carryN;
  const _t0 = new Date(); _t0.setHours(0, 0, 0, 0);
  const callsTodayList = (hub?.calls?.events ?? []).filter((c) => hubTime(c.t) >= _t0.getTime());
  const callsToday = callsTodayList.filter((c) => c.k !== '발신').length;
  const missedToday = callsTodayList.filter((c) => c.k === '부재중').length;
  const hubMonthSales = hub?.ledger?.data?.months?.[today.slice(0, 7)]
    ? Object.values(hub.ledger.data.months[today.slice(0, 7)]).reduce((acc, x) => acc + ((x as HubLedgerBiz)?.sales || 0), 0)
    : null;
  const rankMoves = useMemo(() => rankMovesBetween(ranks, keywords, today, today), [ranks, keywords, today]);
  // 12/14 대표님: 매출 칸을 직접 눌러 고치기 — 이 폰에만 저장, 직접 넣은 값이 있으면 그걸 보여 줌
  const [manualSales, setManualSales] = useState<{ m: string; won: number } | null>(() => { try { return JSON.parse(localStorage.getItem('sec_sales_manual') || 'null'); } catch { return null; } });
  const shownSales = manualSales && manualSales.m === today.slice(0, 7) ? manualSales.won : hubMonthSales;
  const editSales = () => {
    const cur = shownSales == null ? '' : String(Math.round(shownSales / 10000));
    const v = window.prompt(`${Number(today.slice(5, 7))}월 매출을 만원 단위로 적어 주세요 (예: 850)\n비우면 자동 집계로 돌아가요`, cur);
    if (v == null) return;
    const n = Number(v.replace(/[^0-9.]/g, ''));
    const next = v.trim() === '' || !n ? null : { m: today.slice(0, 7), won: Math.round(n * 10000) };
    setManualSales(next);
    try { if (next) localStorage.setItem('sec_sales_manual', JSON.stringify(next)); else localStorage.removeItem('sec_sales_manual'); } catch { /* 무시 */ }
  };

  // 날씨 위치: 기본은 휴대폰 현재 위치(자동). 위치 권한이 없으면 설정의 기본 지역으로.
  const [here, setHere] = useLocal<HerePos | null>('here', null);
  const [city, setCity] = useState<PlaceKey>('here');
  const [locating, setLocating] = useState(false);
  const [weatherMap, setWeatherMap] = useState<Partial<Record<PlaceKey, Weather>>>({});
  const [wLoading, setWLoading] = useState(false);
  const [wError, setWError] = useState('');
  const [gLoading, setGLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [showTop, setShowTop] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 500);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const [celebrate, setCelebrate] = useState(false);

  const toastTimer = useRef<number | undefined>(undefined);
  const toast = useCallback((m: string) => {
    setToastMsg(m);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(''), 2400);
  }, []);
  /* ✅ 결재함 (12/21) */
  const kj = useKyeol({ today, placeNews, ek: ekData, dayRep, status: agentStatus, hubPin, toast });
  // 🏢 AI 오피스(EK GROUP 사옥) — 1/2 대표님 "올려". 지시는 결재함 허브에 order-… 로 남겨 낮 근무가 처리
  const [officeOpen, setOfficeOpen] = useState(false);
  const [officeTop, setOfficeTop] = useState(false);
  const sendOrder = useCallback(async (text: string, zone: string) => {
    if (!hubPin) { toast('설정(⚙️)에서 허브 비밀번호를 넣으면 지시가 비서실에 전달돼요.'); return; }
    const r = await fetch(`${HUB_BASE}/decide`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Hub-Pin': hubPin }, body: JSON.stringify({ id: `order-${Date.now()}`, kind: 'order', title: `[AI 오피스·${zone}] ${text}`.slice(0, 200), decision: 'ok' }) });
    if (!r.ok) { toast('지시를 보내지 못했어요. 잠시 뒤 다시 해 주세요.'); return; }
    toast('지시를 비서실에 전달했어요. 낮 근무가 처리해요.');
  }, [hubPin, toast]);

  /* ---------- 자정 자동 초기화 ---------- */
  useEffect(() => {
    if (day.date !== today) setDay({ date: today, checks: {} });
  }, [today, day.date, setDay]);

  const checks = useMemo(() => (day.date === today ? day.checks : {}), [day, today]);
  const progress = useMemo(() => computeProgress(routines, checks), [routines, checks]);
  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;

  // 오늘 달성 기록을 history에 실시간 반영 (지난날 기록은 그대로 보존)
  useEffect(() => {
    if (day.date !== today) return;
    setHistory((h) => {
      const cur = h[today];
      if (cur && cur.done === progress.done && cur.total === progress.total) return h;
      return { ...h, [today]: progress };
    });
  }, [today, day.date, progress, setHistory]);

  const streak = useMemo(() => {
    const h = { ...history, [today]: progress };
    let d = isComplete(h[today]) ? today : addDays(today, -1);
    let s = 0;
    while (isComplete(h[d])) {
      s++;
      d = addDays(d, -1);
    }
    return s;
  }, [history, today, progress]);

  const toggle = useCallback(
    (key: string) => {
      setDay((prev) => {
        const base = prev.date === today ? prev.checks : {};
        return { date: today, checks: { ...base, [key]: !base[key] } };
      });
    },
    [today, setDay],
  );

  /* ---------- 100% 달성 축하 ---------- */
  const prevPct = useRef<number | null>(null);
  useEffect(() => {
    if (prevPct.current !== null && prevPct.current < 100 && pct === 100) setCelebrate(true);
    prevPct.current = pct;
  }, [pct]);
  useEffect(() => {
    if (!celebrate) return;
    const t = window.setTimeout(() => setCelebrate(false), 3500);
    return () => window.clearTimeout(t);
  }, [celebrate]);

  /* ---------- 날씨 ---------- */
  const loadWeather = useCallback(async (c: PlaceKey, pos?: HerePos | null) => {
    setWLoading(true);
    setWError('');
    try {
      const w = await fetchWeather(c, pos);
      setWeatherMap((m) => ({ ...m, [c]: w }));
    } catch {
      setWError('날씨 정보를 불러오지 못했습니다. 네트워크를 확인한 뒤 새로고침을 눌러주세요.');
    } finally {
      setWLoading(false);
    }
  }, []);

  /** 현재 위치를 새로 잡고 그 위치 날씨를 불러옴. 실패하면 기본 지역으로 전환 */
  const locate = useCallback(
    async (silent: boolean) => {
      setLocating(true);
      try {
        const { lat, lon } = await getPosition();
        // 같은 동네(약 1km 이내)면 이름 조회 생략
        const near = here && Math.abs(here.lat - lat) < 0.01 && Math.abs(here.lon - lon) < 0.01;
        const name = near ? here!.name : await placeNameOf(lat, lon);
        const pos: HerePos = { lat, lon, name, at: Date.now() };
        setHere(pos);
        await loadWeather('here', pos);
      } catch (e) {
        const denied = (e as GeolocationPositionError)?.code === 1;
        if (here) {
          // 예전에 잡아둔 위치가 있으면 그걸로
          await loadWeather('here', here);
        } else {
          const fallback = settings.defaultCity ?? 'jeju';
          setCity(fallback);
          if (!silent)
            toast(
              denied
                ? '위치 권한이 꺼져 있어 기본 지역 날씨를 보여드립니다. (아이폰 설정 › 개인정보 보호 › 위치 서비스 › Safari 웹 사이트)'
                : '위치를 찾지 못해 기본 지역 날씨를 보여드립니다.',
            );
        }
      } finally {
        setLocating(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [here, loadWeather, settings.defaultCity, toast],
  );

  // 앱을 열 때 위치를 묻지 않음(아이폰 홈 화면 앱은 매번 권한을 다시 물어서, v38).
  // 예전에 잡아둔 위치가 있으면 그 날씨, 없으면 기본 지역 날씨. 위치는 '📍 내 위치'를 누를 때만 새로 잡음.
  const located = useRef(false);
  useEffect(() => {
    if (located.current) return;
    located.current = true;
    if (here) loadWeather('here', here);
    else setCity(settings.defaultCity ?? 'jeju');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (city === 'here') return; // 내 위치는 locate()가 담당
    const w = weatherMap[city];
    if (!w || Date.now() - w.fetchedAt > 10 * 60 * 1000) loadWeather(city);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city, loadWeather]);

  const weather = weatherMap[city] ?? null;

  /* ---------- 황금키워드 ---------- */
  /* ---------- 🤵 비서 자동 업무 결과 불러오기 (앱을 열 때·다시 볼 때마다) ---------- */
  useEffect(() => {
    const load = async () => {
      const [d, r, st, bd, gg, pn] = await Promise.all([
        fetchAgentJson<AgentDaily>('today.json'),
        fetchAgentJson<AgentRanks>('ranks.json'),
        fetchAgentJson<AgentStatus>('status.json'),
        fetchAgentJson<BidsData>('bids.json'),
        fetchAgentJson<GoogleData>('google.json'),
        fetchAgentJson<PlaceNewsData>('place-news.json'),
      ]);
      fetchAgentJson<BidsData>('grants.json').then((x) => x && x.date && setGrants(x));
      fetchAgentJson<SalimStats>('salim.json').then((x) => x && setSalim({ stats: x.stats }));
      fetchAgentJson<EkData>('ek.json').then((x) => x && x.date && setEkData(x));
      fetchAgentJson<DayReport>('day-report.json').then((x) => x && x.date && setDayRep(x));
      // 12/14 대표님: 첫 화면에 '살림 클릭수(어제)' — metrics.json 어제 칸(살림 링크 클릭 합)
      fetchAgentJson<{ days?: Record<string, any> }>('metrics.json').then((x) => {
        const yd = new Date(Date.now() + 9 * 3600e3 - 864e5).toISOString().slice(0, 10);
        const dd = x?.days?.[yd]; if (!dd) return setSalimClicks(null);
        const ch = dd.ch || {}; const a = ch['salim-threads']?.clicks, b = ch['salim-blog']?.clicks, c = dd.coupang?.clicks;
        const vals = [a, b].filter((v) => typeof v === 'number') as number[];
        setSalimClicks(vals.length ? vals.reduce((p, q) => p + q, 0) : typeof c === 'number' ? c : null);
      });
      if (d && d.date) setAgent(d);
      if (r && r.byDate) setAgentRanks(r);
      if (st && st.date) setAgentStatus(st);
      if (bd && bd.date) setBids(bd);
      if (gg && gg.byDate) setGRank(gg);
      if (pn && pn.items) setPlaceNews(pn);
    };
    load();
    const onVis = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [setAgent, setAgentRanks, setAgentStatus, setBids, setGRank, setPlaceNews]);

  // 비서가 리서치한 황금키워드가 오늘 것이면 그걸 우선 사용
  useEffect(() => {
    if (!agent || agent.date !== today || !agent.golden?.length) return;
    if (golden?.source === 'agent' && golden.date === today) return;
    const keywords = agent.golden.slice(0, 3).map((g) => ({ kw: g.kw, reason: g.reason }));
    const titles = agent.blog
      ? [{ title: agent.blog.title, intro: String(agent.blog.body || agent.blog.note || '').split(/\n\s*\n/)[0].slice(0, 220) }, ...makeLocalTitles(keywords.slice(1), today, null, settings, 'agent')]
      : makeLocalTitles(keywords, today, null, settings, 'agent');
    setGolden({ date: today, source: 'agent', keywords, titles });
  }, [agent, today, golden, settings, setGolden]);

  // 비서가 PC로 직접 검색한 네이버 순위를 키워드 기록에 반영 (대표님이 직접 고친 칸은 건드리지 않음)
  useEffect(() => {
    if (!agentRanks?.byDate) return;
    setRanks((book) => {
      let changed = false;
      const next: RankBook = { ...book };
      Object.entries(agentRanks.byDate ?? {}).forEach(([date, byKw]) => {
        Object.entries(byKw).forEach(([kwText, v]) => {
          const kw = keywords.find((k) => normKw(k.text) === normKw(kwText));
          if (!kw) return;
          const dayRec = { ...(next[date] ?? {}) };
          const rec: RankRec = { ...(dayRec[kw.id] ?? {}), auto: { ...(dayRec[kw.id]?.auto ?? {}) } };
          (['blog', 'web'] as const).forEach((f) => {
            const val = v[f];
            if (typeof val !== 'number') return;
            const manual = rec[f] !== undefined && rec.auto?.[f] !== true;
            if (manual || rec[f] === val) return;
            rec[f] = val;
            rec.auto![f] = true;
            changed = true;
          });
          dayRec[kw.id] = rec;
          next[date] = dayRec;
        });
      });
      return changed ? next : book;
    });
  }, [agentRanks, keywords, setRanks]);

  // 하루에 한 번, 날씨가 로드되면 내장 알고리즘으로 자동 생성
  useEffect(() => {
    if (golden && golden.date === today) return;
    if (!weather && !wError) return;
    setGolden(localGolden(today, weather, settings, ''));
  }, [today, golden, weather, wError, settings, setGolden]);

  const generateGolden = useCallback(
    async (mode: GoldenMode, silent = false) => {
      const w = weatherMap[city] ?? weatherMap.here ?? weatherMap.jeju ?? null;
      const tracked = keywords.map((k) => k.text);
      if (mode === 'local') {
        setGolden(localGolden(today, w, settings, uid()));
        toast('새로운 추천을 준비했습니다.');
        return;
      }
      setGLoading(true);
      try {
        if (mode === 'data') {
          const g = await dataGolden(today, w, settings, tracked);
          setGolden(g);
          if (!silent) toast(`📊 실제 검색량 데이터로 황금키워드를 골랐습니다. (후보 ${g.pool?.length ?? 0}개)`);
        } else if (golden?.source === 'data' && golden.date === today) {
          // 데이터 키워드는 유지하고 제목·도입부만 AI로 다시 작성
          const ai = await geminiGolden(today, w, settings, tracked, golden.keywords);
          setGolden({ ...golden, titles: ai.titles, titleBy: 'ai' });
          toast('Gemini AI가 데이터 키워드로 제목을 다시 썼습니다.');
        } else {
          setGolden(await geminiGolden(today, w, settings, tracked));
          toast('Gemini AI가 오늘의 황금키워드를 생성했습니다.');
        }
      } catch (e) {
        if (silent) return;
        const msg = e instanceof Error ? e.message : '';
        if (mode === 'data') toast(`데이터 조회 실패: ${msg || '서버 설정을 확인해 주세요.'}`);
        else {
          setGolden(localGolden(today, w, settings, uid()));
          toast('AI 생성에 실패해 내장 추천으로 대체했습니다. API 키·모델명을 확인해 주세요.');
        }
      } finally {
        setGLoading(false);
      }
    },
    [weatherMap, city, today, settings, keywords, golden, setGolden, toast],
  );

  // 중계 서버가 설정돼 있으면 하루 한 번 실제 검색량 데이터로 자동 갱신 (실패하면 조용히 내장 추천 유지)
  const dataTried = useRef('');
  useEffect(() => {
    if (!settings.rankWorkerUrl?.trim() || dataTried.current === today) return;
    if (golden?.source === 'data' && golden.date === today) return;
    if (!weather && !wError) return;
    dataTried.current = today;
    generateGolden('data', true);
  }, [today, settings.rankWorkerUrl, golden, weather, wError, generateGolden]);

  /* ---------- 순위 기록 ---------- */
  const setRank = useCallback(
    (kwId: string, field: RankField, v: number | undefined) => {
      setRanks((book) => {
        const dayRec = { ...(book[today] ?? {}) };
        const rec: RankRec = { ...(dayRec[kwId] ?? {}) };
        if (v === undefined) delete rec[field];
        else rec[field] = v;
        if (rec.auto) rec.auto = { ...rec.auto, [field]: false };
        dayRec[kwId] = rec;
        return { ...book, [today]: dayRec };
      });
    },
    [today, setRanks],
  );

  const applyAutoRanks = useCallback(
    (kwId: string, r: AutoRankResult) => {
      setRanks((book) => {
        const dayRec = { ...(book[today] ?? {}) };
        const rec: RankRec = { ...(dayRec[kwId] ?? {}), auto: { ...(dayRec[kwId]?.auto ?? {}) } };
        if (r.blog) {
          rec.blog = r.blog.rank;
          rec.auto!.blog = true;
        }
        if (r.web) {
          rec.web = r.web.rank;
          rec.auto!.web = true;
        }
        dayRec[kwId] = rec;
        return { ...book, [today]: dayRec };
      });
    },
    [today, setRanks],
  );

  /* ---------- 음성 브리핑 ---------- */
  const [speaking, setSpeaking] = useState(false);
  const [briefPrompt, setBriefPrompt] = useState(false);

  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.getVoices(); // iOS/Chrome 음성 목록 미리 로드
    const h = () => synth.getVoices();
    synth.addEventListener?.('voiceschanged', h);
    return () => {
      synth.removeEventListener?.('voiceschanged', h);
      synth.cancel();
    };
  }, []);

  const buildBriefing = () => {
    const h = new Date().getHours();
    const hello = h < 11 ? '좋은 아침입니다' : h < 18 ? '좋은 오후입니다' : '오늘 하루도 수고 많으셨습니다';
    const parts: string[] = [`대표님, ${hello}.`];
    const w = weatherMap[city] ?? null;
    if (w) {
      parts.push(
        `오늘 ${w.placeName} 기온은 ${Math.round(w.temp)}도, 습도는 ${w.humidity}퍼센트, ${weatherInfo(w.code).label}이며 강수 확률은 최고 ${w.popMax}퍼센트입니다.`,
      );
      parts.push(`청소 현장 컨디션은 ${CONDITION[weatherKind(w)].label.replace(/·/g, ', ').replace(/\//g, ' 및 ')} 단계입니다.`);
    } else {
      parts.push('날씨 정보는 아직 불러오는 중입니다.');
    }
    if (agent && agent.date === today) {
      if (agent.headline) parts.push(agent.headline);
      if (agent.blog) parts.push(`오늘 올릴 블로그 초안 '${agent.blog.title}'을 준비해 두었습니다.`);
      if (agent.threads) parts.push('스레드 글도 준비되어 있습니다.');
    }
    const st = salesStats;
    if (st.target > 0)
      parts.push(`이번 달 계약 매출은 ${fmtSales(st.revenue)}으로 목표의 ${st.pct}퍼센트입니다.${st.pct < 100 ? ` 남은 기간 하루 평균 ${fmtSales(st.needPerDay)}이 필요합니다.` : ' 목표를 달성하셨습니다. 축하드립니다.'}`);
    else if (st.revenue > 0) parts.push(`이번 달 계약 매출은 ${fmtSales(st.revenue)}입니다.`);
    if (st.todayJobs.length) parts.push(`오늘 예정된 작업은 ${st.todayJobs.length}건입니다.`);
    if (st.followUps.length) parts.push(`견적 후 연락이 필요한 고객이 ${st.followUps.length}명 있습니다.`);
    if (st.reviewAsks.length) parts.push(`후기 요청을 보낼 고객이 ${st.reviewAsks.length}명 있습니다.`);
    const up = rankMoves.filter((m) => m.diff > 0);
    if (up.length) parts.push(`네이버 순위가 오른 키워드는 ${up.slice(0, 2).map((m) => m.kw).join(', ')} 등 ${up.length}개입니다.`);
    const left = routines.filter((r) => routineUnits(r).some((u) => !checks[u]));
    if (left.length === 0) parts.push(`오늘 루틴은 모두 완료하셨습니다. ${streak}일 연속 달성 중입니다.`);
    else
      parts.push(
        `아직 완료하지 않은 오늘 루틴은 ${left.length}건이며, ${left
          .slice(0, 3)
          .map((r) => r.title.replace(/\//g, ', '))
          .join(', ')} 등이 남아 있습니다.`,
      );
    if (golden?.keywords.length) parts.push(`오늘 추천하는 황금키워드는 ${golden.keywords.map((k) => k.kw).join(', ')}입니다.`);
    const memoLeft = memos.filter((m) => !m.done).length;
    if (memoLeft) parts.push(`처리하지 않은 메모가 ${memoLeft}건 있습니다.`);
    parts.push('오늘도 활기찬 하루 되십시오!');
    return parts.join(' ');
  };

  const toggleSpeak = () => {
    setBriefPrompt(false);
    if (speaking) {
      window.speechSynthesis?.cancel();
      setSpeaking(false);
      return;
    }
    const ok = speakKo(buildBriefing(), () => setSpeaking(false));
    if (ok) setSpeaking(true);
    else toast('이 브라우저는 음성 브리핑을 지원하지 않습니다.');
  };

  /* ---------- 시리(단축어) URL 파라미터 처리 ---------- */
  const urlHandled = useRef(false);
  useEffect(() => {
    if (urlHandled.current) return;
    urlHandled.current = true;
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    const memo = params.get('memo');
    if (!action && memo === null) return;

    const markDone = (key: string) =>
      setDay((prev) => {
        const base = prev.date === today ? prev.checks : {};
        return { date: today, checks: { ...base, [key]: true } };
      });

    const doneRoutine = (id: string, words: string[], label: string) => {
      const r = findRoutine(routines, id, words);
      if (!r) return toast(`'${label}' 루틴을 찾지 못했습니다. 루틴 탭에서 확인해 주세요.`);
      routineUnits(r).forEach(markDone);
      setTab('routine');
      toast(`✅ ${r.title} — 완료 처리했습니다.`);
    };

    if (action === 'briefing') {
      setTab('brief');
      setBriefPrompt(true);
    } else if (action === 'medicine') {
      try { sessionStorage.setItem('medNow', params.get('slot') || '*'); } catch { /* */ }
      setTab('health');
    } else if (action === 'health') {
      setTab('health');
    } else if (action === 'approve') {
      setTab('approve'); // 12/25 아침 브리핑 위젯 '결재 대기' 누르면 결재함으로
    } else if (action === 'brief') {
      setTab('brief');
    } else if (action === 'mirror') {
      doneRoutine('r1', ['거울'], '출근 거울샷');
    } else if (action === 'blog') {
      doneRoutine('r3', ['블로그'], '블로그 포스팅');
    }

    if (memo !== null) {
      const t = memo.trim();
      if (t) {
        const tagParam = params.get('tag');
        const tag = MEMO_TAGS.some((m) => m.key === tagParam) ? (tagParam as string) : '할 일';
        setMemos((l) => [{ id: uid(), text: t, tag, done: false, createdAt: Date.now() }, ...l]);
        setTab('memo');
        toast('📝 비서실 메모장에 저장했습니다.');
      } else toast('메모 내용이 비어 있습니다.');
    }

    // 새로고침 시 중복 실행 방지: 주소창 정리
    window.history.replaceState(null, '', window.location.pathname + window.location.hash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- 헤더 문구 ---------- */
  const [yy, mm, dd] = today.split('-').map(Number);
  const weekday = WEEKDAYS[new Date(yy, mm - 1, dd).getDay()];
  const hour = new Date().getHours();
  const greeting =
    hour < 5
      ? '늦은 시간까지 고생 많으십니다'
      : hour < 11
        ? '좋은 아침입니다'
        : hour < 14
          ? '점심은 챙기셨습니까'
          : hour < 18
            ? '좋은 오후입니다'
            : '오늘 하루도 수고 많으셨습니다';
  const subLine =
    secPct === 100 ? '오늘 비서실 업무를 모두 마쳤습니다.' : `오늘 끝난 일 ${secDone}건, 남은 일은 대표님 ${kj.pending}건 · 비서실 ${secRemain}건이에요.`;

  const remaining = progress.total - progress.done;

  return (
    <div className="min-h-screen bg-[#F2F3F5] font-sans text-[#191919] antialiased">
      <style>{`
        @keyframes aisec-fall { 0% { transform: translateY(-10vh) rotate(0deg); opacity: 1; } 100% { transform: translateY(110vh) rotate(720deg); opacity: 0.9; } }
        @keyframes aisec-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
        @keyframes aisec-pop { 0% { transform: scale(.6); opacity: 0; } 60% { transform: scale(1.08); opacity: 1; } 100% { transform: scale(1); } }
        html, body { background: #F2F3F5; font-feature-settings: 'tnum'; } .font-num { font-weight: 900 !important; letter-spacing: -0.03em; } html, body { overscroll-behavior-y: none; -webkit-tap-highlight-color: transparent; }
      `}</style>

      {/* 헤더 — 노란 바탕 + 오늘 업무 링 */}
      <header className={`relative overflow-hidden lux-head rounded-b-[32px] bg-cw px-4 ${tab === 'brief' ? 'pb-6' : 'pb-4'} pt-[calc(env(safe-area-inset-top)+12px)] text-[#191919]`}>
        <img src="assets/logo-256.png" alt="" aria-hidden="true" className="lux-mark" />
        <div className="relative mx-auto max-w-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img src="assets/logo-96.png" alt="링크클린" className="lux-logo" width={30} height={30} />
              <span className="lux-chip rounded-full bg-[#191919] px-2.5 py-1 text-[11px] font-extrabold tracking-tight text-cw">링크 미래전략실</span>
              <span className="text-[15px] font-extrabold tracking-tight">
                {mm}.{dd} ({weekday})
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {weather && (
                <button onClick={() => setTab('brief')} className="flex items-center gap-1 lux-btn rounded-full bg-white/70 px-2.5 py-1.5 text-[13px] font-extrabold">
                  {(() => {
                    const { Icon } = weatherInfo(weather.code);
                    return <Icon className="h-4 w-4" />;
                  })()}
                  {Math.round(weather.temp)}°
                </button>
              )}
              <button onClick={() => setShowSettings(true)} className="lux-btn rounded-full bg-white/70 p-2 active:scale-95" aria-label="설정">
                <Settings className="h-5 w-5" />
              </button>
            </div>
          </div>

          {tab === 'brief' && (
          <>
          {/* 링 */}
          <div className="relative mx-auto mt-3 h-[212px] w-[212px]">
            <svg viewBox="0 0 212 212" className="h-full w-full -rotate-90">
              <circle cx="106" cy="106" r="92" fill="#FFFDF8" />
              <circle cx="106" cy="106" r="92" fill="none" stroke="#ECE4D3" strokeWidth="14" />
              <circle
                cx="106"
                cy="106"
                r="92"
                fill="none"
                stroke="#B8955C"
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 92}
                strokeDashoffset={2 * Math.PI * 92 * (1 - Math.min(100, secPct) / 100)}
                style={{ transition: 'stroke-dashoffset .8s ease' }}
              />
            </svg>
            <button onClick={() => setDoneOpen(true)} className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[13px] font-bold text-[#6B6E76]">① 오늘 끝난 일</span>
              <span className="lux-ink font-num text-[56px] font-black leading-[60px] tracking-tighter tabular-nums">{secDone}</span>
              <span className="mt-1 rounded-full bg-cw-soft px-2.5 py-0.5 text-[12px] font-extrabold">② 남은 일 대표 {kj.pending} · 비서실 {secRemain}</span>
            </button>
            {doneOpen && (
              <div onClick={() => setDoneOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 80, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', background: 'rgba(0,0,0,.45)' }}>
                <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 520, maxHeight: '82vh', overflowY: 'auto', borderRadius: '22px 22px 0 0', background: '#FFFDF8', padding: '16px 20px 32px', textAlign: 'left' }}>
                  <div style={{ margin: '0 auto 12px', height: 6, width: 40, borderRadius: 3, background: '#E3DCCB' }} />
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                    <b style={{ fontSize: 18, color: '#191919' }}>오늘 비서실이 한 일</b>
                    <button onClick={() => setDoneOpen(false)} style={{ borderRadius: 999, background: '#EFE8DA', padding: '4px 12px', fontSize: 13, fontWeight: 700, color: '#6B6E76' }}>닫기</button>
                  </div>
                  {(['done', 'fail', 'wait'] as const).map((st) => {
                    const list = secJobs.filter((jb) => secJobState(jb, agentStatus, agent, today) === st);
                    if (!list.length) return null;
                    const head = st === 'done' ? `✅ 끝난 일 ${list.length}건` : st === 'fail' ? `⚠️ 못 한 일 ${list.length}건` : `⏳ 아직 할 차례가 안 된 일 ${list.length}건`;
                    return (
                      <div key={st} style={{ marginBottom: 16 }}>
                        <div style={{ marginBottom: 8, fontSize: 14, fontWeight: 800, color: '#8A6A3C' }}>{head}</div>
                        {list.map((jb) => {
                          const it = agentStatus && agentStatus.date === today ? (jb.keys || [jb.key]).map((k) => agentStatus.items?.[k]).find(Boolean) : undefined;
                          const note = String(it?.note || '').split(/ · |\n/)[0].replace(/[A-Za-z0-9_\-]+\.(json|md|html|js)[·, ]*/g, '').replace(/\s{2,}/g, ' ').trim().slice(0, 90);
                          return (
                            <div key={jb.key} style={{ marginBottom: 8, borderRadius: 14, background: '#fff', padding: '12px 14px', boxShadow: '0 1px 3px rgba(0,0,0,.06)' }}>
                              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
                                <b style={{ fontSize: 15, color: '#191919' }}>{jb.label}</b>
                                <span style={{ flexShrink: 0, fontSize: 12, color: '#9A8F84' }}>{(it?.at || jb.when || '').slice(-5)}</span>
                              </div>
                              {note && <div style={{ marginTop: 4, fontSize: 13, lineHeight: '19px', color: '#55585F' }}>{note}</div>}
                              {st === 'fail' && it?.fix?.you && <div style={{ marginTop: 4, fontSize: 13, fontWeight: 700, color: '#D9480F' }}>대표님 할 일: {it.fix.you}</div>}
                              {it?.url && <a href={it.url} target="_blank" rel="noreferrer" style={{ display: 'inline-block', marginTop: 4, fontSize: 13, fontWeight: 700, color: '#E8590C' }}>결과 보기 ›</a>}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {/* 떠 있는 버블 */}
            {false && (
              <button
                onClick={() => window.scrollTo({ top: 520, behavior: 'smooth' })}
                className="absolute -left-3 top-6 grid h-[58px] w-[58px] place-items-center rounded-full bg-white text-center shadow-[0_4px_12px_rgba(0,0,0,0.12)] active:scale-95"
                style={{ animation: 'aisec-float 2.6s ease-in-out infinite' }}
              >
                <span className="text-[10px] font-bold leading-3 text-[#6B6E76]">
                  남은 일
                  <br />
                  <b className="text-[17px] leading-5 text-[#191919]">{secJobs.length - secDone}</b>
                </span>
              </button>
            )}
            <button
              onClick={() => setTab('sales')}
              className="absolute -left-4 top-6 grid h-[58px] w-[58px] place-items-center rounded-full bg-[#191919] text-center shadow-[0_4px_12px_rgba(0,0,0,0.18)] active:scale-95"
              style={{ animation: 'aisec-float 3.3s ease-in-out infinite 1.2s' }}
            >
              <span className="text-[10px] font-bold leading-3 text-white/70">
                오늘 전화
                <br />
                <b className="text-[15px] leading-5 text-cw">{callsToday}</b>
              </span>
            </button>
            {missedToday > 0 && (
              <button
                onClick={() => setTab('sales')}
                className="absolute -right-4 bottom-6 grid h-[58px] w-[58px] place-items-center rounded-full bg-[#F04438] text-center shadow-[0_4px_12px_rgba(0,0,0,0.18)] active:scale-95"
                style={{ animation: 'aisec-float 2.8s ease-in-out infinite .8s' }}
              >
                <span className="text-[10px] font-bold leading-3 text-white/80">
                  부재중
                  <br />
                  <b className="text-[17px] leading-5 text-white">{missedToday}</b>
                </span>
              </button>
            )}
          </div>

          {/* 3칸 숫자 */}
          <div className="mt-4 grid grid-cols-4 divide-x divide-[#191919]/10 lux-stat rounded-[20px] bg-white/60 py-3 text-center">
            <button onClick={editSales}>
              <p className="text-[11px] font-bold text-[#6B6E76]">{mm}월 매출 ✏️</p>
              <p className="mt-0.5 text-[16px] font-black tracking-tight">{shownSales == null ? '-' : fmtWon(shownSales)}</p>
            </button>
            <button onClick={() => setTab('sales')}>
              <p className="text-[11px] font-bold text-[#6B6E76]">오늘 전화</p>
              <p className="mt-0.5 text-[16px] font-black tracking-tight">{callsToday}통</p>
            </button>
            <button onClick={() => setTab('keyword')}>
              <p className="text-[11px] font-bold text-[#6B6E76]">순위 변동</p>
              <p className="mt-0.5 text-[16px] font-black tracking-tight">
                {rankMoves.filter((m) => m.diff > 0).length}
                <span className="text-[#14B86A]">▲</span> {rankMoves.filter((m) => m.diff < 0).length}
                <span className="text-[#F04438]">▼</span>
              </p>
            </button>
            <button onClick={() => window.open('./review.html', '_self')}>
              <p className="text-[11px] font-bold text-[#6B6E76]">살림 클릭(어제)</p>
              <p className="mt-0.5 text-[16px] font-black tracking-tight">{salimClicks == null ? '-' : salimClicks}</p>
            </button>
          </div>

          <p className="mt-3 px-1 text-[14px] font-bold leading-snug">
            대표님, {greeting}. <span className="font-medium text-[#45474D]">{subLine}</span>
          </p>

          <div className="mt-3 grid grid-cols-[auto_1fr] items-stretch gap-2">
            <div className="flex min-w-[118px] flex-col justify-center rounded-[18px] bg-[#191919] px-3.5 py-2 leading-tight text-white" aria-label="오늘 날짜와 날씨">
              <span className="text-[14px] font-extrabold">{(() => { const d = new Date(); return `${d.getMonth() + 1}월 ${d.getDate()}일 (${'일월화수목금토'[d.getDay()]})`; })()}</span>
              <span className="mt-0.5 truncate text-[12px] font-bold text-[#FFD9B0]">{weather ? `${weather.placeName || '제주'} ${weatherInfo(weather.code).label} ${Math.round(weather.temp)}°` : '날씨 불러오는 중'}</span>
            </div>
            <a
              href="./office.html"
              className="group relative flex items-center gap-3 overflow-hidden rounded-[18px] border-2 border-[#191919] bg-[#191919] px-3 py-2 text-left shadow-[0_4px_0_#7a5c00] active:translate-y-[2px] active:shadow-[0_2px_0_#7a5c00]"
              aria-label="전략기획실 열기"
            >
              <span className="pointer-events-none absolute inset-[3px] rounded-[14px] border border-cw/50" />
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cw text-[18px] leading-none">🏛️</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[9px] font-extrabold tracking-[0.18em] text-cw/80">LINK STRATEGY</span>
                <span className="block truncate text-[18px] font-black leading-6 tracking-tight text-cw">전략기획실</span>
              </span>
              <span className="text-[18px] font-black text-cw">›</span>
            </a>
          </div>
          <div className="mt-3">
            <BuildingView imgBase="./assets/office/" mode="card" onExpand={() => { setOfficeOpen(true); window.scrollTo({ top: 0 }); }} />
          </div>
          </>
          )}
        </div>
      </header>

      {/* 본문 */}
      <main className="mx-auto mt-3 max-w-md px-3 pb-[calc(env(safe-area-inset-bottom)+96px)]">
        {tab === 'brief' && (
          <BriefingTab
            city={city}
            setCity={(c) => {
              setCity(c);
              if (c === 'here') locate(false);
            }}
            hereName={here?.name ?? ''}
            locating={locating}
            weather={weather}
            loading={wLoading}
            error={wError}
            onRefresh={() => (city === 'here' ? locate(false) : loadWeather(city))}
            month={mm}
            progress={progress}
            streak={streak}
            golden={golden}
            goTab={setTab}
            top={
              <>
                <UrgentLines status={agentStatus} today={today} />
                {kj.pending > 0 && (
                  <button className="kj-jump" onClick={() => { setTab('approve'); window.scrollTo({ top: 0 }); }}>
                    <span>✅ 결재할 것 <b>{kj.pending}건</b></span><span>결재함 ›</span>
                  </button>
                )}
                <div id="sec-top" className="space-y-2">
                  <Section id="sec-inbox" label="🔔 오늘 알림">
                    <InboxCard status={agentStatus} bids={bids} grants={grants} dayRep={dayRep} agent={agent} placeNews={placeNews} ek={ekData} today={today} />
                  </Section>
                  <Section id="sec-blogpv" label="📖 이번 주 블로그 글">
                    <BlogPreviewCard today={today} />
                  </Section>
                  {dayRep?.date === today && (
                    <Section id="sec-dayrep" label="🌙 비서실장 저녁 보고">
                      <DayReportCard rep={dayRep} today={today} />
                    </Section>
                  )}
                  <Section id="sec-meet" label="🗣 비서진 회의">
                    <MeetingCard today={today} />
                  </Section>
                <Section id="sec-work" label="📋 오늘 비서실 보고">
                  <AgentCard
                    agent={agent}
                    status={agentStatus}
                    today={today}
                    toast={toast}
                    doneTodos={agentDone.date === agent?.date ? agentDone.idx : []}
                    onDoneTodo={(i) =>
                      setAgentDone((p) => {
                        const base = p.date === agent?.date ? p.idx : [];
                        return { date: agent?.date ?? '', idx: base.includes(i) ? base.filter((x) => x !== i) : [...base, i] };
                      })
                    }
                  />
                </Section>
                <Section id="sec-promo" label="📣 홍보">
                  <PromoFeedCard status={agentStatus} today={today} />
                </Section>
                <Section id="sec-naver" label="📲 네이버에 대표님이 올릴 것">
                  <PlaceNewsCard data={placeNews} toast={toast} hubPin={hubPin} />
                  <EkCard data={ekData} toast={toast} today={today} hubPin={hubPin} />
                  <NaverJump />
                </Section>
                <Section id="sec-money" label="📋 입찰·공고">
                  <BidsCard bids={bids} today={today} />
                </Section>
                <Section id="sec-flight" label="✈️ 항공권 지켜보기">
                  <FlightCard />
                </Section>
                <Section id="sec-archive" label="🗂 보고함·보관함">
                  <ArchiveBox today={today} />
                </Section>
                </div>
              </>
            }
            bottom={null && (
              <WeeklyReport
                today={today}
                history={history}
                progress={progress}
                deals={deals}
                ranks={ranks}
                keywords={keywords}
                settings={settings}
                toast={toast}
              />
            )}
          />
        )}
        {tab === 'approve' && <ApproveTab kj={kj} />}
        {tab === 'routine' && <MoneyTab hub={hub} hasPin={!!hubPin} today={today} onOpenSettings={() => setShowSettings(true)} stats={salesStats} grants={grants} salim={salim} goBrief={() => setTab('brief')} exec={<ExecBrief stats={salesStats} moves={rankMoves} goTab={setTab} deals={deals} setDeals={setDeals} setTarget={(w) => setSettings((p) => ({ ...p, monthlyTarget: w }))} today={today} toast={toast} />} />}
        {tab === 'sales' && <QuickTextsCard toast={toast} />}
        {tab === 'sales' && <CallsTab hub={hub} hasPin={!!hubPin} toast={toast} onOpenSettings={() => setShowSettings(true)} onAddDeal={(c) => {
                    const d = new Date(c.t);
                    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                    setDeals((l) => [
                      { id: uid(), createdAt: Date.now(), date, name: '', phone: prettyPhone(c.n), service: '전화 문의', channel: '전화', stage: 'inquiry', stageAt: today, note: `${c.k} 전화 (자동콜백)` },
                      ...l,
                    ]);
                    toast('영업 탭 문의 목록에 등록했습니다. 고객명·서비스만 채워주세요.');
                  }} />}
        {tab === 'keyword' && <GrowthCard hub={hub} today={today} />}
        {tab === 'keyword' && <GoogleCard g={gRank} />}
        {tab === 'keyword' && <HubCard only="rank"
                  hub={hub}
                  hasPin={!!hubPin}
                  status={hubStatus}
                  today={today}
                  deals={deals}
                  onRefresh={() => loadHub(hubPin)}
                  onOpenSettings={() => setShowSettings(true)}
                  onAddDeal={(c) => {
                    const d = new Date(c.t);
                    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                    setDeals((l) => [
                      { id: uid(), createdAt: Date.now(), date, name: '', phone: prettyPhone(c.n), service: '전화 문의', channel: '전화', stage: 'inquiry', stageAt: today, note: `${c.k} 전화 (자동콜백)` },
                      ...l,
                    ]);
                    toast('영업 탭 문의 목록에 등록했습니다. 고객명·서비스만 채워주세요.');
                  }}
        />}
        {tab === 'keyword' && (
          <KeywordTab
            today={today}
            keywords={keywords}
            setKeywords={setKeywords}
            ranks={ranks}
            setRank={setRank}
            golden={golden}
            gLoading={gLoading}
            hasKey={!!settings.geminiKey.trim()}
            onGenerate={generateGolden}
            toast={toast}
            settings={settings}
            applyAutoRanks={applyAutoRanks}
            openSettings={() => setShowSettings(true)}
          />
        )}
        {tab === 'memo' && <DrawerTab today={today} />}
        {tab === 'health' && <HealthTab today={today} hubPin={hubPin} toast={toast} onOpenSettings={() => setShowSettings(true)} onBack={() => setTab('brief')} />}
        {tab === 'siri' && (
          <button onClick={() => setTab('brief')} className="mb-3 flex items-center gap-1.5 text-sm font-bold text-amber-200">
            <ArrowLeft className="h-4 w-4" /> 브리핑으로 돌아가기
          </button>
        )}
        {tab === 'siri' && (
          <SiriTab
            toast={toast}
            onSpeakTest={toggleSpeak}
            iconStyle={iconStyle}
            onIconStyle={(s) => setSettings((prev) => ({ ...prev, iconStyle: s }))}
          />
        )}
        {tab === 'brief' && (
          <footer className="lux-seal">
            <img src="assets/logo-96.png" alt="링크클린 로고" width={44} height={44} />
            <div>
              <p className="lux-seal-name">LINKCLEAN · 링크클린</p>
              <p className="lux-seal-sub">링크 미래전략실 · 064-763-4545</p>
            </div>
          </footer>
        )}
      </main>
      {officeOpen && (
        <div className="ao-overlay" onScroll={(e) => setOfficeTop((e.currentTarget as HTMLDivElement).scrollTop > 400)}>
          <div className="mx-auto max-w-md">
            <BuildingView imgBase="./assets/office/" mode="full" pending={kj.pending} onOrder={sendOrder}
              onBack={() => setOfficeOpen(false)}
              onOpenKyeol={() => { setOfficeOpen(false); setTab('approve'); window.scrollTo({ top: 0 }); }} />
          </div>
          {officeTop && <button className="ao-overlay-top" aria-label="맨 위로" onClick={(e) => (e.currentTarget.parentElement as HTMLDivElement).scrollTo({ top: 0, behavior: 'smooth' })}>↑</button>}
        </div>
      )}

      {/* 맨 위로 */}
      {showTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-[calc(env(safe-area-inset-bottom)+84px)] right-4 z-40 flex h-12 w-12 flex-col items-center justify-center rounded-full bg-[#191919] text-cw shadow-[0_4px_14px_rgba(0,0,0,0.25)] active:scale-95"
          aria-label="맨 위로"
        >
          <ChevronUp className="h-5 w-5" />
          <span className="-mt-0.5 text-[9px] font-bold leading-none">맨 위</span>
        </button>
      )}

      {/* 하단 탭바 */}
      <nav className="fixed inset-x-0 bottom-0 z-40 rounded-t-[22px] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_14px_rgba(0,0,0,0.06)]">
        <div className="mx-auto grid max-w-md" style={{ gridTemplateColumns: 'repeat(6, minmax(0, 1fr))' }}>
          {TABS.map(({ key, label, Icon }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                onClick={() => {
                  setTab(key);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold transition ${
                  active ? 'text-[#191919]' : 'text-[#B0B3BA]'
                }`}
              >
                <span className={`grid h-9 w-12 place-items-center rounded-full transition ${active ? 'bg-cw' : ''}`}>
                  <Icon className="h-[22px] w-[22px]" />
                </span>
                {label}
                {key === 'approve' && kj.pending > 0 && (
                  <span className="absolute right-[18%] top-1.5 min-w-[18px] rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-[18px] text-white">
                    {kj.pending}
                  </span>
                )}
                {key === 'sales' && missedToday > 0 && (
                  <span className="absolute right-[22%] top-2 min-w-[18px] rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-[18px] text-white">
                    {missedToday}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {showSettings && (
        <SettingsModal
          settings={settings}
          onOpenCenter={() => {
            setShowSettings(false);
            setTab('siri');
            window.scrollTo({ top: 0 });
          }}
          onClose={() => setShowSettings(false)}
          onSave={(s) => {
            setSettings(s);
            setShowSettings(false);
            toast('설정을 저장했습니다.');
          }}
        />
      )}

      {briefPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-6" onClick={() => setBriefPrompt(false)}>
          <div
            className="w-full max-w-sm rounded-[14px] border border-cw/40 bg-white p-6 text-center"
            onClick={(e) => e.stopPropagation()}
            style={{ animation: 'aisec-pop 0.4s ease-out' }}
          >
            <p className="text-4xl">🎙️</p>
            <p className="mt-2 text-lg font-extrabold text-amber-200">시리 브리핑 호출</p>
            <p className="mt-1 text-sm text-slate-300">아래 버튼을 누르시면 비서실장이 오늘 브리핑을 읽어드립니다.</p>
            <button
              onClick={toggleSpeak}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#191919] py-4 text-lg font-extrabold text-white active:scale-95"
            >
              <Play className="h-6 w-6" /> 음성 브리핑 재생
            </button>
            <button onClick={() => setBriefPrompt(false)} className="mt-2 w-full py-2 text-sm text-slate-400">
              나중에
            </button>
          </div>
        </div>
      )}

      {celebrate && <Confetti />}

      {toastMsg && (
        <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+84px)] z-[70] flex justify-center px-4">
          <div className="max-w-md rounded-2xl bg-slate-100 px-4 py-3 text-center text-sm font-semibold text-white shadow-xl">
            {toastMsg}
          </div>
        </div>
      )}
    </div>
  );
}
