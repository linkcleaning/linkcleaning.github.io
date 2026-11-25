import { CATEGORIES, CHOCO_SHEET_FEE, DESIGNS, EXTRAS, FLAVORS } from '../data/menu';
import { SHOP } from '../config';
import { letterLen, prettyDate, won } from './format';

export type DraftPhoto = { id: string; url: string; blob: Blob; memo: string; width: number; height: number; bytes: number; originalBytes: number };

export type Draft = {
  categoryId: string | null;
  sizeId: string | null;
  flavor: string;
  chocoSheet: boolean;
  designs: string[];
  designNote: string;
  photos: DraftPhoto[];
  shopPicks: string[];       // 크림어스 사진에서 고른 디자인 (이름표)
  occasion: string;
  colors: string[];
  substitute: string;
  lettering: string;
  letterPos: '케이크 위' | '케이크 판';
  extras: string[];
  pickupDate: string;
  pickupTime: string;
  name: string;
  phone: string;
  request: string;
  agree: boolean;
};

export const emptyDraft = (): Draft => ({
  categoryId: null, sizeId: null, flavor: '플레인', chocoSheet: false, designs: [], designNote: '',
  photos: [], shopPicks: [], occasion: '', colors: [], substitute: '비슷한 색감으로 맡길게요', lettering: '', letterPos: '케이크 위', extras: [],
  pickupDate: '', pickupTime: '', name: '', phone: '', request: '', agree: false
});

export function getCat(d: Draft) { return CATEGORIES.find((c) => c.id === d.categoryId) || null; }
export function getSize(d: Draft) { return getCat(d)?.sizes.find((s) => s.id === d.sizeId) || null; }
export function flavorAllowed(d: Draft) { const c = getCat(d); const s = getSize(d); return !!c?.flavor && !s?.noFlavor; }

export type PriceLine = { label: string; amount: number };
export function priceLines(d: Draft): PriceLine[] {
  const c = getCat(d), s = getSize(d);
  if (!c || !s) return [];
  const out: PriceLine[] = [{ label: `${c.name} ${s.name}`, amount: s.price }];
  if (flavorAllowed(d)) {
    const f = FLAVORS.find((x) => x.name === d.flavor);
    if (f && f.price) out.push({ label: `${f.name} 맛`, amount: f.price });
    if (d.chocoSheet) out.push({ label: '초코 시트', amount: CHOCO_SHEET_FEE });
  }
  if (c.design) d.designs.forEach((n) => { const p = DESIGNS.find((x) => x[0] === n); if (p) out.push({ label: n, amount: p[1] }); });
  if (c.letter && letterLen(d.lettering) > SHOP.letterLimit) out.push({ label: `레터링 ${SHOP.letterLimit}자 초과`, amount: SHOP.letterOverFee });
  d.extras.forEach((id) => {
    const e = EXTRAS.find((x) => x.id === id);
    if (!e) return;
    if (id === 'clearbox' && c.boxIncluded) return;
    out.push({ label: e.name, amount: e.price });
  });
  return out;
}
export const total = (d: Draft) => priceLines(d).reduce((a, b) => a + b.amount, 0);

/** 카톡에 붙여넣을 주문서 — 크림어스 예약노트가 그대로 읽을 수 있는 ✔️ 양식 */
export function buildSummary(d: Draft, orderId: string) {
  const c = getCat(d)!, s = getSize(d)!;
  const taste = flavorAllowed(d) ? ` / ${d.flavor}${d.chocoSheet ? ' (초코시트)' : ''}` : '';
  const design = [...d.designs, d.colors.length ? `색감 ${d.colors.join('·')}` : '', d.designNote.trim()].filter(Boolean).join(', ');
  const extras = d.extras.filter((id) => !(id === 'clearbox' && c.boxIncluded)).map((id) => EXTRAS.find((e) => e.id === id)?.name).filter(Boolean);
  const photoMemos = d.photos.map((p, i) => (p.memo.trim() ? `  ${i + 1}번 사진: ${p.memo.trim()}` : '')).filter(Boolean);
  const bank = SHOP.bank.account ? `${SHOP.bank.name} ${SHOP.bank.account} (${SHOP.bank.holder})` : '상담 후 안내드려요';

  const lines = [
    `🍰 크림어스 주문서  No.${orderId}`,
    '',
    `✔️성함/연락처 ${d.name.trim()}/${d.phone.trim()}`,
    `✔️픽업날짜/시간 ${prettyDate(d.pickupDate)} ${d.pickupTime}`,
    ...(d.occasion ? [`✔️어떤 날 ${d.occasion}`] : []),
    `✔️케이크 사이즈 / 맛 ${c.name} ${s.name}${taste}`,
    `✔️컬러감 or 디자인 or 사진 첨부 ${design || '어울리게 맡길게요'}${d.photos.length ? ` · 참고사진 ${d.photos.length}장` : ''}`,
    ...photoMemos,
    ...(d.shopPicks.length ? [`✔️크림어스 사진 중 이 디자인처럼 ${d.shopPicks.join(', ')}`] : []),
    `✔️꽃·재료가 없을 때 ${d.substitute}`
  ];
  if (c.letter) lines.push(`✔️레터링문구 ${d.lettering.trim() ? d.lettering.trim().replace(/\s*\/\s*/g, ' ⏎ ') : '없음'}${d.lettering.trim() ? ` (${d.letterPos})` : ''}`);
  lines.push(`✔️추가 옵션 ${extras.length ? extras.join(', ') : '없음'}`);
  lines.push(`✔️요청사항 ${d.request.trim() || '없음'}`);
  lines.push('');
  lines.push(`💳 예상 금액 ${won(total(d))}원~ (최종 금액은 상담 후 안내)`);
  lines.push(`🏦 입금 계좌 ${bank}`);
  if (d.photos.length) lines.push(`📷 참고사진 ${d.photos.length}장은 이 메시지 다음에 앨범에서 함께 보내 드릴게요`);
  return lines.join('\n');
}
