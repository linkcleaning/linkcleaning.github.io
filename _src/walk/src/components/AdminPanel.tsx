// ───────────────────────────────────────────────
// 관리인 메뉴 (한승우 전용 · 맞고/링크 더비와 같은 비밀번호)
//  · 코인 넣기 · 빼기 · 금액 맞추기 · 아이템 선물 · 땅 비우기(새 시즌)
// ───────────────────────────────────────────────
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, Gift, Lock, Trash2, UserMinus, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useFamily } from '../hooks/useFamily';
import { tileCounts } from '../lib/game';
import { ITEMS } from '../lib/items';
import { checkAdmin, setAdminPin } from '../lib/sharedBackend';
import { BUILTIN_SPOTS, REPEAT_LABEL, Spot, SpotRepeat } from '../lib/spots';
import { BASE_IDS, newRosterEntry, RoleId, roleOf, ROLE_ORDER } from '../lib/types';
import { MiniAvatar } from './CharacterAvatar';
import { Coin } from './ui';

let unlockedThisSession = false;

export default function AdminPanel({ open, onClose, pos }: { open: boolean; onClose: () => void; pos: { lat: number; lng: number } }) {
  return <AnimatePresence>{open && <Panel onClose={onClose} pos={pos} />}</AnimatePresence>;
}

function Panel({ onClose, pos }: { onClose: () => void; pos: { lat: number; lng: number } }) {
  const [unlocked, setUnlocked] = useState(unlockedThisSession);
  return (
    <motion.div
      className="safe-top fixed inset-0 z-[1900] mx-auto flex max-w-md flex-col bg-paper"
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 30, stiffness: 300 }}
    >
      <div className="flex items-center justify-between px-5 pt-3">
        <button onClick={onClose} className="flex h-[46px] w-[46px] items-center justify-center rounded-2xl border-[1.5px] border-line" aria-label="뒤로">
          <ChevronLeft size={24} />
        </button>
        <h1 className="text-[19px] font-extrabold text-ink">👑 관리인</h1>
        <span className="w-[46px]" />
      </div>
      {unlocked ? (
        <Manage pos={pos} />
      ) : (
        <Unlock
          onOk={() => {
            unlockedThisSession = true;
            setUnlocked(true);
          }}
        />
      )}
    </motion.div>
  );
}

function Unlock({ onOk }: { onOk: () => void }) {
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [state, setState] = useState<'ask' | 'new'>('ask');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const go = async () => {
    setBusy(true);
    setErr('');
    if (state === 'new') {
      if (pw.length < 4) setErr('4자리 이상으로 정해 주세요');
      else if (pw !== pw2) setErr('두 번 입력한 비밀번호가 달라요');
      else if (await setAdminPin(pw)) onOk();
      else setErr('인터넷 연결을 확인해 주세요');
      setBusy(false);
      return;
    }
    const r = await checkAdmin(pw);
    setBusy(false);
    if (r === 'ok') onOk();
    else if (r === 'wrong') setErr('비밀번호가 달라요');
    else if (r === 'none') setState('new');
    else setErr('관리인 메뉴는 인터넷이 연결돼야 열려요');
  };

  return (
    <div className="flex flex-1 flex-col items-center px-6 pt-16">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gold-soft text-gold-deep">
        <Lock size={28} />
      </div>
      <p className="mt-4 text-center text-[15px] text-sub">
        {state === 'new' ? '처음이에요! 관리인 비밀번호를 정해 주세요.\n(맞고 · 링크 더비와 같이 쓰여요)' : '길쭈기 맞고 · 링크 더비와 같은 관리인 비밀번호를 넣어 주세요.'}
      </p>
      <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} autoFocus placeholder="비밀번호" className="mt-6 w-full rounded-2xl bg-mist px-4 py-4 text-center text-[18px] tracking-widest outline-none focus:ring-2 focus:ring-gold" />
      {state === 'new' && (
        <input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} placeholder="한 번 더" className="mt-2 w-full rounded-2xl bg-mist px-4 py-4 text-center text-[18px] tracking-widest outline-none focus:ring-2 focus:ring-gold" />
      )}
      {err && <p className="mt-3 text-[13px] font-semibold text-[#E5484D]">{err}</p>}
      <button onClick={go} disabled={busy || !pw} className="mt-5 w-full rounded-2xl bg-ink py-4 text-[16px] font-bold text-white disabled:opacity-40">
        {busy ? '확인 중…' : state === 'new' ? '비밀번호 정하기' : '열기'}
      </button>
    </div>
  );
}

