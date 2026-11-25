import { useEffect, useState } from 'react';
import { SHOP } from '../config';
import { formatPhone, longDate, timeSlots, ymd } from '../lib/format';
import type { Draft } from '../lib/draft';
import { storage } from '../services/storageService';
import type { DayState } from '../types';
import Calendar from './Calendar';
import Section from './Section';

type Props = { d: Draft; set: (p: Partial<Draft>) => void; errors: string[] };

export default function StepPickup({ d, set, errors }: Props) {
  const [days, setDays] = useState<Record<string, DayState>>({});
  const [holidays, setHolidays] = useState<number[]>(SHOP.weeklyHolidays);
  useEffect(() => {
    storage.getDayStates().then(setDays);
    storage.getSettings().then((s) => setHolidays(s.weeklyHolidays));
  }, []);
  const min = new Date(); min.setHours(0, 0, 0, 0); min.setDate(min.getDate() + SHOP.minLeadDays);
  const max = new Date(min.getFullYear(), min.getMonth() + SHOP.maxMonthsAhead, 0);
  const slots = timeSlots(SHOP.pickupStart, SHOP.pickupEnd, SHOP.pickupStepMin);
  const err = (k: string) => errors.includes(k);

  return (
    <div className="space-y-4">
      <Section no="Step 03" title="언제 찾으러 오실까요?" hint={`당일 주문은 어려워요. ${SHOP.minLeadDays === 1 ? '내일' : `${SHOP.minLeadDays}일 뒤`}부터 예약할 수 있어요.`}
        className={err('date') ? 'ring-2 ring-[#C2564B]/40' : ''}>
        <Calendar
          selected={d.pickupDate || undefined}
          minMonth={min}
          maxMonth={max}
          onSelect={(v) => set({ pickupDate: v })}
          dayInfo={(key, date) => {
            if (date < min || date > max) return { disabled: true };
            if (days[key] === 'closed') return { disabled: true, tone: 'closed', badge: <span className="text-[#B0574A]">마감</span> };
            if (holidays.includes(date.getDay())) return { disabled: true, badge: <span className="text-mute/70">휴무</span> };
            return {};
          }}
        />
        <div className="mt-3 flex items-center gap-3 text-[11.5px] text-mute">
          <span className="flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded bg-[#F6ECE8]" />마감</span>
          <span>휴무 · 지난 날짜는 선택할 수 없어요</span>
        </div>
      </Section>

      {d.pickupDate && (
        <Section title={longDate(d.pickupDate)} hint="픽업 시간을 골라 주세요." className={err('time') ? 'ring-2 ring-[#C2564B]/40' : ''}>
          <div className="grid grid-cols-4 gap-2">
            {slots.map((t) => (
              <button key={t} type="button" onClick={() => set({ pickupTime: t })}
                className={`tnum rounded-xl border py-2.5 text-[14.5px] font-semibold transition ${d.pickupTime === t ? 'border-ink bg-ink text-cream' : 'border-line bg-white'}`}>{t}</button>
            ))}
          </div>
        </Section>
      )}

      <Section title="주문하시는 분">
        <label className="label" htmlFor="nm">성함</label>
        <input id="nm" className={`field ${err('name') ? 'border-[#C2564B]' : ''}`} value={d.name} autoComplete="name" placeholder="주문자 성함" onChange={(e) => set({ name: e.target.value })} />
        <label className="label" htmlFor="ph">연락처</label>
        <input id="ph" className={`field tnum ${err('phone') ? 'border-[#C2564B]' : ''}`} value={d.phone} inputMode="tel" autoComplete="tel" placeholder="010-0000-0000"
          onChange={(e) => set({ phone: formatPhone(e.target.value) })} />
        <label className="label" htmlFor="rq">요청사항 <span className="font-normal">(선택)</span></label>
        <textarea id="rq" className="field resize-none" rows={2} value={d.request} placeholder="알레르기, 숫자초 숫자, 카드 문구 등" onChange={(e) => set({ request: e.target.value })} />
      </Section>

      <Section title="주문 전 꼭 확인해 주세요" className={err('agree') ? 'ring-2 ring-[#C2564B]/40' : ''}>
        <details className="group rounded-2xl bg-cream px-4 py-3">
          <summary className="cursor-pointer list-none text-[14.5px] font-bold">예약 · 입금 안내 <span className="float-right text-mute group-open:rotate-180">⌄</span></summary>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-[13px] leading-relaxed text-mute">
            <li>주문서를 보내 주시면 상담 후 최종 금액과 입금 안내를 드려요.</li>
            <li>입금이 확인되면 예약이 확정돼요.</li>
            <li>픽업 후 30분 안에 냉장 보관해 주시고, 2일 안에 드시는 걸 권해 드려요.</li>
            <li>생화는 랩으로 마감돼 있어요. 드시기 전 꼭 제거해 주세요.</li>
          </ul>
        </details>
        <details className="group mt-2 rounded-2xl bg-cream px-4 py-3">
          <summary className="cursor-pointer list-none text-[14.5px] font-bold">변경 · 환불 규정 <span className="float-right text-mute group-open:rotate-180">⌄</span></summary>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-[13px] leading-relaxed text-mute">
            <li>예약 변경은 최소 3일 전까지 가능해요. 전날·당일 시간 변경, 더 이른 날로 변경은 어려워요.</li>
            <li>예약 결제 후 환불 시 5,000원을 제외하고 환불돼요.</li>
            <li>예약일 7일 이내: 변경 가능 / 50% 제외 후 환불 · 2일 전~당일: 변경·환불 불가</li>
            <li>연락 없이 픽업하지 않으시면 당일 폐기되며 환불이 어려워요.</li>
            <li>천재지변·가게 사정으로 취소되면 전액 환불해 드려요.</li>
          </ul>
        </details>
        <label className={`mt-3 flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3.5 ${d.agree ? 'border-mocha bg-[#FBF3EF]' : err('agree') ? 'border-[#C2564B]' : 'border-line'}`}>
          <input type="checkbox" className="h-5 w-5 accent-[#8C6D5E]" checked={d.agree} onChange={(e) => set({ agree: e.target.checked })} />
          <span className="text-[14.5px] font-semibold">안내와 환불 규정을 모두 확인했어요</span>
        </label>
      </Section>
    </div>
  );
}

export function validatePickup(d: Draft) {
  const errs: [string, string][] = [];
  if (!d.pickupDate) errs.push(['date', '픽업 날짜를 골라 주세요']);
  else if (!d.pickupTime) errs.push(['time', '픽업 시간을 골라 주세요']);
  if (!d.name.trim()) errs.push(['name', '성함을 적어 주세요']);
  if (!/^0\d{1,2}-\d{3,4}-\d{4}$/.test(d.phone)) errs.push(['phone', '연락처를 확인해 주세요']);
  if (!d.agree) errs.push(['agree', '안내·환불 규정 확인에 체크해 주세요']);
  return errs;
}
export const todayYmd = () => ymd(new Date());
