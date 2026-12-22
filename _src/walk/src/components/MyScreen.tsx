// ───────────────────────────────────────────────
// MY (설정 목록형): 프로필 · 미니미 꾸미기 · 나는 누구 · 가족 코드 · 워치 · 위치 · 테스트
// ───────────────────────────────────────────────
import { Check, ChevronRight, Cloud, HardDrive, RefreshCw, RotateCcw } from 'lucide-react';
import { ReactNode, useRef, useState } from 'react';
import { useFamily } from '../hooks/useFamily';
import type { HealthSync } from '../hooks/useWatchHealthSync';
import { dateKey, emptyDay } from '../lib/game';
import { goalOf, RoleId, roleOf, ROLE_ORDER } from '../lib/types';
import { migrateLook } from '../lib/items';
import CharacterAvatar, { MiniAvatar } from './CharacterAvatar';
import { APP_VERSION, Coin, PageTitle, Sheet } from './ui';

type Panel = null | 'name' | 'who' | 'family' | 'watch' | 'test' | 'goal' | 'backup';

function Group({ children }: { children: ReactNode }) {
  return <div className="mt-4 overflow-hidden rounded-[24px] bg-mist">{children}</div>;
}

function Row({ icon, title, value, onClick, right, dot }: { icon?: ReactNode; title: string; value?: string; onClick?: () => void; right?: ReactNode; dot?: boolean }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3.5 px-5 py-[18px] text-left active:bg-black/[0.03]">
      {icon && <span className="flex h-9 w-9 shrink-0 items-center justify-center">{icon}</span>}
      <span className="flex flex-1 items-center gap-2 text-[17px] font-semibold text-ink">
        {title}
        {dot && <span className="h-2 w-2 rounded-full bg-[#E5484D]" />}
      </span>
      {value && <span className="text-[15px] text-sub">{value}</span>}
      {right ?? <ChevronRight size={20} className="text-sub" />}
    </button>
  );
}

