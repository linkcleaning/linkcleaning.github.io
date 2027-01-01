// ───────────────────────────────────────────────
// 레벨·배지 시트 + 알림함 (v25)
// ───────────────────────────────────────────────
import { motion } from 'framer-motion';
import { useRef, useState } from 'react';
import { useFamily } from '../hooks/useFamily';
import { formatEvent } from '../lib/game';
import { badgeState, levelOf } from '../lib/progress';
import type { FamilyEvent, Member, RoleId, Snapshot } from '../lib/types';
import { Coin, fmtNum, Sheet } from './ui';

export function LevelBar({ m, onClick }: { m: Member; onClick?: () => void }) {
  const L = levelOf(m);
  return (
    <button onClick={onClick} className="flex items-center gap-2 rounded-full bg-[#2B211E] py-1 pl-1 pr-3 text-white active:scale-95">
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5A524] text-[12px] font-black text-[#2B211E]">{L.lv}</span>
      <span className="text-left leading-tight">
        <span className="block text-[11px] font-bold text-white/70">Lv.{L.lv}</span>
        <span className="block text-[13px] font-extrabold">{L.title}</span>
      </span>
    </button>
  );
}

export function useBadgeReady(m: Member | undefined, tiles: number) {
  if (!m) return 0;
  return badgeState(m, tiles).filter((x) => x.done && !x.claimed).length;
}

export function ProgressSheet({ open, onClose, tiles }: { open: boolean; onClose: () => void; tiles: number }) {
  const { snap, me, backend } = useFamily();
  const [busy, setBusy] = useState('');
  const [got, setGot] = useState('');
  const claiming = useRef(new Set<string>());
  const m = snap?.members[me];
  if (!m || !backend) return null;
  const L = levelOf(m);
  const list = badgeState(m, tiles);
  const claim = async (id: string, coins: number) => {
    if (busy || claiming.current.has(id) || (m.badges ?? []).includes(id)) return;
    claiming.current.add(id);
    setBusy(id);
    try {
      await backend.updateMember(me, { badges: [...(m.badges ?? []), id] });
      await backend.addCoins(me, coins);
      setGot(id);
      setTimeout(() => setGot(''), 1600);
    } finally {
      setBusy('');
    }
  };
  return (
    <Sheet open={open} onClose={onClose} title="내 레벨 · 배지">
      <div className="rounded-[22px] p-4 text-white" style={{ background: 'linear-gradient(135deg,#2B211E,#5B3F36)' }}>
        <div className="flex items-center gap-3">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F5A524] text-[24px] font-black text-[#2B211E]">{L.lv}</span>
          <div>
            <div className="text-[13px] font-bold text-white/70">Lv.{L.lv}</div>
            <div className="text-[22px] font-black">{L.title}</div>
          </div>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/15">
          <motion.div className="h-full rounded-full bg-[#F5A524]" initial={{ width: 0 }} animate={{ width: `${L.pct}%` }} />
        </div>
        <div className="mt-1.5 flex justify-between text-[12px] text-white/70">
          <span>경험치 {fmtNum(L.xp)}</span>
          <span>다음 레벨까지 {fmtNum(L.next - L.xp)}</span>
        </div>
        <p className="mt-2 text-[11.5px] text-white/60">걸음 100보 = 1 · 칸 칠하기 10 · 뺏기 15 · 몬스터 20 · 보물 장소 30</p>
      </div>

      <h3 className="mt-5 text-[18px] font-extrabold text-ink">
        배지 <span className="text-[13px] text-sub">{list.filter((x) => x.claimed).length}/{list.length}</span>
      </h3>
      <div className="mt-2 grid grid-cols-3 gap-2 pb-6">
        {list.map(({ b, done, claimed, prog }) => (
          <div key={b.id} className="relative flex flex-col items-center rounded-2xl bg-mist px-2 pb-2.5 pt-3 text-center" style={{ opacity: done || claimed ? 1 : 0.55 }}>
            <span className="text-[30px]" style={{ filter: done || claimed ? 'none' : 'grayscale(1)' }}>
              {b.emoji}
            </span>
            <span className="mt-1 text-[13px] font-extrabold text-ink">{b.name}</span>
            <span className="mt-0.5 text-[10.5px] leading-tight text-sub">{b.how}</span>
            {claimed ? (
              <span className="mt-1.5 rounded-full bg-mint-soft px-2 py-0.5 text-[10.5px] font-extrabold text-mint-deep">{got === b.id ? `+${b.coins} 받았어요!` : '받음 ✓'}</span>
            ) : done ? (
              <button onClick={() => claim(b.id, b.coins)} className="mt-1.5 flex items-center gap-0.5 rounded-full bg-[#F5A524] px-2.5 py-1 text-[11px] font-extrabold text-white active:scale-95">
                <Coin size={11} /> {b.coins} 받기
              </button>
            ) : prog ? (
              <span className="mt-1.5 text-[10.5px] font-bold text-sub">
                {fmtNum(prog[0])}/{fmtNum(prog[1])}
              </span>
            ) : (
              <span className="mt-1.5 text-[10.5px] font-bold text-sub">
                <Coin size={10} /> {b.coins}
              </span>
            )}
          </div>
        ))}
      </div>
    </Sheet>
  );
}

// ── 알림함 ──
const READ_KEY = (me: string) => `bdj_inbox_read_${me}`;

/** 나에게 온 소식: 내 땅을 뺏거나 밟음 · 응원 받음 · 가족이 보물/몬스터 */
export function inboxOf(snap: Snapshot, me: RoleId): FamilyEvent[] {
  return snap.events
    .filter((e) => (e.target === me && e.actor !== me) || (e.actor !== me && (e.type === 'treasure' || e.type === 'catch')))
    .slice(0, 40);
}

export function useUnread(snap: Snapshot | null, me: RoleId) {
  if (!snap) return 0;
  let last = 0;
  try {
    last = Number(localStorage.getItem(READ_KEY(me)) ?? 0);
  } catch {
    /* 무시 */
  }
  return inboxOf(snap, me).filter((e) => e.at > last).length;
}

const ICON: Record<string, string> = { steal: '😱', trespass: '👀', cheer: '💌', treasure: '🎁', catch: '🐾', claim: '🟩' };

export function InboxSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { snap, me } = useFamily();
  if (!snap) return null;
  const list = inboxOf(snap, me);
  const close = () => {
    try {
      localStorage.setItem(READ_KEY(me), String(Date.now()));
    } catch {
      /* 무시 */
    }
    onClose();
  };
  const ago = (t: number) => {
    const m = Math.round((Date.now() - t) / 60000);
    return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.round(m / 60)}시간 전` : `${Math.round(m / 1440)}일 전`;
  };
  return (
    <Sheet open={open} onClose={close} title="알림">
      {list.length === 0 ? (
        <div className="py-10 text-center text-[15px] text-sub">
          <div className="text-[36px]">🔔</div>
          아직 온 소식이 없어요
          <br />
          가족이 내 땅을 뺏거나 응원하면 여기 쌓여요
        </div>
      ) : (
        <ul className="divide-y divide-line pb-6">
          {list.map((e) => (
            <li key={e.id} className="flex items-start gap-3 py-3">
              <span className="text-[24px]">{ICON[e.type] ?? '🔔'}</span>
              <span className="flex-1 text-[15px] font-semibold leading-snug text-ink">{formatEvent(e, me, snap.members)}</span>
              <span className="shrink-0 text-[12px] text-sub">{ago(e.at)}</span>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}
