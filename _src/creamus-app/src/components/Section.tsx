import type { ReactNode } from 'react';
export default function Section({ no, title, hint, children, className = '', id }: { no?: string; title: string; hint?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`card rise scroll-mt-32 p-5 ${className}`}>
      <div className="mb-4">
        {no && <div className="eyebrow">{no}</div>}
        <h2 className="h-serif text-[21px] leading-tight">{title}</h2>
        {hint && <p className="mt-1.5 text-[13.5px] leading-relaxed text-mute">{hint}</p>}
      </div>
      {children}
    </section>
  );
}
