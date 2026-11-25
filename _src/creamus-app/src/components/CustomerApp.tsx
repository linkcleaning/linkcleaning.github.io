import { useEffect, useRef, useState } from 'react';
import { SHOP } from '../config';
import { buildSummary, emptyDraft, getCat, getSize, priceLines, total, type Draft } from '../lib/draft';
import { useToast } from '../lib/toast';
import { storage } from '../services/storageService';
import type { Order } from '../types';
import Logo from './Logo';
import Stepper from './Stepper';
import StepCake from './StepCake';
import StepDesign from './StepDesign';
import StepPickup, { validatePickup } from './StepPickup';
import StepDone from './StepDone';
import StickyBar from './StickyBar';
import HeroMarquee from './HeroMarquee';
import EventBanners from './EventBanners';
import ScrollTop from './ScrollTop';

const DRAFT_KEY = 'creamus.draft.v1';

function loadDraft(): Draft {
  try {
    const v = localStorage.getItem(DRAFT_KEY);
    if (v) return { ...emptyDraft(), ...JSON.parse(v), photos: [], agree: false };
  } catch { /* 새로 시작 */ }
  return emptyDraft();
}

export default function CustomerApp({ onAdmin }: { onAdmin: () => void }) {
  const [d, setD] = useState<Draft>(loadDraft);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [done, setDone] = useState<{ id: string; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const set = (p: Partial<Draft>) => { setD((x) => ({ ...x, ...p })); if (errors.length) setErrors([]); };

  useEffect(() => {
    const { photos: _p, ...rest } = d;
    void _p;
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(rest)); } catch { /* 무시 */ }
  }, [d]);

  /* 단계마다 브라우저 기록을 남겨서, 휴대폰 '뒤로'(밀어서 뒤로 가기)도 이전 단계로 가게 해요 */
  const show = (n: number) => { setStep(n); setErrors([]); requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' })); };
  const go = (n: number) => {
    if (n > step) window.history.pushState({ creamusStep: n }, '');
    else window.history.replaceState({ creamusStep: n }, '');
    show(n);
  };
  const back = (n: number) => {
    const diff = step - n;
    if (diff > 0 && (window.history.state?.creamusStep ?? 0) === step && step < 3) window.history.go(-diff);
    else go(n);
  };
  useEffect(() => {
    if (window.history.state?.creamusStep === undefined) window.history.replaceState({ creamusStep: 0 }, '');
    const onPop = (e: PopStateEvent) => {
      if (window.location.hash.startsWith('#/admin')) return;
      const n = e.state?.creamusStep;
      if (typeof n === 'number') setStep((cur) => (cur === 3 ? 3 : n)), setErrors([]), window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  async function submit() {
    const errs = validatePickup(d);
    if (errs.length) {
      setErrors(errs.map((e) => e[0]));
      toast(errs[0][1]);
      return;
    }
    setSaving(true);
    try {
      const id = await storage.nextOrderId();
      const text = buildSummary(d, id);
      const c = getCat(d)!, s = getSize(d)!;
      for (const p of d.photos) await storage.putPhoto(p.id, p.blob);
      const order: Order = {
        id, createdAt: Date.now(), status: '입금대기', categoryId: c.id, categoryName: c.name, sizeName: s.name,
        flavor: c.flavor && !s.noFlavor ? d.flavor : null, chocoSheet: d.chocoSheet, designs: d.designs, designNote: d.designNote,
        lettering: d.lettering, letterPos: d.letterPos, extras: d.extras,
        photos: d.photos.map((p) => ({ id: p.id, memo: p.memo, width: p.width, height: p.height, bytes: p.bytes })),
        pickupDate: d.pickupDate, pickupTime: d.pickupTime, name: d.name.trim(), phone: d.phone, request: d.request,
        total: total(d), summaryText: text, source: '앱',
        occasion: d.occasion, colors: d.colors, shopPicks: d.shopPicks, substitute: d.substitute
      };
      await storage.saveOrder(order);
      setDone({ id, text });
      localStorage.removeItem(DRAFT_KEY);
      go(3);
    } catch {
      toast('저장 공간이 부족해요. 사진 수를 줄여 다시 시도해 주세요');
    } finally {
      setSaving(false);
    }
  }

  const cat = getCat(d), size = getSize(d);
  const lines = priceLines(d);
  const barLabel = cat && size ? `${cat.name} ${size.name} · 실시간 예상 견적` : '케이크를 골라 주세요';

  function next() {
    if (step === 0) {
      if (!cat) return toast('케이크 종류를 골라 주세요');
      if (!size) return toast('사이즈를 골라 주세요');
      go(1);
    } else if (step === 1) go(2);
    else if (step === 2) submit();
  }

  function newOrder() {
    d.photos.forEach((p) => URL.revokeObjectURL(p.url));
    setD(emptyDraft()); setDone(null); window.history.replaceState({ creamusStep: 0 }, ''); show(0);
  }

  return (
    <div ref={top} className={step < 3 ? 'pb-44' : 'pb-10'}>
      <header className="sticky top-0 z-30 border-b border-line/60 bg-cream/90 px-5 pb-3 pt-[max(14px,env(safe-area-inset-top))] backdrop-blur">
        <div className="flex items-end justify-between">
          <Logo onSecret={onAdmin} />
          <a href={`tel:${SHOP.phone}`} className="rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-mute">문의하기</a>
        </div>
        <div className="mt-3.5"><Stepper step={step} onJump={back} /></div>
      </header>

      {step === 0 && (
        <div className="px-4 pt-5">
          <div className="rise mb-4 px-1">
            <h1 className="h-serif text-[27px] leading-[1.25]">당신의 하루에 꼭 맞는<br />케이크를 지어 드려요</h1>
            <p className="mt-2 text-[14px] leading-relaxed text-mute">광안리 작은 공방에서 주문받은 만큼만 손으로 만들어요.</p>
          </div>
          <HeroMarquee />
          <EventBanners onNewYear={() => {
            set({ occasion: '연말 · 새해', categoryId: 'lettering', sizeId: null });
            toast('새해 레터링 케이크로 골라 두었어요. 사이즈를 골라 주세요');
            setTimeout(() => document.getElementById('size-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
          }} />
          <StepCake d={d} set={set} />
        </div>
      )}
      {step === 1 && <div className="px-4 pt-5"><StepDesign d={d} set={set} /></div>}
      {step === 2 && <div className="px-4 pt-5"><StepPickup d={d} set={set} errors={errors} /></div>}
      {step === 3 && done && <div className="px-4 pt-5"><StepDone d={d} orderId={done.id} text={done.text} onNew={newOrder} /></div>}

      <ScrollTop bottom={step < 3 ? 112 : 24} />
      {step < 3 && (
        <>
          <footer className="mt-8 px-6 text-center text-[11.5px] leading-relaxed text-mute/80">
            {SHOP.name} · {SHOP.address}<br />
            <button type="button" onClick={onAdmin} className="mt-2 text-[11px] text-mute/50 underline underline-offset-2">사장님 관리</button>
          </footer>
          <StickyBar
            label={barLabel}
            total={total(d)}
            lines={lines}
            cta={step === 2 ? (saving ? '저장 중…' : '주문서 완성') : '다음'}
            disabled={saving}
            onNext={next}
            onBack={step > 0 ? () => back(step - 1) : undefined}
          />
        </>
      )}
    </div>
  );
}
