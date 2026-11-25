import { EXTRAS } from '../data/menu';
import { getCat, type Draft } from '../lib/draft';
import { letterLen, won } from '../lib/format';
import { SHOP } from '../config';
import PhotoUploader from './PhotoUploader';
import Section from './Section';
import ShopPicker from './ShopPicker';
import { COLORS, LETTER_IDEAS, SUBSTITUTES } from '../data/extras';

type Props = { d: Draft; set: (p: Partial<Draft>) => void };

export default function StepDesign({ d, set }: Props) {
  const cat = getCat(d);
  const n = letterLen(d.lettering);
  const over = n > SHOP.letterLimit;
  return (
    <div className="space-y-4">
      <Section no="Step 02" title="크림어스 사진에서 고르기" hint="‘이 디자인처럼’ 하고 싶은 사진을 눌러 주세요. 사진마다 이름표(예: 생화-02)가 주문서에 같이 적혀요.">
        <ShopPicker catId={d.categoryId} picks={d.shopPicks} onChange={(shopPicks) => set({ shopPicks })} />
      </Section>

      <Section title="내 사진 올리기" hint="인스타에서 저장한 디자인, 손그림 도안, 달력·포토 케이크에 넣을 사진도 좋아요. 큰 사진도 자동으로 가볍게 줄여서 올라가요.">
        <PhotoUploader photos={d.photos} onChange={(photos) => set({ photos })} />
      </Section>

      <Section title="원하는 색감" hint="말로 설명하기 어려운 색은 눌러서 골라 주세요. (최대 3개)">
        <div className="grid grid-cols-4 gap-2">
          {COLORS.map(([n, hex]) => {
            const on = d.colors.includes(n);
            return (
              <button key={n} type="button" onClick={() => set({ colors: on ? d.colors.filter((x) => x !== n) : d.colors.length >= 3 ? d.colors : [...d.colors, n] })}
                className={`flex flex-col items-center gap-1.5 rounded-2xl border py-2.5 transition ${on ? 'border-mocha bg-[#FBF3EF]' : 'border-line bg-white'}`}>
                <span className={`h-8 w-8 rounded-full border border-black/5 ${on ? 'ring-2 ring-mocha ring-offset-2' : ''}`} style={{ background: hex }} />
                <span className="text-[12px] font-semibold">{n}</span>
              </button>
            );
          })}
        </div>
        <label className="label">더 자세한 설명 <span className="font-normal">(선택)</span></label>
        <textarea className="field resize-none" rows={2} value={d.designNote} maxLength={200}
          onChange={(e) => set({ designNote: e.target.value })} placeholder="예) 리본은 작게, 꽃은 한쪽으로 몰아서, 전체적으로 심플하게" />
        <label className="label">꽃 · 재료가 없을 때</label>
        <div className="flex flex-wrap gap-2">
          {SUBSTITUTES.map((v) => <button key={v} type="button" onClick={() => set({ substitute: v })} className={`chip ${d.substitute === v ? 'chip-on' : ''}`}>{v}</button>)}
        </div>
      </Section>

      {cat?.letter && (
        <Section title="레터링 문구" hint={cat.id === 'calendar' ? '달력에 표시할 날짜와 문구를 적어 주세요.' : `공백 빼고 ${SHOP.letterLimit}자까지 기본이에요. 넘으면 +${won(SHOP.letterOverFee)}원이에요.`}>
          <div className="relative">
            <input className="field pr-20" value={d.lettering} maxLength={40} onChange={(e) => set({ lettering: e.target.value })}
              placeholder={cat.id === 'calendar' ? '예) 11월 25일 ♥ 우리 1주년' : '예) 생일 축하해 우리 언니'} />
            <span className={`tnum absolute right-4 top-1/2 -translate-y-1/2 text-[13px] font-semibold ${over ? 'text-[#C2564B]' : 'text-mute'}`}>{n}/{SHOP.letterLimit}</span>
          </div>
          <p className="mt-1.5 text-[12px] text-mute">줄을 바꾸고 싶은 곳에 <b className="text-ink">/</b> 를 넣어 주세요. 예) 생일 축하해/우리 언니</p>
          {d.occasion && LETTER_IDEAS[d.occasion] && (
            <div className="mt-3">
              <div className="mb-1.5 text-[12px] font-semibold text-mute">‘{d.occasion}’ 추천 문구</div>
              <div className="flex flex-wrap gap-1.5">
                {LETTER_IDEAS[d.occasion].map((t) => <button key={t} type="button" onClick={() => set({ lettering: t })} className="chip py-1.5 text-[13px]">{t}</button>)}
              </div>
            </div>
          )}
          {d.lettering.trim() && (
            <div className="mt-4 flex items-center gap-4 rounded-2xl bg-cream p-4">
              <div className="grid h-[124px] w-[124px] shrink-0 place-items-center rounded-full border-[6px] border-white bg-[#FFFBF5] shadow-soft">
                <div className="px-2 text-center font-serif text-[13px] font-bold leading-snug text-mocha [&>div]:whitespace-nowrap">
                  {d.lettering.split('/').map((l, i) => <div key={i}>{l.trim()}</div>)}
                </div>
              </div>
              <p className="text-[12.5px] leading-relaxed text-mute">이렇게 줄이 나뉘어 들어가요.<br />이름·날짜 <b className="text-ink">맞춤법</b>을 한 번 더 확인해 주세요. 픽업 전날부터는 바꾸기 어려워요.</p>
            </div>
          )}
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
                  <div className="text-[12.5px] text-mute">{included ? '이 케이크는 투명 상자가 기본 포함이에요' : e.desc}</div>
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
