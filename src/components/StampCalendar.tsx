// ───────────────────────────────────────────────
// 발자국 도장 달력 (v23): 하루 목표를 채운 날에 내 동물 발자국 도장 쾅!
// ───────────────────────────────────────────────
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { dateKey } from '../lib/game';
import { pawSvg } from '../lib/paws';
import { goalOf, Member } from '../lib/types';

const PAW_OF: Record<string, string> = { horse: 'clover', cat: 'cat', bear: 'bear', dog: 'dog', rabbit: 'rabbit', pig: 'heart' };
const STAMP_INK = ['#E2574C', '#E9468F', '#F08A24', '#3E9B5C', '#5B82B8'];

/** 오늘(아직 못 채웠으면 어제)부터 거꾸로 이어진 달성 일수 */
export function streakOf(m: Member) {
  const goal = goalOf(m);
  const d = new Date();
  if ((m.daily[dateKey(d)]?.steps ?? 0) < goal) d.setDate(d.getDate() - 1);
  let n = 0;
  while ((m.daily[dateKey(d)]?.steps ?? 0) >= goal) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export default function StampCalendar({ m, isMe }: { m: Member; isMe: boolean }) {
  const [off, setOff] = useState(0);
  const goal = goalOf(m);
  const now = new Date();
  const base = new Date(now.getFullYear(), now.getMonth() + off, 1);
  const y = base.getFullYear();
  const mo = base.getMonth();
  const first = (new Date(y, mo, 1).getDay() + 6) % 7; // 월요일 시작
  const days = new Date(y, mo + 1, 0).getDate();
  const today = dateKey();
  const paw = PAW_OF[m.look.animal ?? 'horse'] ?? 'human';
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const monthDone = Array.from({ length: days }, (_, i) => dateKey(new Date(y, mo, i + 1))).filter((k) => (m.daily[k]?.steps ?? 0) >= goal).length;
  const streak = streakOf(m);

  return (
    <div>
      <div className="flex items-center justify-between">
        <button onClick={() => setOff((o) => Math.max(-2, o - 1))} disabled={off <= -2} className="flex h-10 w-10 items-center justify-center rounded-xl border-[1.5px] border-line bg-paper disabled:opacity-30" aria-label="이전 달">
          <ChevronLeft size={18} />
        </button>
        <span className="text-[17px] font-extrabold text-ink">
          {y}년 {mo + 1}월 <span className="text-[13px] font-bold text-sub">도장 {monthDone}개</span>
        </span>
        <button onClick={() => setOff((o) => Math.min(0, o + 1))} disabled={off >= 0} className="flex h-10 w-10 items-center justify-center rounded-xl border-[1.5px] border-line bg-paper disabled:opacity-30" aria-label="다음 달">
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="mt-3 rounded-2xl bg-[#FFF4E2] px-4 py-2.5 text-center text-[14px] font-extrabold text-[#9A5B12]">
        {streak >= 2 ? `🔥 연속 ${streak}일째 달성!` : streak === 1 ? '👣 오늘도 이어 가면 연속 2일!' : isMe ? `하루 ${goal.toLocaleString()}걸음을 채우면 도장 쾅!` : '아직 이어진 도장이 없어요'}
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-sub">
        {['월', '화', '수', '목', '금', '토', '일'].map((w) => (
          <span key={w} className={w === '일' ? 'text-[#E5484D]' : ''}>{w}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (!d) return <span key={i} />;
          const k = dateKey(new Date(y, mo, d));
          const steps = m.daily[k]?.steps ?? 0;
          const ok = steps >= goal;
          const isToday = k === today;
          const future = k > today;
          const ink = STAMP_INK[d % STAMP_INK.length];
          return (
            <div
              key={i}
              className="relative flex aspect-square flex-col items-center justify-center rounded-xl"
              style={{ background: isToday ? '#E9F7F1' : '#FAFAFB', boxShadow: isToday ? 'inset 0 0 0 1.5px #10B981' : undefined, opacity: future ? 0.45 : 1 }}
            >
              <span className={`absolute left-1 top-0.5 text-[10px] font-bold ${isToday ? 'text-mint-deep' : 'text-sub'}`}>{d}</span>
              {ok ? (
                <span style={{ transform: `rotate(${(d * 37) % 40 - 20}deg)`, opacity: 0.9 }} dangerouslySetInnerHTML={{ __html: pawSvg(paw, ink, 26) }} />
              ) : steps > 0 && !future ? (
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[#D9DCE2]" />
              ) : null}
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-center text-[11px] text-sub">하루 목표 {goal.toLocaleString()}걸음을 채운 날에 {m.look.animal ? '동물' : ''} 발자국 도장이 찍혀요 · 회색 점은 걸었지만 목표 전</p>
    </div>
  );
}
