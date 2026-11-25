import { useState } from 'react';
import { STATUSES, type Order, type OrderStatus } from '../types';
import { copyText, longDate, won } from '../lib/format';
import { EXTRAS } from '../data/menu';
import { storage } from '../services/storageService';
import { useToast } from '../lib/toast';
import { usePhotoUrl } from './usePhoto';
import Lightbox from './Lightbox';
import { downloadBlob } from '../lib/share';
import { SHOP_GALLERY } from '../data/extras';
import Photo, { PhotoViewer } from '../components/Photo';

export const STATUS_STYLE: Record<OrderStatus, string> = {
  입금대기: 'bg-[#FBEFD9] text-[#9A6A1E]',
  예약확정: 'bg-[#E7EFE6] text-[#4E6B47]',
  제작완료: 'bg-[#EDE6F3] text-[#6A5383]',
  픽업완료: 'bg-[#ECE8E5] text-[#7D716A]'
};

function Thumb({ id, n, onOpen }: { id: string; n: number; onOpen: () => void }) {
  const url = usePhotoUrl(id);
  return (
    <button type="button" onClick={onOpen} className="relative aspect-square overflow-hidden rounded-2xl bg-blush">
      {url && <img src={url} alt={`참고 사진 ${n}`} className="h-full w-full object-cover" />}
      <span className="absolute left-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-ink/80 text-[12px] font-bold text-white">{n}</span>
      <span className="absolute bottom-2 right-2 rounded-full bg-white/90 px-2 py-0.5 text-[10.5px] font-bold">확대</span>
    </button>
  );
}

type Props = { order: Order; onClose: () => void; onChange: () => void };