export default function MyScreen({ health, bot, setBot, onCloset, onAdmin, onDex }: { health: HealthSync; bot: boolean; setBot: (v: boolean) => void; onCloset: () => void; onAdmin: () => void; onDex: () => void }) {
  const { snap, me, setMe, familyId, setFamilyId, backend, error, practice, setPractice } = useFamily();
  const [panel, setPanel] = useState<Panel>(null);
  const [code, setCode] = useState(familyId);
  const [name, setName] = useState('');
  const [saved, setSaved] = useState('');
  const [goalIn, setGoalIn] = useState('');
  if (!snap || !backend) return null;
  const my = snap.members[me];
  const myDay = my.daily[dateKey()] ?? emptyDay();

  const flash = (t: string) => {
    setSaved(t);
    setTimeout(() => setSaved(''), 1500);
  };

  const watchValue = !health.isNative ? '앱에서 연결' : health.authorized ? '연결됨' : '연결 안 됨';
  const watchName = health.platform === 'healthkit' ? '애플워치 · 건강 앱' : health.platform === 'healthconnect' ? '갤럭시워치 · Health Connect' : '워치 걸음 수 연결';

  return (
    <div className="min-h-full bg-paper px-5 pb-10">
      <PageTitle>MY</PageTitle>

      <Group>
        <Row title={my.name} value="편집" onClick={() => setPanel('name')} />
      </Group>

      <Group>
        <Row icon={<div className="-m-3"><CharacterAvatar member={me} look={my.look} size={52} shadow={false} noImage /></div>} title="미니미 꾸미기" onClick={onCloset} />
        <Row icon={<span className="text-[26px]">📖</span>} title="몬스터 도감" value={`${Object.values(my.dex ?? {}).reduce((a, b) => a + b, 0)}마리`} onClick={onDex} />
        <Row icon={<MiniAvatar member={me} look={my.look} size={34} ring={false} />} title="나는 누구?" value={roleOf(me).real} onClick={() => setPanel('who')} />
      </Group>

      <Group>
        <Row icon={<Coin size={26} />} title="보유 코인" value={`${my.coins.toLocaleString()}개`} right={<span />} />
        <Row icon={<span className="text-[24px]">👣</span>} title="오늘 걸음" value={`${myDay.steps.toLocaleString()}걸음`} right={<span />} />
        <Row icon={<span className="text-[24px]">🎯</span>} title="일일 목표 걸음 수" value={`${goalOf(my).toLocaleString()}걸음`} onClick={() => setPanel('goal')} />
        <Row icon={<span className="text-[24px]">💾</span>} title="데이터 백업 · 복원" onClick={() => setPanel('backup')} />
      </Group>

      <Group>
        <Row title="가족 코드" value={familyId} onClick={() => setPanel('family')} dot={backend.mode === 'local' && !practice} />
        <Row title={watchName} value={watchValue} onClick={() => setPanel('watch')} dot={health.isNative && !health.authorized} />
        <Row
          title="혼자 연습 모드"
          onClick={() => setPractice(!practice)}
          right={
            <span className={`relative h-8 w-14 rounded-full transition ${practice ? 'bg-gold' : 'bg-line'}`}>
              <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${practice ? 'left-7' : 'left-1'}`} />
            </span>
          }
        />
        {backend.mode === 'local' && (
          <Row
            title="가족 봇 움직이기"
            onClick={() => setBot(!bot)}
            right={
              <span className={`relative h-8 w-14 rounded-full transition ${bot ? 'bg-mint' : 'bg-line'}`}>
                <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${bot ? 'left-7' : 'left-1'}`} />
              </span>
            }
          />
        )}
      </Group>

      {backend.mode === 'local' && (
        <Group>
          <Row title="테스트 · 데모 데이터" onClick={() => setPanel('test')} />
        </Group>
      )}

      <div className="mt-8 flex items-center justify-center text-[10px] text-sub/50">
        <HiddenDoor onOpen={onAdmin}>발도장 {APP_VERSION}</HiddenDoor>
      </div>

      {/* ── 패널들 ── */}
      <Sheet open={panel === 'name'} onClose={() => setPanel(null)} title="이름 편집">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={my.name} maxLength={10} autoFocus className="w-full rounded-2xl bg-mist px-4 py-4 text-[17px] outline-none focus:ring-2 focus:ring-mint" />
        <p className="mt-2 text-[12px] text-sub">가족들 화면에 이 이름으로 보여요. (예: 청소하는 아빠)</p>
        <button
          onClick={async () => {
            if (!name.trim()) return;
            await backend.updateMember(me, { name: name.trim() });
            setName('');
            setPanel(null);
            flash('이름 저장!');
          }}
          className="mt-4 w-full rounded-2xl bg-ink py-4 text-[16px] font-bold text-white"
        >
          저장
        </button>
      </Sheet>

      <Sheet open={panel === 'goal'} onClose={() => setPanel(null)} title="일일 목표 걸음 수">
        <div className="grid grid-cols-3 gap-2">
          {[3000, 5000, 6000, 8000, 10000, 12000].map((g) => (
            <button
              key={g}
              onClick={async () => {
                await backend.updateMember(me, { goal: g });
                setPanel(null);
                flash(`목표 ${g.toLocaleString()}걸음!`);
              }}
              className={`rounded-2xl py-4 text-[16px] font-extrabold ${goalOf(my) === g ? 'bg-ink text-white' : 'bg-mist text-ink'}`}
            >
              {g.toLocaleString()}
            </button>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <input value={goalIn} onChange={(e) => setGoalIn(e.target.value.replace(/[^0-9]/g, ''))} inputMode="numeric" placeholder="직접 입력 (1,000~30,000)" className="min-w-0 flex-1 rounded-2xl bg-mist px-4 py-3.5 text-[16px] outline-none focus:ring-2 focus:ring-mint" />
          <button
            onClick={async () => {
              const g = Math.round(Number(goalIn) / 100) * 100;
              if (!(g >= 1000 && g <= 30000)) return flash('1,000~30,000 사이로 적어 주세요');
              await backend.updateMember(me, { goal: g });
              setGoalIn('');
              setPanel(null);
              flash(`목표 ${g.toLocaleString()}걸음!`);
            }}
            className="rounded-2xl bg-ink px-5 text-[15px] font-bold text-white"
          >
            저장
          </button>
        </div>
        <p className="mt-2 text-[12px] text-sub">홈 화면 목표 막대와 기록 화면에 바로 반영돼요.</p>
      </Sheet>

      <Sheet open={panel === 'backup'} onClose={() => setPanel(null)} title="데이터 백업 · 복원">
        <p className="text-[13px] leading-relaxed text-sub">
          땅·걸음·코인은 가족 서버에 저장돼서 폰을 바꿔도 그대로예요. 백업 파일에는 꾸미기·산 아이템·도감·목표와 이 폰에만 있는 산책 기록이 들어가요.
        </p>
        <button
          onClick={async () => {
            const local: Record<string, string> = {};
            for (let i = 0; i < localStorage.length; i++) {
              const k = localStorage.key(i)!;
              if (k.startsWith('bdj')) local[k] = localStorage.getItem(k) ?? '';
            }
            const data = { app: 'baldojang', v: 1, at: new Date().toISOString(), me, member: { look: my.look, owned: my.owned, dex: my.dex ?? {}, goal: my.goal ?? null, coins: my.coins }, local };
            const text = JSON.stringify(data);
            const fname = `발도장-백업-${roleOf(me).nick}-${dateKey()}.json`;
            const file = new File([text], fname, { type: 'application/json' });
            try {
              if (navigator.canShare?.({ files: [file] })) {
                await navigator.share({ files: [file], title: '발도장 백업' });
                return flash('백업 파일을 보냈어요');
              }
            } catch {
              /* 공유 취소 → 다운로드로 */
            }
            const a = document.createElement('a');
            a.href = URL.createObjectURL(file);
            a.download = fname;
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 4000);
            flash('백업 파일을 저장했어요');
          }}
          className="mt-4 w-full rounded-2xl bg-ink py-4 text-[16px] font-bold text-white"
        >
          백업 파일 만들기
        </button>
        <label className="mt-2 block w-full cursor-pointer rounded-2xl bg-mist py-4 text-center text-[16px] font-bold text-ink">
          백업 파일로 복원하기
          <input
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              try {
                const d = JSON.parse(await f.text());
                if (d?.app !== 'baldojang' || !d.member) throw new Error('bad');
                if (d.me !== me && !confirm(`${roleOf(d.me).nick}의 백업이에요. 그래도 ${roleOf(me).nick}에게 복원할까요?`)) return;
                for (const [k, v] of Object.entries(d.local ?? {})) if (k.startsWith('bdj') && typeof v === 'string') localStorage.setItem(k, v);
                const dex = { ...(my.dex ?? {}) };
                for (const [k, v] of Object.entries((d.member.dex ?? {}) as Record<string, number>)) dex[k] = Math.max(dex[k] ?? 0, Number(v) || 0);
                const owned = Array.from(new Set([...(my.owned ?? []), ...((d.member.owned ?? []) as string[])]));
                await backend.updateMember(me, { look: migrateLook(d.member.look ?? my.look), owned, dex, ...(d.member.goal ? { goal: d.member.goal } : {}) });
                setPanel(null);
                flash('복원했어요! 잠시 후 새로 고칠게요');
                setTimeout(() => location.reload(), 1200);
              } catch {
                flash('발도장 백업 파일이 아니에요');
              }
            }}
          />
        </label>
        <p className="mt-2 text-[12px] text-sub">코인은 복원하지 않아요 (서버 값 그대로). 코인 조정은 관리인에게 말해 주세요.</p>
      </Sheet>

      <Sheet open={panel === 'who'} onClose={() => setPanel(null)} title="나는 누구?">
        <div className="grid grid-cols-2 gap-2.5">
          {ROLE_ORDER.map((r: RoleId) => {
            const ro = roleOf(r);
            const on = me === r;
            return (
              <button
                key={r}
                onClick={() => {
                  setMe(r);
                  setPanel(null);
                }}
                className="flex items-center gap-2.5 rounded-2xl p-2.5 text-left"
                style={{ background: on ? ro.soft : '#F7F7F8', boxShadow: on ? `inset 0 0 0 2px ${ro.color}` : undefined }}
              >
                <MiniAvatar member={r} look={snap.members[r]?.look} size={40} ring={false} />
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-extrabold" style={{ color: on ? ro.color : '#1F2430' }}>
                    {snap.members[r]?.name ?? ro.nick}
                  </span>
                  <span className="block text-[12px] text-sub">{ro.real}</span>
                </span>
              </button>
            );
          })}
        </div>
      </Sheet>

      <Sheet open={panel === 'family'} onClose={() => setPanel(null)} title="가족 코드">
        <p className="text-[14px] text-sub">가족 모두 같은 코드를 넣으면 걸음·땅이 실시간으로 공유돼요.</p>
        <input value={code} onChange={(e) => setCode(e.target.value)} className="mt-3 w-full rounded-2xl bg-mist px-4 py-4 text-[17px] outline-none focus:ring-2 focus:ring-mint" />
        <button
          onClick={() => {
            setFamilyId(code);
            setPanel(null);
            flash('가족 코드 적용!');
          }}
          className="mt-3 w-full rounded-2xl bg-mint py-4 text-[16px] font-bold text-white"
        >
          적용
        </button>
        <div className="mt-4 flex items-center gap-2 rounded-2xl bg-mist px-4 py-3 text-[13px] text-ink">
          {backend.mode !== 'local' ? <Cloud size={16} className="text-mint" /> : <HardDrive size={16} className="text-gold" />}
          {backend.mode !== 'local' ? '가족 저장소(맞고·링크 더비와 같은 곳)에 실시간 연결됨' : practice ? '혼자 연습 모드예요. 이 폰에만 저장돼요.' : '연결이 안 돼서 이 폰에만 저장 중이에요.'}
        </div>
        {error && <p className="mt-2 text-[12px] text-[#E11D48]">{error}</p>}
      </Sheet>

      <Sheet open={panel === 'watch'} onClose={() => setPanel(null)} title="워치 걸음 수 연결">
        {health.isNative ? (
          <>
            <p className="text-[14px] text-sub">
              {health.platform === 'healthkit' ? '애플워치 걸음은 아이폰 "건강" 앱에 모여요. 허용하면 자동으로 가져와요.' : '갤럭시워치 → 삼성 헬스 → Health Connect 순서로 연결돼 있어야 해요.'}
            </p>
            {!health.authorized ? (
              <button onClick={health.requestPermission} className="mt-4 w-full rounded-2xl bg-mint py-4 text-[16px] font-bold text-white">
                걸음 수 읽기 허용하기
              </button>
            ) : (
              <button onClick={health.refresh} className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-mist py-4 text-[16px] font-bold text-ink">
                <RefreshCw size={17} className={health.status === 'syncing' ? 'animate-spin' : ''} /> 지금 동기화
              </button>
            )}
            <p className="mt-3 text-[12px] text-sub">
              {health.lastSync ? `마지막 동기화 ${new Date(health.lastSync).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })} · ` : ''}
              {health.message}
            </p>
          </>
        ) : (
          <p className="rounded-2xl bg-mist px-4 py-3 text-[14px] text-sub">워치 연결은 아이폰·안드로이드 앱으로 설치했을 때 쓸 수 있어요. 웹에서는 지도 테스트 모드와 산책 바의 걸음이 기록돼요.</p>
        )}
      </Sheet>

      <Sheet open={panel === 'test'} onClose={() => setPanel(null)} title="테스트 · 데모 데이터">
        <p className="text-[14px] text-sub">PC에서 탭을 2개 열고 한쪽은 아빠, 한쪽은 엄마로 바꾸면 실시간 대결을 시험할 수 있어요.</p>
        <button
          onClick={async () => {
            if (confirm('데모 데이터를 처음 상태로 되돌릴까요?')) {
              await backend.resetDemo?.();
              setPanel(null);
              flash('초기화 완료');
            }
          }}
          className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-2xl bg-mist py-4 text-[15px] font-bold text-ink"
        >
          <RotateCcw size={16} /> 데모 데이터 초기화
        </button>
      </Sheet>

      {saved && (
        <div className="fixed bottom-40 left-1/2 z-[1500] flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[13px] font-bold text-white">
          <Check size={14} /> {saved}
        </div>
      )}
    </div>
  );
}

// 관리인 숨은 입구: 버전 글자를 2초 꾹 누르거나, 빠르게 5번 톡톡 (그다음 비밀번호)
function HiddenDoor({ onOpen, children }: { onOpen: () => void; children: ReactNode }) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const taps = useRef<number[]>([]);
  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  return (
    <span
      className="select-none px-3 py-2"
      style={{ WebkitTouchCallout: 'none', WebkitUserSelect: 'none' }}
      onPointerDown={() => {
        clear();
        timer.current = setTimeout(() => {
          timer.current = null;
          navigator.vibrate?.(30);
          onOpen();
        }, 2000);
      }}
      onPointerUp={clear}
      onPointerLeave={clear}
      onPointerCancel={clear}
      onClick={() => {
        const now = Date.now();
        taps.current = [...taps.current.filter((t) => now - t < 2500), now];
        if (taps.current.length >= 5) {
          taps.current = [];
          onOpen();
        }
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </span>
  );
}
