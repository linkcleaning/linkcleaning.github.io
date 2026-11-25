import { CATEGORIES, CHOCO_SHEET_FEE, DESIGNS, FLAVORS } from '../data/menu';
import { flavorAllowed, getCat, type Draft } from '../lib/draft';
import { won } from '../lib/format';
import Section from './Section';

type Props = { d: Draft; set: (p: Partial<Draft>) => void };

function Slice({ color, choco }: { color: string; choco: boolean }) {
  const sheet = choco ? '#7A4B33' : '#EFD29C';
  return (
    <svg viewBox="0 0 60 52" className="h-[46px] w-[52px] shrink-0" aria-hidden="true">
      <ellipse cx="30" cy="49" rx="27" ry="2.5" fill="#EFE4DA" />
      <rect x="3" y="4" width="54" height="44" rx="6" fill="#FFFCF7" stroke="#EADFD3" />
      {[10, 26, 42].map((y) => <rect key={y} x="6" y={y - 4} width="48" height="8" fill={sheet} />)}
      {[18, 34].map((y) => <rect key={y} x="6" y={y - 4} width="48" height="8" fill={color} />)}
    </svg>
  );
}

export default function StepCake({ d, set }: Props) {
  const cat = getCat(d);
  return (
    <div className="space-y-4">
      <Section no="Step 01" title="어떤 케이크를 준비할까요?" hint="크림어스의 대표 라인업이에요.">
        <div className="grid grid-cols-2 gap-2.5">
          {CATEGORIES.map((c, i) => {
            const on = d.categoryId === c.id;
            const min = Math.min(...c.sizes.map((s) => s.price));
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => set({ categoryId: c.id, sizeId: c.sizes.length === 1 ? c.sizes[0].id : null, designs: [], chocoSheet: false, extras: d.extras.filter((x) => x !== 'clearbox') })}
                className={`relative flex flex-col items-start rounded-[18px] border p-3.5 text-left transition active:scale-[.98] ${on ? 'border-mocha bg-[#FBF3EF] ring-2 ring-mocha/20' : 'border-line bg-white'} ${i === 0 ? 'col-span-2' : ''}`}
              >
                <span className="text-[26px] leading-none">{c.emoji}</span>
                <span className="mt-2.5 text-[16px] font-bold">{c.name}</span>
                <span className="mt-0.5 text-[12.5px] leading-snug text-mute">{c.tagline}</span>
                <span className="tnum mt-2 text-[13px] font-semibold text-mocha">{won(min)}원~</span>
                {on && <span className="pop absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full bg-mocha text-[13px] text-white">✓</span>}
                {i === 0 && <span className="absolute right-3 bottom-3 rounded-full bg-rose/15 px-2.5 py-1 text-[11px] font-bold text-mocha">BEST</span>}
              </button>
            );
          })}
        </div>
      </Section>

      {cat && (
        <Section key={cat.id + 'size'} title="사이즈" hint={cat.note}>
          <div className="space-y-2">
            {cat.sizes.map((s) => {
              const on = d.sizeId === s.id;
              return (
                <button key={s.id} type="button" onClick={() => set({ sizeId: s.id })}
                  className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3.5 text-left transition ${on ? 'border-mocha bg-[#FBF3EF]' : 'border-line bg-white'}`}>
                  <div className="flex items-center gap-3">
                    <span className={`grid h-5 w-5 place-items-center rounded-full border-2 ${on ? 'border-mocha' : 'border-line'}`}>{on && <span className="h-2.5 w-2.5 rounded-full bg-mocha" />}</span>
                    <div>
                      <div className="text-[16px] font-bold">{s.name}{s.ppl && <span className="ml-1.5 text-[12.5px] font-medium text-mute">{s.ppl}</span>}</div>
                      <div className="text-[12.5px] text-mute">{s.desc}</div>
                    </div>
                  </div>
                  <div className="tnum text-[16px] font-bold">{won(s.price)}<span className="text-[12px] font-medium text-mute">원</span></div>
                </button>
              );
            })}
          </div>
        </Section>
      )}

      {cat && d.sizeId && (
        <Section key={cat.id + 'flavor'} title="시트 & 크림 맛" hint={flavorAllowed(d) ? '케이크를 잘랐을 때 단면이에요. 빵 사이 크림이 맛을 결정해요.' : undefined}>
          {flavorAllowed(d) ? (
            <>
              <div className="space-y-2">
                {FLAVORS.map((f) => {
                  const on = d.flavor === f.name;
                  return (
                    <button key={f.name} type="button" onClick={() => set({ flavor: f.name })}
                      className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition ${on ? 'border-mocha bg-[#FBF3EF]' : 'border-line bg-white'}`}>
                      <Slice color={f.color} choco={d.chocoSheet} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-[15.5px] font-bold">{f.name}</span>
                          <span className="tnum shrink-0 text-[13px] font-semibold text-mocha">{f.price ? `+${won(f.price)}원` : '기본'}</span>
                        </div>
                        <div className="text-[12.5px] leading-snug text-mute">{f.desc}</div>
                        <div className="mt-0.5 text-[12px] font-medium text-rose">{f.tag}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
              <button type="button" onClick={() => set({ chocoSheet: !d.chocoSheet })} className={`chip mt-3 ${d.chocoSheet ? 'chip-on' : ''}`}>
                초코 시트로 변경 <span className="opacity-70">+{won(CHOCO_SHEET_FEE)}</span>
              </button>
            </>
          ) : (
            <p className="rounded-2xl bg-cream px-4 py-3 text-[14px] text-mute">이 케이크는 맛 선택 없이 플레인으로 준비돼요.</p>
          )}
        </Section>
      )}

      {cat?.design && d.sizeId && (
        <Section key={cat.id + 'design'} title="디자인 추가" hint="선택 사항이에요. 디자인에 따라 금액이 조금 달라질 수 있어요.">
          <div className="flex flex-wrap gap-2">
            {DESIGNS.map(([n, p]) => {
              const on = d.designs.includes(n);
              return (
                <button key={n} type="button" className={`chip ${on ? 'chip-on' : ''}`}
                  onClick={() => set({ designs: on ? d.designs.filter((x) => x !== n) : [...d.designs, n] })}>
                  {n} <span className="tnum opacity-70">+{won(p)}</span>
                </button>
              );
            })}
          </div>
        </Section>
      )}
    </div>
  );
}
