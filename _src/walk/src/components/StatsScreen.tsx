// ───────────────────────────────────────────────
// 기록: 주 단위(월~일) 걸음 그래프 · 지난주 비교 · 나의 걸기 기록 · 가족 활동
// ───────────────────────────────────────────────
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Info } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useFamily } from '../hooks/useFamily';
import { loadSessions } from '../hooks/useTerritoryTracker';
import { dateKey, emptyDay, formatEvent, sortedMembers, tileCounts } from '../lib/game';
import { goalOf, Member, RoleId, roleOf } from '../lib/types';
import StampCalendar from './StampCalendar';
import { MiniAvatar } from './CharacterAvatar';
import { Card, fmtDuration, fmtNum, PageTitle } from './ui';

const WD = ['월', '화', '수', '목', '금', '토', '일'];

function timeAgo(t: number) {
  const s = Math.floor((Date.now() - t) / 1000);
  if (s < 60) return '방금';
  if (s < 3600) return `${Math.floor(s / 60)}분 전`;
  if (s < 86400) return `${Math.floor(s / 3600)}시간 전`;
  return `${Math.floor(s / 86400)}일 전`;
}

/** offset 0 = 이번 주, -1 = 지난주 … (월요일 시작) */
function weekDays(offset: number) {
  const now = new Date();
  const mon = new Date(now);
  mon.setHours(0, 0, 0, 0);
  mon.setDate(now.getDate() - ((now.getDay() + 6) % 7) + offset * 7);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mon);
    d.setDate(mon.getDate() + i);
    return d;
  });
}

function weekSteps(m: Member, offset: number) {
  return weekDays(offset).map((d) => ({ d, key: dateKey(d), ...(m.daily[dateKey(d)] ?? emptyDay()) }));
}

