// ───────────────────────────────────────────────
// 발도장 · 우리가족 땅따먹기 걷기 앱
// 하단 탭 4개: 홈 | 발자국 지도 | 기록 | MY
// ───────────────────────────────────────────────
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import AdminPanel from './components/AdminPanel';
import ClosetScreen from './components/ClosetScreen';
import HomeScreen from './components/HomeScreen';
import LocationGuide from './components/LocationGuide';
import WalkScreen from './components/WalkScreen';
import { TreasureFound, TreasureSheet, useTreasureHunter } from './components/Treasure';
import type { Spot } from './lib/spots';
import { useWalkReward, WalkWon } from './components/WalkCount';
import ARScreen, { requestMotion } from './components/ARScreen';
import { DexSheet } from './components/Dex';
import { AR_NEAR_M, type Spawn } from './lib/monsters';
import MyScreen from './components/MyScreen';
import StatsScreen from './components/StatsScreen';
import TerritoryMapScreen from './components/TerritoryMapScreen';
import { BottomNav, TabId, WalkBar } from './components/ui';
import { FamilyProvider, useFamily } from './hooks/useFamily';
import { useTerritoryTracker } from './hooks/useTerritoryTracker';
import { useWatchHealthSync } from './hooks/useWatchHealthSync';
import { neighborTiles } from './lib/grid';
import { ROLE_ORDER } from './lib/types';
import { dollKey } from './components/ClosetScreen';
import { safeDollLook } from './lib/doll';
import WhoPicker from './components/WhoPicker';
import { TopButton } from './components/ui';
import { ensureNotify, notifyNow } from './lib/notify';
import { formatEvent } from './lib/game';