export default function OrderDetail({ order: o, onClose, onChange }: Props) {
  const [lb, setLb] = useState<number | null>(null);
  const [shopView, setShopView] = useState<number | null>(null);
  const picks = (o.shopPicks || []).map((t) => SHOP_GALLERY.find((g) => g.tag === t)).filter((x): x is NonNullable<typeof x> => !!x);
  const [memo, setMemo] = useState(o.adminMemo || '');
  const toast = useToast();

  async function setStatus(s: OrderStatus) { await storage.updateOrder(o.id, { status: s }); onChange(); toast(`${s}(으)로 바꿨어요`); }
  async function saveMemo() { await storage.updateOrder(o.id, { adminMemo: memo }); onChange(); toast('메모를 저장했어요'); }
  async function remove() {
    if (!window.confirm(`${o.name}님 주문(${o.id})을 지울까요? 사진도 함께 지워지고 되돌릴 수 없어요.`)) return;
    await storage.deleteOrder(o.id); onChange(); onClose(); toast('주문을 지웠어요');
  }
  async function saveAll() {
    for (let i = 0; i < o.photos.length; i++) {
      const b = await storage.getPhoto(o.photos[i].id);
      if (b) downloadBlob(b, `${o.id}-사진${i + 1}.jpg`);
    }
  }
  const extras = o.extras.map((id) => EXTRAS.find((e) => e.id === id)?.name).filter(Boolean).join(', ');

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-cream">
      <div className="mx-auto flex w-full max-w-[480px] flex-1 flex-col overflow-y-auto">
        <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-line/60 bg-cream/95 px-4 pb-3 pt-[max(14px,env(safe-area-inset-top))] backdrop-blur">
          <button type="button" onClick={onClose} className="grid h-10 w-10 place-items-center rounded-full bg-white text-[20px] shadow-soft" aria-label="뒤로">‹</button>
          <div className="min-w-0 flex-1">
            <div className="tnum text-[12px] font-semibold text-mute">{o.id} · {o.source}</div>
            <div className="truncate text-[18px] font-bold">{o.name}님 · {longDate(o.pickupDate)} {o.pickupTime}</div>
          </div>
        </div>

        <div className="space-y-4 p-4 pb-16">
          <section className="card p-4">
            <div className="mb-2 text-[12px] font-semibold tracking-wider text-mute">진행 상태</div>
            <div className="grid grid-cols-4 gap-1.5">
              {STATUSES.map((s, i) => {
                const cur = STATUSES.indexOf(o.status);
                return (
                  <button key={s} type="button" onClick={() => setStatus(s)}
                    className={`rounded-xl px-1 py-3 text-[13px] font-bold transition ${s === o.status ? STATUS_STYLE[s] + ' ring-2 ring-mocha/30' : i < cur ? 'bg-white text-mute line-through decoration-1' : 'bg-white text-mute'}`}>
                    {s}
                  </button>
                );
              })}
            </div>
          </section>

          {o.photos.length > 0 && (
            <section className="card p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="text-[15px] font-bold">손님 참고 사진 {o.photos.length}장</div>
                <button type="button" onClick={saveAll} className="rounded-full bg-blush px-3 py-1.5 text-[12.5px] font-bold">전체 저장</button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {o.photos.map((p, i) => <Thumb key={p.id} id={p.id} n={i + 1} onOpen={() => setLb(i)} />)}
              </div>
              {o.photos.some((p) => p.memo) && (
                <ul className="mt-3 space-y-1.5">
                  {o.photos.map((p, i) => p.memo && <li key={p.id} className="rounded-xl bg-cream px-3 py-2 text-[14px]"><b className="mr-1.5 text-mocha">{i + 1}번</b>{p.memo}</li>)}
                </ul>
              )}
            </section>
          )}

          {picks.length > 0 && (
            <section className="card p-4">
              <div className="mb-3 text-[15px] font-bold">크림어스 사진 중 고른 디자인</div>
              <div className="grid grid-cols-3 gap-2">
                {picks.map((p, i) => (
                  <button key={p.tag} type="button" onClick={() => setShopView(i)} className="relative overflow-hidden rounded-2xl">
                    <Photo src={p.src} alt={p.tag} className="aspect-[4/5] w-full" />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent px-2 pb-1.5 pt-4 text-left text-[11px] font-bold text-white">{p.tag}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="card p-4">
            <dl className="grid grid-cols-[76px_1fr] gap-y-2.5 text-[15px]">
              <dt className="text-mute">케이크</dt><dd className="font-bold">{o.categoryName} {o.sizeName}</dd>
              {o.occasion && <><dt className="text-mute">어떤 날</dt><dd className="font-semibold">{o.occasion}</dd></>}
              {o.flavor && <><dt className="text-mute">맛</dt><dd className="font-semibold">{o.flavor}{o.chocoSheet ? ' · 초코시트' : ''}</dd></>}
              {o.designs.length > 0 && <><dt className="text-mute">디자인</dt><dd>{o.designs.join(', ')}</dd></>}
              {o.colors && o.colors.length > 0 && <><dt className="text-mute">색감</dt><dd className="font-semibold">{o.colors.join(' · ')}</dd></>}
              {o.substitute && <><dt className="text-mute">재료 없을 때</dt><dd>{o.substitute}</dd></>}
              {o.designNote && <><dt className="text-mute">컬러감</dt><dd>{o.designNote}</dd></>}
              {o.lettering && <><dt className="text-mute">레터링</dt><dd className="text-[17px] font-bold">“{o.lettering.replace(/\s*\/\s*/g, ' ⏎ ')}” <span className="text-[12px] font-medium text-mute">{o.letterPos}</span></dd></>}
              {extras && <><dt className="text-mute">옵션</dt><dd>{extras}</dd></>}
              {o.request && <><dt className="text-mute">요청</dt><dd>{o.request}</dd></>}
              <dt className="text-mute">금액</dt><dd className="tnum font-bold">{o.total ? `${won(o.total)}원~` : '상담'}</dd>
              <dt className="text-mute">연락처</dt>
              <dd className="flex flex-wrap items-center gap-2">
                <span className="tnum font-semibold">{o.phone}</span>
                {o.phone && <a href={`tel:${o.phone}`} className="rounded-full bg-blush px-2.5 py-1 text-[12px] font-bold">전화</a>}
                {o.phone && <a href={`sms:${o.phone}`} className="rounded-full bg-blush px-2.5 py-1 text-[12px] font-bold">문자</a>}
              </dd>
            </dl>
          </section>

          <section className="card p-4">
            <div className="mb-2 text-[15px] font-bold">사장님 메모</div>
            <textarea className="field resize-none" rows={2} value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="입금자명, 꽃 수급, 특이사항 등" />
            <button type="button" onClick={saveMemo} className="btn btn-soft mt-2 py-3 text-[14px]">메모 저장</button>
          </section>

          {o.summaryText && (
            <details className="card group p-4">
              <summary className="cursor-pointer list-none text-[15px] font-bold">주문서 원문 <span className="float-right text-mute group-open:rotate-180">⌄</span></summary>
              <pre className="mt-3 whitespace-pre-wrap break-keep rounded-2xl bg-cream p-3 font-sans text-[13.5px] leading-relaxed">{o.summaryText}</pre>
              <button type="button" onClick={async () => toast((await copyText(o.summaryText)) ? '복사했어요' : '복사하지 못했어요')} className="btn btn-soft mt-2 py-3 text-[14px]">원문 복사</button>
            </details>
          )}

          <button type="button" onClick={remove} className="mx-auto block pt-2 text-[13px] font-semibold text-[#B0574A] underline underline-offset-4">이 주문 지우기</button>
        </div>
      </div>
      {shopView !== null && <PhotoViewer photos={picks.map((p) => p.src)} start={shopView} title={picks[shopView]?.tag} onClose={() => setShopView(null)} />}
      {lb !== null && <Lightbox photos={o.photos} start={lb} orderId={o.id} onClose={() => setLb(null)} />}
    </div>
  );
}
