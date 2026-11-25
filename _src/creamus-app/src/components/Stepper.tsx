const LABELS = ['케이크', '디자인', '픽업', '완료'];

/** 단계 표시 — 지나온 단계(1~3)는 눌러서 바로 돌아갈 수 있어요. 완료 뒤에는 잠겨요 */
export default function Stepper({ step, onJump }: { step: number; onJump?: (n: number) => void }) {
  const locked = step === 3;
  return (
    <div className="flex items-center gap-1.5">
      {LABELS.map((l, i) => {
        const can = !locked && i < step && !!onJump;
        return (
          <button key={l} type="button" disabled={!can} onClick={() => can && onJump!(i)}
            className={`flex flex-1 flex-col gap-1.5 text-left ${can ? 'cursor-pointer active:opacity-60' : 'cursor-default'}`}>
            <span className={`h-[3px] w-full rounded-full transition-colors duration-500 ${i <= step ? 'bg-mocha' : 'bg-line'}`} />
            <span className={`text-[11px] font-semibold ${i === step ? 'text-ink' : can ? 'text-mocha underline decoration-dotted underline-offset-2' : 'text-mute/70'}`}>{i + 1}. {l}</span>
          </button>
        );
      })}
    </div>
  );
}
