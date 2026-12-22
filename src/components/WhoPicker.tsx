// ───────────────────────────────────────────────
// 처음 열면 "누구세요?" (v24): 가족이 링크를 열었을 때 대표님 이름으로 시작하지 않게
// ───────────────────────────────────────────────
import { motion } from 'framer-motion';
import { useState } from 'react';
import { useFamily } from '../hooks/useFamily';
import { withDoll } from '../lib/doll';
import { roleOf, ROLE_ORDER } from '../lib/types';
import { AnimalDoll, DOLL_HEAD_VIEW } from './AnimalDoll';

const KEY = 'bdj_me_chosen';

export default function WhoPicker() {
  const { snap, me, setMe, practice } = useFamily();
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(KEY) !== '1' && localStorage.getItem('bdj_me2') === null;
    } catch {
      return false;
    }
  });
  const [pick, setPick] = useState(me);
  if (!open || practice) return null;

  const done = () => {
    setMe(pick);
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      /* 무시 */
    }
    setOpen(false);
  };

  return (
    <motion.div className="safe-top safe-bottom fixed inset-0 z-[3000] mx-auto flex max-w-md flex-col bg-[#FBF6EC] px-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <div className="pt-8 text-center">
        <div className="text-[44px]">👣</div>
        <h1 className="mt-1 text-[26px] font-black text-[#5B3F36]">발도장에 오신 걸 환영해요!</h1>
        <p className="mt-2 text-[16px] font-semibold text-[#8A6A5E]">나는 누구예요? 내 이름을 눌러 주세요</p>
      </div>
      <div className="mt-6 grid flex-1 grid-cols-2 content-start gap-3 overflow-y-auto pb-4">
        {ROLE_ORDER.map((id) => {
          const r = roleOf(id);
          const look = withDoll(snap?.members[id]?.look ?? r.look, id);
          const on = pick === id;
          return (
            <button
              key={id}
              onClick={() => setPick(id)}
              className="flex items-center gap-2.5 rounded-[22px] bg-white p-2.5 text-left active:scale-[0.98]"
              style={{ boxShadow: on ? `0 0 0 3px ${r.color}` : '0 0 0 1.5px #EADFCB' }}
            >
              <span className="h-14 w-14 shrink-0 overflow-hidden rounded-full" style={{ background: r.soft }}>
                <span className="mt-1.5 block h-14 w-14">
                  <AnimalDoll look={look} only="head" viewBox={DOLL_HEAD_VIEW} clip />
                </span>
              </span>
              <span className="min-w-0">
                <span className="block text-[16px] font-extrabold leading-tight text-[#2B211E]">{r.nick}</span>
                <span className="block text-[14px] font-semibold text-[#9B8B80]">{r.real}</span>
              </span>
            </button>
          );
        })}
      </div>
      <button onClick={done} className="mb-4 h-14 w-full rounded-2xl text-[18px] font-extrabold text-white active:scale-[0.99]" style={{ background: roleOf(pick).color }}>
        {roleOf(pick).nick}{/[가-힣]$/.test(roleOf(pick).nick) && (roleOf(pick).nick.charCodeAt(roleOf(pick).nick.length - 1) - 0xac00) % 28 !== 0 && (roleOf(pick).nick.charCodeAt(roleOf(pick).nick.length - 1) - 0xac00) % 28 !== 8 ? '으로' : '로'} 시작하기
      </button>
      <p className="mb-3 text-center text-[12px] text-[#B0A296]">나중에 MY → 나는 누구?에서 바꿀 수 있어요</p>
    </motion.div>
  );
}
