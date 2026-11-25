import { EXTRAS } from '../data/menu';
import { getCat, type Draft } from '../lib/draft';
import { letterLen, won } from '../lib/format';
import { SHOP } from '../config';
import PhotoUploader from './PhotoUploader';
import Section from './Section';

type Props = { d: Draft; set: (p: Partial<Draft>) => void };

export default function StepDesign({ d, set }: Props) {
  const cat = getCat(d);
  const n = letterLen(d.lettering);
  const over = n > SHOP.letterLimit;
  return (
    <div className="space-y-4">
      <Section no="Step 02" title="원하는 디자인을 보여 주세요" hint="사진과 짧은 메모를 남겨 주시면 그대로 보며 만들어요. 큰 사진도 자동으로 가볍게 줄여서 올라가요.">
        <PhotoUploader photos={d.photos} onChange={(photos) => set({ photos })} />
        <label className="label">전체 컬러감 · 디자인 설명 <span className="font-normal">(선택)</span></label>
        <textarea className="field resize-none" rows={3} value={d.designNote} maxLength={200}
          onChange={(e) => set({ designNote: e.target.value })} placeholder="예) 연핑크 + 아이보리, 리본은 작게, 전체적으로 심플하게" />
      </Section>

      {cat?.letter && (
        <Section title="레터링 문구" hint={cat.id === 'calendar' ? '달력에 표시할 날짜와 문구를 적어 주세요.' : `공백 빼고 ${SHOP.letterLimit}자까지 기본이에요. 넘으면 +${won(SHOP.letterOverFee)}원이에요.`}>
          <div className="relative">
            <input className="field pr-20" value={d.lettering} maxLength={40} onChange={(e) => set({ lettering: e.target.value })}
              placeholder={cat.id === 'calendar' ? '예) 11월 25일 ♥ 우리 1주년' : '예) 생일 축하해 우리 언니'} />
            <span className={`tnum absolute right-4 top-1/2 -translate-y-1/2 text-[13px] font-semibold ${over ? 'text-[#C2564B]' : 'text-mute'}`}>{n}/{SHOP.letterLimit}</span>
          </div>
          {over && <p className="mt-1.5 text-[12.5px] font-medium text-[#C2564B]">{SHOP.letterLimit}자를 넘어서 +{won(SHOP.letterOverFee)}원이 더해졌어요</p>}
          {d.lettering.trim() && (
            <div className="mt-3 flex gap-2">
              {(['케이크 위', '케이크 판'] as const).map((p) => (
                <button key={p} type="button" className={`chip ${d.letterPos === p ? 'chip-on' : ''}`} onClick={() => set({ letterPos: p })}>{p}</button>
              ))}
            </div>
          )}
        </Section>
      )}

      <Section title="추가 옵션" hint="필요한 것만 골라 주세요.">
        <div className="space-y-2">
          {EXTRAS.map((e) => {
            const included = e.id === 'clearbox' && cat?.boxIncluded;
            const on = included || d.extras.includes(e.id);
            return (
              <label key={e.id} className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3.5 transition ${on ? 'border-mocha bg-[#FBF3EF]' : 'border-line bg-white'} ${included ? 'opacity-70' : ''}`}>
                <input type="checkbox" className="h-5 w-5 accent-[#8C6D5E]" checked={!!on} disabled={!!included}
                  onChange={() => set({ extras: d.extras.includes(e.id) ? d.extras.filter((x) => x !== e.id) : [...d.extras, e.id] })} />
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-bold">{e.name}</div>
                  <div className="text-[12.5px] text-mute">{included ? '와인잔 케이크는 투명 상자가 기본 포함이에요' : e.desc}</div>
                </div>
                <span className="tnum shrink-0 text-[14px] font-semibold text-mocha">{included ? '포함' : `+${won(e.price)}`}</span>
              </label>
            );
          })}
        </div>
      </Section>
    </div>
  );
}
