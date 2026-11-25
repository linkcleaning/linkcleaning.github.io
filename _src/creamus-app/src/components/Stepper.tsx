const LABELS = ['케이크', '디자인', '픽업', '완료'];
export default function Stepper({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {LABELS.map((l, i) => (
        <div key={l} className="flex flex-1 flex-col gap-1.5">
          <div className={`h-[3px] rounded-full transition-colors duration-500 ${i <= step ? 'bg-mocha' : 'bg-line'}`} />
          <span className={`text-[11px] font-semibold ${i === step ? 'text-ink' : 'text-mute/70'}`}>{i + 1}. {l}</span>
        </div>
      ))}
    </div>
  );
}
