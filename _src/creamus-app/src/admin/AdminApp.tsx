import { useCallback, useEffect, useMemo, useState } from 'react';
import { storage, type ShopSettings } from '../services/storageService';
import { STATUSES, type DayState, type Order, type OrderStatus } from '../types';
import { WD, longDate, prettyDate, ymd } from '../lib/format';
import { useToast } from '../lib/toast';
import PinGate from './PinGate';
import OrderDetail, { STATUS_STYLE } from './OrderDetail';
import ManualOrder from './ManualOrder';
import Calendar from '../components/Calendar';
import { usePhotoUrl } from './usePhoto';
import ScrollTop from '../components/ScrollTop';

type Tab = 'orders' | 'calendar' | 'add' | 'settings';

function MiniThumb({ id }: { id?: string }) {
  const url = usePhotoUrl(id);
  return <div className="h-[58px] w-[58px] shrink-0 overflow-hidden rounded-xl bg-blush">{url ? <img src={url} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-[22px]">🎂</div>}</div>;
}

export default function AdminApp({ onExit }: { onExit: () => void }) {
  const [ok, setOk] = useState(sessionStorage.getItem('creamus.admin') === '1');
  const [tab, setTab] = useState<Tab>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [days, setDays] = useState<Record<string, DayState>>({});
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [filter, setFilter] = useState<'진행중' | OrderStatus | '전체'>('진행중');
  const [showPast, setShowPast] = useState(false);
  const toast = useToast();

  const reload = useCallback(async () => {
    setOrders(await storage.listOrders());
    setDays(await storage.getDayStates());
    setSettings(await storage.getSettings());
  }, []);
  useEffect(() => { if (ok) reload(); }, [ok, reload]);

  const today = ymd(new Date());
  const visible = useMemo(() => {
    return orders
      .filter((o) => (showPast ? true : o.pickupDate >= today))
      .filter((o) => (filter === '전체' ? true : filter === '진행중' ? o.status !== '픽업완료' : o.status === filter))
      .sort((a, b) => (a.pickupDate + a.pickupTime).localeCompare(b.pickupDate + b.pickupTime));
  }, [orders, filter, showPast, today]);
  const grouped = useMemo(() => {
    const m = new Map<string, Order[]>();
    visible.forEach((o) => { m.set(o.pickupDate, [...(m.get(o.pickupDate) || []), o]); });
    return [...m.entries()];
  }, [visible]);
  const countByDay = useMemo(() => {
    const m: Record<string, number> = {};
    orders.forEach((o) => { if (o.status !== '픽업완료' || o.pickupDate >= today) m[o.pickupDate] = (m[o.pickupDate] || 0) + 1; });
    return m;
  }, [orders, today]);

  if (!ok) return <PinGate onOk={() => setOk(true)} onExit={onExit} />;

  const openOrder = orders.find((o) => o.id === open);
  const waiting = orders.filter((o) => o.status === '입금대기' && o.pickupDate >= today).length;
  const todays = orders.filter((o) => o.pickupDate === today && o.status !== '픽업완료').length;

  async function toggleDay(date: string) {
    const next: DayState = days[date] === 'closed' ? 'open' : 'closed';
    await storage.setDayState(date, next);
    setDays(await storage.getDayStates());
    toast(`${prettyDate(date)} ${next === 'closed' ? '수량 마감' : '예약 가능'}으로 바꿨어요`);
  }

  return (
    <div className="pb-28">
      <header className="sticky top-0 z-30 border-b border-line/60 bg-cream/90 px-5 pb-3 pt-[max(14px,env(safe-area-inset-top))] backdrop-blur">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-en text-[22px] font-semibold leading-none">Cream<span className="italic text-rose">us</span> <span className="font-sans text-[13px] font-bold not-italic text-mute">사장님</span></div>
            <div className="mt-1 text-[12.5px] text-mute">{longDate(today)}</div>
          </div>
          <button type="button" onClick={() => { sessionStorage.removeItem('creamus.admin'); onExit(); }} className="rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-mute">주문 화면</button>
        </div>
      </header>

      {tab === 'orders' && (
        <div className="px-4 pt-4">
          <div className="grid grid-cols-3 gap-2">
            {[['오늘 픽업', todays], ['입금 대기', waiting], ['앞으로 예약', orders.filter((o) => o.pickupDate >= today && o.status !== '픽업완료').length]].map(([k, v]) => (
              <div key={k} className="card px-3 py-3.5">
                <div className="text-[12px] font-semibold text-mute">{k}</div>
                <div className="tnum mt-0.5 text-[26px] font-extrabold leading-none">{v}<span className="ml-0.5 text-[13px] font-semibold text-mute">건</span></div>
              </div>
            ))}
          </div>
          <div className="no-scrollbar -mx-4 mt-4 flex gap-1.5 overflow-x-auto px-4">
            {(['진행중', ...STATUSES, '전체'] as const).map((s) => (
              <button key={s} type="button" onClick={() => setFilter(s)} className={`chip shrink-0 py-1.5 text-[13px] ${filter === s ? 'chip-on' : ''}`}>{s}</button>
            ))}
          </div>
          <label className="mt-2 flex items-center gap-2 px-1 text-[12.5px] text-mute">
            <input type="checkbox" className="accent-[#8C6D5E]" checked={showPast} onChange={(e) => setShowPast(e.target.checked)} /> 지난 픽업도 보기
          </label>

          {grouped.length === 0 && (
            <div className="card mt-4 px-5 py-10 text-center">
              <div className="text-[34px]">🧁</div>
              <div className="mt-2 font-bold">아직 주문이 없어요</div>
              <p className="mt-1 text-[13px] leading-relaxed text-mute">카톡으로 받은 주문은 아래 <b className="text-ink">등록</b> 탭에서<br />붙여넣기로 바로 넣을 수 있어요.</p>
            </div>
          )}
          {grouped.map(([date, list]) => (
            <div key={date} className="mt-5">
              <div className="mb-2 flex items-baseline gap-2 px-1">
                <span className="h-serif text-[18px]">{prettyDate(date)}</span>
                {date === today && <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold text-cream">오늘</span>}
                <span className="text-[12.5px] text-mute">{list.length}건</span>
                {days[date] === 'closed' && <span className="text-[12px] font-bold text-[#B0574A]">· 마감</span>}
              </div>
              <div className="space-y-2">
                {list.map((o) => (
                  <button key={o.id} type="button" onClick={() => setOpen(o.id)} className="card flex w-full items-center gap-3 p-3 text-left active:scale-[.99]">
                    <MiniThumb id={o.photos[0]?.id} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="tnum text-[17px] font-extrabold">{o.pickupTime}</span>
                        <span className="truncate text-[15px] font-bold">{o.name}</span>
                        <span className={`ml-auto shrink-0 rounded-full px-2.5 py-1 text-[11.5px] font-bold ${STATUS_STYLE[o.status]}`}>{o.status}</span>
                      </div>
                      <div className="mt-0.5 truncate text-[13px] text-mute">
                        {o.categoryName} {o.sizeName}{o.flavor ? ` · ${o.flavor}` : ''}{o.lettering ? ` · “${o.lettering}”` : ''}
                      </div>
                      <div className="mt-0.5 text-[11.5px] text-mute/80">{o.photos.length ? `📷 ${o.photos.length}장` : '사진 없음'} · {o.source}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'calendar' && settings && (
        <div className="px-4 pt-4">
          <section className="card p-4">
            <h2 className="h-serif text-[19px]">예약 오픈 · 마감</h2>
            <p className="mt-1 text-[13px] text-mute">날짜를 한 번 누르면 <b className="text-[#B0574A]">수량 마감</b>, 다시 누르면 <b className="text-ink">예약 가능</b>으로 바뀌어요.</p>
            <div className="mt-4">
              <Calendar
                onSelect={toggleDay}
                minMonth={new Date()}
                dayInfo={(key, d) => {
                  if (key < today) return { disabled: true };
                  const n = countByDay[key];
                  if (days[key] === 'closed') return { tone: 'closed', badge: <span className="text-[#B0574A]">마감{n ? `·${n}` : ''}</span> };
                  if (settings.weeklyHolidays.includes(d.getDay())) return { tone: 'muted', badge: <span className="text-mute/70">휴무</span> };
                  return { badge: n ? <span className="rounded-full bg-rose/20 px-1.5 text-mocha">{n}건</span> : undefined };
                }}
              />
            </div>
          </section>
          <div className="mt-3 rounded-2xl bg-[#FBEFD9] px-4 py-3 text-[12.5px] leading-relaxed text-[#7A5A22]">
            지금은 이 휴대폰에만 저장돼요. 손님 화면에 ‘마감’이 보이려면 서버(Supabase) 연결이 필요해요.
          </div>
        </div>
      )}

      {tab === 'add' && <div className="px-4 pt-4"><ManualOrder onDone={() => { reload(); setTab('orders'); }} /></div>}

      {tab === 'settings' && settings && (
        <div className="space-y-4 px-4 pt-4">
          <section className="card p-5">
            <h2 className="text-[15px] font-bold">정기 휴무 요일</h2>
            <div className="mt-3 flex gap-1.5">
              {WD.map((w, i) => {
                const on = settings.weeklyHolidays.includes(i);
                return (
                  <button key={w} type="button" className={`h-11 flex-1 rounded-xl border text-[14px] font-bold ${on ? 'border-mocha bg-mocha text-white' : 'border-line bg-white'}`}
                    onClick={async () => {
                      const wh = on ? settings.weeklyHolidays.filter((x) => x !== i) : [...settings.weeklyHolidays, i];
                      await storage.saveSettings({ weeklyHolidays: wh }); setSettings({ ...settings, weeklyHolidays: wh });
                    }}>{w}</button>
                );
              })}
            </div>
          </section>
          <section className="card p-5">
            <h2 className="text-[15px] font-bold">사장님 비밀번호 바꾸기</h2>
            <PinChange onSave={async (pin) => { await storage.saveSettings({ pin }); setSettings({ ...settings, pin }); toast('비밀번호를 바꿨어요'); }} />
          </section>
          <section className="card p-5 text-[13px] leading-relaxed text-mute">
            <h2 className="mb-1 text-[15px] font-bold text-ink">저장 위치 안내</h2>
            주문·사진·마감 설정은 지금 <b className="text-ink">이 휴대폰 안</b>에만 저장돼요. 다른 휴대폰이나 손님 휴대폰과는 아직 연결되지 않아요.
            <div className="mt-3 text-[12px]">주문 {orders.length}건 · 사진 {orders.reduce((a, o) => a + o.photos.length, 0)}장</div>
          </section>
        </div>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-40">
        <div className="safe-b mx-auto flex max-w-[480px] justify-around rounded-t-[24px] border border-b-0 border-line bg-white/95 px-2 pt-2 shadow-[0_-8px_30px_-12px_rgba(44,34,30,.25)] backdrop-blur">
          {([['orders', '📋', '주문'], ['calendar', '🗓️', '달력'], ['add', '➕', '등록'], ['settings', '⚙️', '설정']] as const).map(([k, ic, l]) => (
            <button key={k} type="button" onClick={() => { setTab(k); window.scrollTo({ top: 0 }); }} className={`flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-1.5 ${tab === k ? 'text-ink' : 'text-mute/60'}`}>
              <span className={`text-[20px] ${tab === k ? '' : 'grayscale opacity-70'}`}>{ic}</span>
              <span className="text-[11.5px] font-bold">{l}</span>
            </button>
          ))}
        </div>
      </nav>

      <ScrollTop bottom={96} />
      {openOrder && <OrderDetail order={openOrder} onClose={() => setOpen(null)} onChange={reload} />}
    </div>
  );
}

function PinChange({ onSave }: { onSave: (pin: string) => void }) {
  const [v, setV] = useState('');
  return (
    <div className="mt-3 flex gap-2">
      <input className="field tnum flex-1 tracking-[0.4em]" inputMode="numeric" maxLength={4} value={v} onChange={(e) => setV(e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="새 4자리" />
      <button type="button" disabled={v.length !== 4} onClick={() => { onSave(v); setV(''); }} className="shrink-0 rounded-2xl bg-ink px-5 font-bold text-cream disabled:opacity-40">저장</button>
    </div>
  );
}