function Shell() {
  const { backend, me, snap } = useFamily();
  const mainRef = useRef<HTMLElement>(null);
  const [showTop, setShowTop] = useState(false);
  // 미니미 꾸미기: 이 폰에 저장된 게 서버보다 최신이면 서버에 다시 올리기 (껐다 켜도 유지)
  const dollSynced = useRef('');
  useEffect(() => {
    const m = snap?.members[me];
    if (!m || !backend || dollSynced.current === me) return;
    dollSynced.current = me;
    try {
      const raw = localStorage.getItem(dollKey(me));
      if (!raw) return;
      const local = JSON.parse(raw) as { look: Record<string, unknown>; owned: string[]; at: number };
      if ((local.at ?? 0) > (m.look.dollAt ?? 0) + 1000) {
        // 산 아이템·코인은 가족 서버가 기준 → 폰 저장본으로는 코디(입은 옷)만 되살리고, 서버에 없는 옷은 입히지 않음
        void backend.updateMember(me, { look: safeDollLook(m.look, local.look, m.owned ?? []) });
      }
    } catch {
      /* 무시 */
    }
  }, [snap, me, backend]);
  // 폰 알림: 앱이 뒤에 있을 때 내 땅을 뺏기거나 응원을 받으면 바로 알려 주기 (스토어 앱)
  const notifiedAt = useRef(Date.now());
  useEffect(() => {
    void ensureNotify();
  }, []);
  useEffect(() => {
    if (!snap) return;
    const fresh = snap.events.filter((e) => e.at > notifiedAt.current && e.target === me && e.actor !== me && (e.type === 'steal' || e.type === 'cheer'));
    if (!fresh.length) return;
    notifiedAt.current = Math.max(...fresh.map((e) => e.at));
    if (document.visibilityState === 'visible') return;
    for (const e of fresh.slice(0, 3)) void notifyNow(e.type === 'steal' ? '내 땅이 뺏겼어요! 😱' : '응원이 왔어요 💌', formatEvent(e, me, snap.members));
  }, [snap, me]);

  // 평생 기록(레벨용)이 서버에 없으면 한 번 올려 두기
  const lifeSeeded = useRef('');
  useEffect(() => {
    const m = snap?.members[me];
    if (!m?._seedLife || !m.life || !backend || lifeSeeded.current === me) return;
    lifeSeeded.current = me;
    void backend.updateMember(me, { life: m.life }).catch(() => undefined);
  }, [snap, me, backend]);
  const [tab, setTab] = useState<TabId>('home');
  const [closet, setCloset] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);
  const [guideHidden, setGuideHidden] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [walkOpen, setWalkOpen] = useState(false);
  const [treasureOpen, setTreasureOpen] = useState(false);
  const [arSpawn, setArSpawn] = useState<Spawn | null>(null);
  const [dexOpen, setDexOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const openSpawn = (sp: Spawn, d: number) => {
    if (d > AR_NEAR_M && backend?.mode !== 'local') {
      setToast(`${AR_NEAR_M}m 안으로 가까이 가야 카메라로 볼 수 있어요 (지금 ${Math.round(d)}m)`);
      setTimeout(() => setToast(null), 2200);
      return;
    }
    requestMotion(); // 아이폰: 누른 순간에 기울기 센서 허락 받기
    setArSpawn(sp);
  };
  const [spotFocus, setSpotFocus] = useState<{ spot: Spot; n: number } | null>(null);
  const viewLand = (id: string) => {
    setFocus(id);
    setTab('map');
  };
  const [bot, setBot] = useState(() => localStorage.getItem('bdj_bot') !== '0');

  const health = useWatchHealthSync(backend, me);
  // 스토어 앱 첫 실행: 건강 앱 걸음 수 연결을 한 번 물어보기 (앱 안 켜도 걸음 자동 집계)
  useEffect(() => {
    if (!health.isNative || health.authorized || !backend) return;
    if (localStorage.getItem('bdj_health_asked') === '1') return;
    localStorage.setItem('bdj_health_asked', '1');
    const t = setTimeout(() => void health.requestPermission(), 1500);
    return () => clearTimeout(t);
  }, [health, backend]);

  // 워치 걸음 연결 시: 하루 걸음은 워치 기록 사용, GPS 걸음은 땅따먹기 진행에만 사용
  const tracker = useTerritoryTracker(backend, me, !health.usesWatchSteps);
  const hunter = useTreasureHunter(tracker);
  const walkReward = useWalkReward(tracker);

  // 데모 모드 가족 봇: 25초마다 다른 가족이 내 주변 칸을 걸어다님
  useEffect(() => {
    localStorage.setItem('bdj_bot', bot ? '1' : '0');
    if (!bot || backend?.mode !== 'local') return;
    const t = setInterval(() => {
      const others = ROLE_ORDER.filter((r) => r !== me);
      const who = others[Math.floor(Math.random() * others.length)];
      const near = neighborTiles(tracker.currentTileId, 3);
      const mine = near.filter((id) => snap?.tiles[id]?.owner === me);
      const pool = mine.length && Math.random() < 0.6 ? mine : near;
      const tile = pool[Math.floor(Math.random() * pool.length)];
      backend.walk(who, tile, 30 + Math.floor(Math.random() * 60), 40, true);
    }, 25000);
    return () => clearInterval(t);
  }, [bot, backend, me, tracker.currentTileId, snap]);

  // 위치가 막혀 있으면 안내 창 자동으로 띄우기 · 설정 다녀오면 다시 확인
  useEffect(() => {
    const onVis = async () => {
      if (document.visibilityState !== 'visible' || !tracker.permDenied) return;
      const ok = await tracker.retryLocation();
      if (!ok) setGuideHidden(false);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [tracker]);

  return (
    <div className="safe-top relative mx-auto flex h-[100dvh] max-w-md flex-col bg-paper">
      <main ref={mainRef} onScroll={(e) => setShowTop(tab !== 'map' && (e.currentTarget as HTMLElement).scrollTop > 500)} className={`relative flex-1 ${tab === 'map' ? 'overflow-hidden' : 'overflow-y-auto'}`}>
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            className={tab === 'map' ? 'h-full' : 'min-h-full pb-6'}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            {tab === 'home' && <HomeScreen tracker={tracker} health={health} onGoMap={() => setTab('map')} onCloset={() => setCloset(true)} onViewLand={viewLand} onTreasure={() => setTreasureOpen(true)} onStartWalk={() => { tracker.startSession('walk'); setWalkOpen(true); }} onGoStats={() => setTab('stats')} />}
            {tab === 'map' && <TerritoryMapScreen tracker={tracker} focus={focus} setFocus={setFocus} onGuide={() => setGuideOpen(true)} onTreasure={() => setTreasureOpen(true)} spotFocus={spotFocus} onSpawn={openSpawn} />}
            {tab === 'stats' && <StatsScreen onViewLand={viewLand} />}
            {tab === 'my' && <MyScreen health={health} bot={bot} setBot={setBot} onCloset={() => setCloset(true)} onAdmin={() => setAdmin(true)} onDex={() => setDexOpen(true)} />}
          </motion.div>
        </AnimatePresence>
      </main>
      <TopButton show={showTop && tab !== 'map'} onClick={() => mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' })} />
      <WalkBar
        session={tracker.session}
        onPlay={() => {
          // 처음이면 걷기/달리기 고르는 화면, 일시정지 중이면 바로 이어서
          if (tracker.session.state === 'paused') tracker.startSession();
          setWalkOpen(true);
        }}
        onPause={tracker.pauseSession}
        onFinish={tracker.finishSession}
        onOpen={() => setWalkOpen(true)}
      />
      <WalkScreen open={walkOpen} onClose={() => setWalkOpen(false)} tracker={tracker} onSpawn={openSpawn} />
      <TreasureSheet
        open={treasureOpen}
        onClose={() => setTreasureOpen(false)}
        lat={tracker.pos.lat}
        lng={tracker.pos.lng}
        onPick={(spot) => {
          setTreasureOpen(false);
          setWalkOpen(false);
          setFocus(null);
          setSpotFocus({ spot, n: Date.now() });
          setTab('map');
        }}
      />
      <TreasureFound spot={hunter.found} onClose={hunter.close} />
      <WalkWon won={walkReward.won} onClose={walkReward.close} />
      <ARScreen
        spawn={arSpawn}
        onClose={() => setArSpawn(null)}
        onDex={() => {
          setArSpawn(null);
          setDexOpen(true);
        }}
      />
      <DexSheet open={dexOpen} onClose={() => setDexOpen(false)} />
      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-24 z-[2500] flex justify-center px-6">
          <div className="rounded-2xl bg-ink px-4 py-3 text-center text-[13px] font-bold text-white shadow-card">{toast}</div>
        </div>
      )}
      <BottomNav tab={tab} onChange={setTab} />
      <WhoPicker />
      <ClosetScreen open={closet} onClose={() => setCloset(false)} />
      <AdminPanel open={admin} onClose={() => setAdmin(false)} pos={tracker.pos} />
      <LocationGuide
        open={guideOpen || (tracker.permDenied && !guideHidden && backend?.mode !== 'local')}
        onClose={() => {
          setGuideOpen(false);
          setGuideHidden(true);
        }}
        onRetry={tracker.retryLocation}
      />
    </div>
  );
}

export default function App() {
  return (
    <FamilyProvider>
      <Shell />
    </FamilyProvider>
  );
}