export default function StatsScreen({ onViewLand }: { onViewLand: (id: RoleId) => void }) {
  const { snap, me } = useFamily();
  const [who, setWho] = useState<RoleId>(me);
  const [offset, setOffset] = useState(0);
  const [info, setInfo] = useState(false);
  const sessions = useMemo(() => loadSessions().filter((x) => x.me === me), [me]);
  const runs = sessions.filter((x) => x.mode === 'run');
  const weekStartMs = weekDays(0)[0].getTime();
  const runWeekKm = runs.filter((x) => x.startedAt >= weekStartMs).reduce((a, x) => a + x.meters, 0) / 1000;
  const bestPace = runs.filter((x) => x.meters >= 1000).reduce((b, x) => Math.min(b, (x.durationMs / x.meters) * 1000), Infinity);
  if (!snap) return null;

  const m = snap.members[who];
  const today = dateKey();
  const rows = weekSteps(m, offset);
  const prev = weekSteps(m, offset - 1);
  const pastRows = rows.filter((r) => r.key <= today);
  const avg = pastRows.length ? pastRows.reduce((a, r) => a + r.steps, 0) / pastRows.length : 0;
  const prevAvg = prev.reduce((a, r) => a + r.steps, 0) / 7;
  const diff = avg - prevAvg;
  const max = Math.max(1000, ...rows.map((r) => r.steps));
  const first = rows[0].d;
  const last = rows[6].d;
  const range = `${first.getMonth() + 1}월 ${first.getDate()}일 – ${first.getMonth() === last.getMonth() ? '' : `${last.getMonth() + 1}월 `}${last.getDate()}일`;
  const sum = rows.reduce((a, r) => ({ meters: a.meters + r.meters, captured: a.captured + r.captured, stolen: a.stolen + r.stolen }), { meters: 0, captured: 0, stolen: 0 });
  const counts = tileCounts(snap);
  const color = roleOf(who).color;
  const hasData = prev.some((r) => r.steps > 0);

  return (
    <div className="min-h-full bg-paper px-5 pb-8">
      <PageTitle>기록</PageTitle>

      {/* 가족 선택 */}
      <div className="mb-3 flex gap-2 overflow-x-auto">
        {sortedMembers(snap).map((x) => (
          <button
            key={x.id}
            onClick={() => setWho(x.id)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full border-[1.5px] py-1 pl-1 pr-3 text-[13px] font-bold transition ${who === x.id ? 'border-ink text-ink' : 'border-line text-sub'}`}
          >
            <MiniAvatar member={x.id} look={x.look} size={26} ring={false} />
            {x.id === me ? '나' : x.name}
          </button>
        ))}
      </div>

      <Card>
        {/* 주 이동 */}
        <div className="flex items-center justify-between">
          <button onClick={() => setOffset((o) => Math.max(-2, o - 1))} disabled={offset <= -2} className="flex h-11 w-11 items-center justify-center rounded-xl border-[1.5px] border-line bg-paper text-ink disabled:opacity-30">
            <ChevronLeft size={20} />
          </button>
          <span className="text-[18px] font-extrabold text-ink">{range}</span>
          <button onClick={() => setOffset((o) => Math.min(0, o + 1))} disabled={offset >= 0} className="flex h-11 w-11 items-center justify-center rounded-xl border-[1.5px] border-line bg-paper text-ink disabled:opacity-30">
            <ChevronRight size={20} />
          </button>
        </div>

        <div className="mt-6 flex items-start justify-between">
          <div>
            <div className="flex items-end gap-1.5">
              <span className="mb-1 text-[15px] font-semibold text-sub">하루 평균</span>
              <span className="text-[44px] font-black leading-none tracking-tighter text-ink">{fmtNum(avg)}</span>
              <span className="mb-1 text-[17px] font-extrabold text-ink">걸음</span>
            </div>
            {hasData && Math.abs(diff) >= 1 && (
              <p className={`mt-2 text-[15px] font-bold ${diff < 0 ? 'text-[#E5484D]' : 'text-mint'}`}>
                {diff < 0 ? '지난 주에 비해 걸음 수가 줄었어요.' : '지난 주보다 더 많이 걸었어요! 👏'}
              </p>
            )}
          </div>
          <button onClick={() => setInfo((v) => !v)} className="p-1 text-sub" aria-label="설명">
            <Info size={20} />
          </button>
        </div>
        {info && <p className="mt-2 rounded-xl bg-paper px-3 py-2 text-[12px] text-sub">오늘까지 지난 날들의 평균이에요. 워치 연결 시 워치 걸음 수가, 웹에서는 지도에서 걸은 걸음이 쌓여요.</p>}

        {/* 막대 (기록이 하나도 없으면 안내) */}
        {rows.every((r) => r.steps === 0) && (
          <div className="mt-6 flex flex-col items-center rounded-2xl bg-paper py-5 text-center">
            <span className="text-[30px]">👟</span>
            <p className="mt-1 text-[16px] font-extrabold text-ink">{who === me ? '오늘 첫 산책을 시작해 보세요!' : '이번 주엔 아직 걸은 기록이 없어요'}</p>
            <p className="mt-1 text-[13px] text-sub">걸으면 요일별 걸음 막대가 여기 쌓여요</p>
          </div>
        )}
        <div className={`mt-8 flex h-44 items-end justify-between gap-2 ${rows.every((r) => r.steps === 0) ? 'hidden' : ''}`}>
          {rows.map((r, i) => {
            const isToday = r.key === today;
            const future = r.key > today;
            const h = future || r.steps === 0 ? 7 : Math.max(10, (r.steps / max) * 100);
            return (
              <div key={r.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                {!future && r.steps > 0 && <span className="text-[12px] font-semibold text-sub">{r.steps >= 1000 ? `${(r.steps / 1000).toFixed(1)}k` : r.steps}</span>}
                <motion.div
                  className="w-full max-w-[34px] rounded-t-[10px]"
                  style={{ background: future || r.steps === 0 ? '#E4E5E8' : isToday ? color : `${color}55` }}
                  initial={{ height: 0 }}
                  animate={{ height: `${h}%` }}
                  transition={{ delay: i * 0.03, type: 'spring', damping: 18 }}
                />
                <span className={`text-[14px] ${isToday ? 'font-extrabold text-ink' : 'text-sub'}`}>{WD[i]}</span>
              </div>
            );
          })}
        </div>
      </Card>

      {/* 발자국 도장 달력 */}
      <h2 className="mt-8 text-[22px] font-extrabold text-ink">🐾 발자국 도장 달력</h2>
      <Card className="mt-3">
        <StampCalendar m={m} isMe={who === me} />
      </Card>

      {/* 이번 주 땅 요약 */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Mini label="새로 점령" value={sum.captured} unit="칸" color={color} />
        <Mini label="뺏은 구역" value={sum.stolen} unit="칸" color="#F59E0B" />
        <button onClick={() => onViewLand(who)} className="text-left">
          <Mini label={who === me ? '지금 내 땅 ›' : '지금 가진 땅 ›'} value={counts[who]} unit="칸" color={color} />
        </button>
      </div>
      <p className="mt-2 text-center text-[12px] text-sub">이번 주 {(sum.meters / 1000).toFixed(1)}km · 하루 목표 {fmtNum(goalOf(snap.members[who]))}걸음</p>

      {/* 달리기 기록 */}
      {runs.length > 0 && (
        <>
          <h2 className="mt-9 text-[22px] font-extrabold text-ink">🏃 나의 달리기</h2>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Mini label="이번 주 거리" value={Number(runWeekKm.toFixed(1))} unit="km" color="#EA580C" />
            <Mini label="달린 횟수" value={runs.length} unit="번" color="#EA580C" />
            <div className="rounded-2xl bg-mist px-3 py-3 text-center">
              <div className="text-[12px] font-semibold text-sub">최고 페이스</div>
              <div className="mt-0.5 text-[20px] font-black text-[#EA580C]">{bestPace ? paceStr(bestPace) : '-'}</div>
            </div>
          </div>
        </>
      )}

      {/* 나의 걸기 기록 */}
      <h2 className="mt-9 text-[22px] font-extrabold text-ink">나의 걷기·달리기 기록</h2>
      {sessions.length === 0 ? (
        <p className="mt-4 text-[15px] text-sub">아직 기록이 없어요. 걷기를 마치면 여기에 쌓여요.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {sessions.slice(0, 15).map((x) => {
            const d = new Date(x.startedAt);
            return (
              <li key={x.id} className="flex items-center justify-between rounded-2xl bg-mist px-4 py-3.5">
                <div>
                  <div className="text-[15px] font-bold text-ink">
                    {x.mode === 'run' ? '🏃 ' : '🚶 '}
                    {d.getMonth() + 1}월 {d.getDate()}일 {d.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })}
                  </div>
                  <div className="mt-0.5 text-[13px] text-sub">
                    {fmtDuration(x.durationMs)} · {x.meters >= 1000 ? `${(x.meters / 1000).toFixed(2)}km` : `${x.meters}m`}
                    {x.mode === 'run' && x.meters >= 200 ? ` · 페이스 ${paceStr((x.durationMs / x.meters) * 1000)}` : ` · 구역 ${x.tiles}칸`}
                  </div>
                </div>
                <span className="text-[17px] font-extrabold text-ink">{fmtNum(x.steps)}걸음</span>
              </li>
            );
          })}
        </ul>
      )}

      {/* 가족 활동 */}
      <h2 className="mt-9 text-[22px] font-extrabold text-ink">가족 활동</h2>
      {snap.events.length === 0 && <p className="mt-4 text-[15px] text-sub">아직 활동이 없어요. 지도에서 첫 땅을 점령해 보세요!</p>}
      <ul className="mt-2 divide-y divide-line">
        {snap.events.slice(0, 20).map((e) => (
          <li key={e.id} className="flex items-center gap-3 py-3">
            <MiniAvatar member={e.actor} look={snap.members[e.actor]?.look} size={32} ring={false} />
            <span className="flex-1 text-[14px] text-ink">{formatEvent(e, me, snap.members)}</span>
            <span className="shrink-0 text-[12px] text-sub">{timeAgo(e.at)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function paceStr(msPerKm: number) {
  if (!isFinite(msPerKm)) return '-';
  const sec = Math.round(msPerKm / 1000);
  return `${Math.floor(sec / 60)}'${String(sec % 60).padStart(2, '0')}"`;
}

function Mini({ label, value, unit, color }: { label: string; value: number; unit: string; color: string }) {
  return (
    <div className="rounded-2xl bg-mist px-3 py-3 text-center">
      <div className="text-[12px] font-semibold text-sub">{label}</div>
      <div className="mt-0.5 text-[22px] font-black" style={{ color }}>
        {value}
        <span className="ml-0.5 text-[12px] font-bold text-sub">{unit}</span>
      </div>
    </div>
  );
}