function Manage({ pos }: { pos: { lat: number; lng: number } }) {
  const { snap, backend } = useFamily();
  const [open, setOpen] = useState<RoleId | null>(null);
  const [amt, setAmt] = useState('');
  const [gift, setGift] = useState('');
  const [toast, setToast] = useState('');
  const [busy, setBusy] = useState(false);
  const [nk, setNk] = useState('');
  const [rn, setRn] = useState('');
  const [gd, setGd] = useState<'m' | 'f'>('m');
  const [sp, setSp] = useState({ name: '', emoji: '🎁', coins: '300', r: '200', repeat: 'month' as SpotRepeat, coord: '' });
  if (!snap || !backend) return null;
  const counts = tileCounts(snap);

  const run = async (label: string, fn: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
      setToast(label);
    } catch {
      setToast('실패했어요. 인터넷 연결을 확인해 주세요');
    }
    setBusy(false);
    setTimeout(() => setToast(''), 1600);
  };

  const n = Math.round(Number(amt.replace(/[^0-9]/g, '')) || 0);
  const paid = ITEMS.filter((i) => i.price > 0);

  return (
    <div className="flex-1 overflow-y-auto px-5 pb-10 pt-4">
      <p className="mb-3 text-[13px] text-sub">
        {backend.mode === 'local' ? '⚠️ 지금은 이 폰 연습 모드라 이 폰에만 반영돼요.' : '가족 모두에게 바로 반영돼요. 바뀐 내역은 기록으로 남아요.'}
      </p>
      <div className="space-y-2.5">
        {ROLE_ORDER.map((id) => {
          const m = snap.members[id];
          const r = roleOf(id);
          const isOpen = open === id;
          return (
            <div key={id} className="overflow-hidden rounded-[20px] bg-mist">
              <button onClick={() => setOpen(isOpen ? null : id)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                <MiniAvatar member={id} look={m.look} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="text-[16px] font-bold text-ink">{m.name}</div>
                  <div className="text-[12px] text-sub">
                    {r.real} · 땅 {counts[id]}칸
                  </div>
                </div>
                <span className="flex items-center gap-1 text-[18px] font-extrabold text-gold-deep">
                  <Coin size={18} />
                  {m.coins.toLocaleString()}
                </span>
              </button>
              {isOpen && (
                <div className="border-t border-line px-4 pb-4 pt-3">
                  <div className="grid grid-cols-4 gap-2">
                    {[-100, 100, 500, 1000].map((d) => (
                      <button
                        key={d}
                        onClick={() => run(`${m.name} ${d > 0 ? '+' : ''}${d} 코인`, () => backend.adminCoins(id, d))}
                        className={`rounded-xl py-2.5 text-[14px] font-extrabold ${d < 0 ? 'bg-[#FDE8E8] text-[#C53030]' : 'bg-paper text-mint-deep'}`}
                      >
                        {d > 0 ? '+' : ''}
                        {d}
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 flex gap-2">
                    <input value={amt} onChange={(e) => setAmt(e.target.value)} inputMode="numeric" placeholder="직접 금액" className="min-w-0 flex-1 rounded-xl bg-paper px-3 py-2.5 text-[15px] outline-none focus:ring-2 focus:ring-gold" />
                    <button disabled={!n} onClick={() => run(`${m.name} +${n} 코인`, () => backend.adminCoins(id, n))} className="rounded-xl bg-mint px-3 text-[13px] font-bold text-white disabled:opacity-40">
                      넣기
                    </button>
                    <button disabled={!n} onClick={() => run(`${m.name} -${n} 코인`, () => backend.adminCoins(id, -Math.min(n, m.coins)))} className="rounded-xl bg-[#E5484D] px-3 text-[13px] font-bold text-white disabled:opacity-40">
                      빼기
                    </button>
                    <button disabled={!amt} onClick={() => run(`${m.name} ${n} 코인으로 맞춤`, () => backend.adminSetCoins(id, n))} className="rounded-xl bg-ink px-3 text-[13px] font-bold text-white disabled:opacity-40">
                      맞추기
                    </button>
                  </div>
                  <div className="mt-2 flex gap-2">
                    <select value={gift} onChange={(e) => setGift(e.target.value)} className="min-w-0 flex-1 rounded-xl bg-paper px-3 py-2.5 text-[14px] outline-none">
                      <option value="">아이템 선물 고르기</option>
                      {paid.filter((i) => !m.owned.includes(i.id)).map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.name} ({i.price})
                        </option>
                      ))}
                    </select>
                    <button disabled={!gift} onClick={() => run('아이템 선물 완료 🎁', async () => { await backend.adminGiveItem(id, gift); setGift(''); })} className="flex items-center gap-1 rounded-xl bg-gold px-3 text-[13px] font-bold text-white disabled:opacity-40">
                      <Gift size={14} /> 선물
                    </button>
                  </div>
                  <button
                    onClick={() => confirm(`${m.name}의 땅 ${counts[id]}칸을 모두 빈칸으로 만들까요?`) && run(`${m.name} 땅 비움`, () => backend.adminClearTiles(id))}
                    className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-paper py-2.5 text-[13px] font-bold text-sub"
                  >
                    <Trash2 size={14} /> 이 사람 땅 모두 비우기
                  </button>
                  {!BASE_IDS.includes(id) && (
                    <button
                      onClick={() => confirm(`${m.name}님을 가족 명단에서 뺄까요? (땅도 같이 비워져요)`) && run(`${m.name} 명단에서 뺐어요`, async () => { await backend.adminRemoveMember(id); setOpen(null); })}
                      className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-paper py-2.5 text-[13px] font-bold text-[#C53030]"
                    >
                      <UserMinus size={14} /> 명단에서 빼기
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 보물 장소 */}
      <div className="mt-5 rounded-[20px] bg-[#FFF8E6] p-4">
        <div className="text-[16px] font-extrabold text-ink">🎁 보물 장소 만들기</div>
        <p className="mt-1 text-[12px] text-sub">가족이 걸어서 지나가면 코인을 받는 장소예요. 기본 전국 {BUILTIN_SPOTS.length}곳에 더해서 우리 가족만의 장소를 만들 수 있어요.</p>
        <input value={sp.name} onChange={(e) => setSp({ ...sp, name: e.target.value })} maxLength={20} placeholder="장소 이름 (예: 링크클린 사무실)" className="mt-3 w-full rounded-xl bg-paper px-3 py-2.5 text-[15px] outline-none focus:ring-2 focus:ring-gold" />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {['🎁', '🏠', '🏢', '🧹', '🍰', '☕', '⛪', '🏫', '🌳', '⛰️', '🏖️', '🐶'].map((em) => (
            <button key={em} onClick={() => setSp({ ...sp, emoji: em })} className={`h-9 w-9 rounded-xl text-[20px] ${sp.emoji === em ? 'bg-gold-soft ring-2 ring-gold' : 'bg-paper'}`}>
              {em}
            </button>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          <label className="flex-1 text-[11px] font-bold text-sub">
            코인
            <input value={sp.coins} onChange={(e) => setSp({ ...sp, coins: e.target.value.replace(/[^0-9]/g, '') })} inputMode="numeric" className="mt-1 w-full rounded-xl bg-paper px-3 py-2.5 text-[15px] font-bold text-ink outline-none" />
          </label>
          <label className="flex-1 text-[11px] font-bold text-sub">
            반경
            <select value={sp.r} onChange={(e) => setSp({ ...sp, r: e.target.value })} className="mt-1 w-full rounded-xl bg-paper px-2 py-2.5 text-[14px] text-ink outline-none">
              {['50', '100', '200', '300', '500'].map((r) => (
                <option key={r} value={r}>
                  {r}m 안
                </option>
              ))}
            </select>
          </label>
          <label className="flex-1 text-[11px] font-bold text-sub">
            몇 번
            <select value={sp.repeat} onChange={(e) => setSp({ ...sp, repeat: e.target.value as SpotRepeat })} className="mt-1 w-full rounded-xl bg-paper px-2 py-2.5 text-[14px] text-ink outline-none">
              <option value="day">매일</option>
              <option value="month">매달</option>
              <option value="once">한 번만</option>
            </select>
          </label>
        </div>
        <input value={sp.coord} onChange={(e) => setSp({ ...sp, coord: e.target.value })} placeholder="좌표 (비우면 지금 내 위치) 예: 33.4996, 126.5312" className="mt-2 w-full rounded-xl bg-paper px-3 py-2.5 text-[13px] outline-none focus:ring-2 focus:ring-gold" />
        <p className="mt-1 text-[11px] text-sub">구글 지도에서 장소를 꾹 누르면 나오는 숫자를 붙여 넣어도 돼요.</p>
        <button
          disabled={!sp.name.trim() || !Number(sp.coins)}
          onClick={() => {
            const m = sp.coord.match(/(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)/);
            const lat = m ? Number(m[1]) : pos.lat;
            const lng = m ? Number(m[2]) : pos.lng;
            const spot: Spot = { id: 'c' + Date.now().toString(36), name: sp.name.trim(), emoji: sp.emoji, region: '우리 가족', lat, lng, r: Number(sp.r), coins: Number(sp.coins), repeat: sp.repeat, custom: true };
            run(`보물 장소 '${spot.name}' 만들었어요`, async () => {
              await backend.adminSaveSpot(spot);
              setSp({ ...sp, name: '', coord: '' });
            });
          }}
          className="mt-3 w-full rounded-xl bg-gold py-3 text-[15px] font-bold text-white disabled:opacity-40"
        >
          보물 장소 만들기
        </button>
        {(snap.spots ?? []).length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {(snap.spots ?? []).map((x) => (
              <li key={x.id} className="flex items-center gap-2 rounded-xl bg-paper px-3 py-2 text-[13px]">
                <span className="text-[18px]">{x.emoji}</span>
                <span className="min-w-0 flex-1 truncate font-bold text-ink">
                  {x.name} <span className="font-semibold text-sub">· {x.coins}코인 · {x.r}m · {REPEAT_LABEL[x.repeat]}</span>
                </span>
                <button onClick={() => confirm(`'${x.name}' 보물 장소를 지울까요?`) && run('지웠어요', () => backend.adminDeleteSpot(x.id))} className="text-[#C53030]">
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 가족 추가 */}
      <div className="mt-5 rounded-[20px] bg-mist p-4">
        <div className="flex items-center gap-1.5 text-[16px] font-extrabold text-ink">
          <UserPlus size={18} className="text-mint" /> 가족 추가
        </div>
        <p className="mt-1 text-[12px] text-sub">추가하면 모든 폰의 '나는 누구?' · 순위 · 지도에 바로 나와요. 색은 자동으로 정해져요.</p>
        <div className="mt-3 flex gap-2">
          <input value={nk} onChange={(e) => setNk(e.target.value)} maxLength={8} placeholder="별명 (예: 바다돌이)" className="min-w-0 flex-1 rounded-xl bg-paper px-3 py-2.5 text-[15px] outline-none focus:ring-2 focus:ring-mint" />
          <input value={rn} onChange={(e) => setRn(e.target.value)} maxLength={6} placeholder="이름" className="w-[90px] rounded-xl bg-paper px-3 py-2.5 text-[15px] outline-none focus:ring-2 focus:ring-mint" />
        </div>
        <div className="mt-2 flex gap-2">
          {(['m', 'f'] as const).map((g) => (
            <button key={g} onClick={() => setGd(g)} className="flex-1 rounded-xl py-2.5 text-[14px] font-bold" style={gd === g ? { background: g === 'm' ? '#3B82F6' : '#E9468F', color: '#FFF' } : { background: '#FFF', color: '#8A90A0' }}>
              {g === 'm' ? '남자' : '여자'}
            </button>
          ))}
          <button
            disabled={!nk.trim()}
            onClick={() => run(`${nk.trim()}님 추가 완료!`, async () => { await backend.adminAddMember(newRosterEntry(nk.trim(), rn.trim(), gd)); setNk(''); setRn(''); })}
            className="flex-[1.3] rounded-xl bg-mint py-2.5 text-[14px] font-bold text-white disabled:opacity-40"
          >
            추가하기
          </button>
        </div>
      </div>

      <button
        onClick={() => confirm('모든 가족의 땅을 다 지우고 새 시즌을 시작할까요? (코인·옷은 그대로)') && run('새 시즌 시작! 땅이 모두 비었어요', () => backend.adminClearTiles(null))}
        className="mt-6 w-full rounded-2xl border-[1.5px] border-[#F5C2C2] py-3.5 text-[14px] font-bold text-[#C53030]"
      >
        모든 땅 초기화 (새 시즌)
      </button>

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-10 z-[2000] flex justify-center">
          <div className="rounded-full bg-ink px-4 py-2 text-[13px] font-bold text-white">{toast}</div>
        </div>
      )}
    </div>
  );
}
