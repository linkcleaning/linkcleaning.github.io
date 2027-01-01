// ───────────────────────────────────────────────
// 3D 클레이 피규어 스타일 캐릭터 (파츠 조립식)
//  · 헤어 · 상의 · 하의 · 신발 · 소품을 옷장 아이템(src/lib/items.ts)으로 조립
//  · public/characters/{가족id}/idle.png · walking.png 가 있으면 통째로 그 이미지 사용
//  · idle: 숨쉬듯 말랑 바운스 / walking: 통통 걷기 + 팔다리 스윙
// ───────────────────────────────────────────────
import { motion } from 'framer-motion';
import { ReactNode, useEffect, useState } from 'react';

let svgSeq = 0;
import { Item, ItemCat, itemOf, migrateLook } from '../lib/items';
import { withDoll } from '../lib/doll';
import { AnimalDoll, DOLL_HEAD_VIEW } from './AnimalDoll';
import { pawSvg } from '../lib/paws';
import { Look, roleOf, RoleId } from '../lib/types';

type AvatarState = 'idle' | 'walking';
const SKIN = { hi: '#FFF6EE', mid: '#FDE9D8', lo: '#F3D2B8', ear: '#FDE9D8' };
export const INK = '#2B2522'; // 손그림 펜 선 색

// ── PNG 자동 탐색 (가족별 통째 이미지) ──
const cache = new Map<string, string | null>();
const BASE = import.meta.env.BASE_URL;
const USE_PNG = false as boolean;
function probe(url: string) {
  return new Promise<boolean>((res) => {
    const img = new Image();
    img.onload = () => res(img.naturalWidth > 0);
    img.onerror = () => res(false);
    img.src = url;
  });
}
function useCharacterImage(member: RoleId, state: AvatarState) {
  const key = `${member}/${state}`;
  const [src, setSrc] = useState<string | null>(() => cache.get(key) ?? null);
  useEffect(() => {
    let alive = true;
    if (!USE_PNG) return; // 그림 파일 캐릭터는 안 씀 (동물 종이인형) → 없는 파일 요청 안 하기
    if (cache.has(key)) {
      setSrc(cache.get(key)!);
      return;
    }
    const url = `${BASE}characters/${member}/${state}.png`;
    probe(url).then((ok) => {
      cache.set(key, ok ? url : null);
      if (alive) setSrc(ok ? url : null);
    });
    return () => {
      alive = false;
    };
  }, [key, member, state]);
  return src;
}

export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

interface Props {
  member: RoleId;
  look?: Look;
  state?: AvatarState;
  size?: number;
  shadow?: boolean;
  className?: string;
  noImage?: boolean;
  forceSvg?: boolean; // 옷장에서 입어 볼 때는 그림 캐릭터 대신 옷 입히는 캐릭터
}

export default function CharacterAvatar({ member, look, state = 'idle', size = 200, shadow = true, className = '', noImage, forceSvg }: Props) {
  const img = useCharacterImage(member, state);
  const walking = state === 'walking';
  const lk = withDoll(look ?? roleOf(member).look, member);
  const bounce = walking
    ? { y: [0, -10, 0], rotate: [-3, 3, -3], transition: { duration: 0.5, repeat: Infinity, ease: 'easeInOut' as const } }
    : { y: [0, -5, 0], scaleY: [1, 1.025, 1], scaleX: [1, 0.985, 1], transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' as const } };

  return (
    <div className={`relative flex flex-col items-center ${className}`} style={{ width: size, height: size * 1.15 }}>
      <motion.div className="relative z-10" style={{ width: size, height: size * 1.1, transformOrigin: '50% 100%' }} animate={bounce}>
        {lk.animal && !forceSvg ? (
          <AnimalDoll look={lk} />
        ) : picOf(lk) && !forceSvg ? (
          <img src={picUrl(picOf(lk)!)} alt="" draggable={false} className="h-full w-full select-none object-contain object-bottom" />
        ) : img && !noImage ? (
          <img src={img} alt="" draggable={false} className="h-full w-full select-none object-contain" style={{ filter: 'drop-shadow(0 10px 14px rgba(31,36,48,0.18))' }} />
        ) : (
          <CharacterSvg look={lk} walking={walking} />
        )}
      </motion.div>
      {shadow && (
        <motion.div
          className="absolute bottom-[2%] rounded-[50%] bg-ink/15 blur-[3px]"
          style={{ width: size * 0.5, height: size * 0.08 }}
          animate={walking ? { scaleX: [1, 0.8, 1] } : { scaleX: [1, 0.92, 1] }}
          transition={{ duration: walking ? 0.5 : 2.2, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}
    </div>
  );
}

// ───────── 조립식 SVG ─────────
type Layer = 'body' | ItemCat;
const ALL: Layer[] = ['body', 'hair', 'top', 'bottom', 'shoes', 'hat', 'glasses', 'neck', 'acc'];

export function CharacterSvg({
  look, walking = false, layers = ALL, viewBox = '0 0 200 220', animate = true, faintHead = false,
}: { look: Look; walking?: boolean; layers?: Layer[]; viewBox?: string; animate?: boolean; faintHead?: boolean }) {
  // 그라디언트 id는 화면 전체에서 겹치면 안 됨 (지도 아이콘 등 따로 그린 SVG와 섞이면 머리·옷 색이 남의 것으로 바뀜)
  const [uid] = useState(() => `cv${++svgSeq}${Math.random().toString(36).slice(2, 6)}`);
  const on = (l: Layer) => layers.includes(l);
  const hair = itemOf(look.hair, 'hair');
  const top = itemOf(look.top, 'top');
  const bottom = itemOf(look.bottom, 'bottom');
  const shoes = itemOf(look.shoes, 'shoes');
  const lk = migrateLook(look);
  const acc = itemOf(lk.acc, 'acc');
  const hat = itemOf(lk.hat, 'hat');
  const glasses = itemOf(lk.glasses, 'glasses');
  const neck = itemOf(lk.neck, 'neck');
  const dur = walking ? 0.5 : 2.2;
  const limb = { transformBox: 'fill-box' as const, originX: '50%', originY: '0%' };
  const sw = (dir: 1 | -1) => (animate ? (walking ? { rotate: [22 * dir, -22 * dir, 22 * dir] } : { rotate: [3 * dir, -3 * dir, 3 * dir] }) : undefined);
  const tr = { duration: dur, repeat: Infinity, ease: 'easeInOut' as const };
  // 손그림체: 그라디언트 대신 단색 + 펜 선
  const flat: Record<string, string> = { hair: hair.c1, top: top.c1, skin: SKIN.mid, gloss: 'none' };
  const g = (id: string) => flat[id] ?? `url(#${id}${uid})`;
  const hatHidesHair = on('hat') && ['chef', 'santahat', 'beanie', 'bucket', 'fedora', 'beret', 'gyul', 'straw'].includes(hat.style);
  const isDress = top.style === 'dress' || top.style === 'dressdot';
  const legBottom = isDress ? null : bottom;
  const showBody = on('body');

  return (
    <svg viewBox={viewBox} className="h-full w-full" style={{ overflow: 'visible' }}>
      <defs>
        <radialGradient id={`skin${uid}`} cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor={SKIN.hi} />
          <stop offset="55%" stopColor={SKIN.mid} />
          <stop offset="100%" stopColor={SKIN.lo} />
        </radialGradient>
        <radialGradient id={`top${uid}`} cx="35%" cy="25%" r="85%">
          <stop offset="0%" stopColor={shade(top.c1, 0.14)} />
          <stop offset="60%" stopColor={top.c1} />
          <stop offset="100%" stopColor={shade(top.c1, -0.16)} />
        </radialGradient>
        <radialGradient id={`hair${uid}`} cx="40%" cy="25%" r="80%">
          <stop offset="0%" stopColor={shade(hair.c1, 0.16)} />
          <stop offset="100%" stopColor={shade(hair.c1, -0.06)} />
        </radialGradient>
        <linearGradient id={`iris${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2B1C16" />
          <stop offset="60%" stopColor="#5A3A2A" />
          <stop offset="100%" stopColor="#9A6A48" />
        </linearGradient>
        <radialGradient id={`blush${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FF8FA3" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#FF8FA3" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`gloss${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g stroke={INK} strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round">
      {/* 뒷머리 */}
      {on('hair') && <HairBack item={hair} fill={g('hair')} />}

      {/* 다리 + 신발 */}
      {(on('bottom') || on('shoes') || showBody) &&
        ([-1, 1] as const).map((d) => (
          <motion.g key={d} style={limb} animate={sw(d === -1 ? 1 : -1)} transition={tr}>
            <Leg x={d === -1 ? 79 : 102} bottom={(on('bottom') || showBody) && !(isDress && showBody) ? (on('bottom') && !showBody ? bottom : legBottom) : null} showSkin={showBody || on('bottom')} />
            {(on('shoes') || showBody) && <Shoe cx={d === -1 ? 88 : 112} item={shoes} />}
          </motion.g>
        ))}

      {/* 팔 */}
      {(on('top') || showBody) &&
        ([-1, 1] as const).map((d) => (
          <motion.g key={d} style={limb} animate={sw(d === -1 ? -1 : 1)} transition={tr}>
            <g transform={`rotate(${d === -1 ? 9 : -9} ${d === -1 ? 64 : 136} 140)`}>
              <Arm x={d === -1 ? 56 : 128} item={top} fill={g('top')} skin={g('skin')} />
            </g>
          </motion.g>
        ))}

      {/* 하의 (엉덩이 · 치마) */}
      {(on('bottom') || showBody) && !(isDress && showBody) && <Hips item={bottom} />}
      {/* 상의 */}
      {(on('top') || showBody) && (
        <>
          {/* 무늬는 얇게, 몸통 테두리만 굵은 펜 선 */}
          <g strokeWidth="1.6">
            <Torso item={top} fill={g('top')} />
          </g>
          <path d={isDress ? DRESS : TORSO} fill="none" />
        </>
      )}

      {/* 머리 */}
      {(showBody || on('hair') || on('acc') || on('hat') || on('glasses')) && (
        <g opacity={faintHead ? 0.28 : 1}>
          <ellipse cx="44" cy="94" rx="8" ry="10" fill={SKIN.ear} />
          <ellipse cx="156" cy="94" rx="8" ry="10" fill={SKIN.ear} />
          <circle cx="100" cy="86" r="58" fill={g('skin')} />
        </g>
      )}
      {on('hair') && !hatHidesHair && <HairFront item={hair} fill={g('hair')} />}
      {on('hair') && <Bangs item={hair} fill={g('hair')} />}
      {on('hair') && hatHidesHair && <HairUnderHat item={hair} fill={g('hair')} />}
      {on('hair') && !hatHidesHair && <HairStrands item={hair} />}
      </g>

      {/* 얼굴 */}
      {(showBody || on('hair')) && <Face walking={walking} female={FEMALE_HAIR.includes(hair.style) || hair.g === 'f'} brow={shade(hair.c1, -0.12)} uid={uid} />}

      {/* 소품 */}
      {/* 얼굴 소품 → 안경 → 모자 순서로 겹치기 */}
      <g stroke={INK} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        {on('neck') && neck.style !== 'none' && <Acc item={neck} />}
        {on('acc') && acc.style !== 'none' && <Acc item={acc} />}
        {on('glasses') && glasses.style !== 'none' && <Acc item={glasses} />}
        {on('hat') && hat.style !== 'none' && <Acc item={hat} />}
      </g>
    </svg>
  );
}

const FEMALE_HAIR = ['long', 'bob', 'pig', 'pony', 'bun', 'wavelong', 'hime', 'halfup', 'braid', 'highpony', 'twin', 'shortf'];

function Face({ walking }: { walking: boolean; female?: boolean; brow?: string; uid?: string }) {
  // 손그림체 얼굴: 까만 점 눈 · 작은 웃음 · 빗금 볼터치
  const hatch = (cx: number) => (
    <g stroke={INK} strokeWidth="1.8" strokeLinecap="round" opacity="0.75">
      {[-6, 0, 6].map((dx) => (
        <path key={dx} d={`M${cx + dx - 2} 121 l3 -6`} />
      ))}
    </g>
  );
  return (
    <g>
      <ellipse cx="64" cy="117" rx="12" ry="7" fill="#F6A5A8" opacity="0.45" />
      <ellipse cx="136" cy="117" rx="12" ry="7" fill="#F6A5A8" opacity="0.45" />
      {hatch(64)}
      {hatch(136)}
      <ellipse cx="79" cy="101" rx="5.2" ry="6.2" fill={INK} />
      <ellipse cx="121" cy="101" rx="5.2" ry="6.2" fill={INK} />
      <circle cx="80.8" cy="98.8" r="1.7" fill="#FFFFFF" />
      <circle cx="122.8" cy="98.8" r="1.7" fill="#FFFFFF" />
      {walking ? (
        <path d="M92 113 Q100 124 108 113 Z" fill="#E0605F" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      ) : (
        <path d="M93 113 Q100 120 107 113" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      )}
    </g>
  );
}

// 머리카락 결 (펜으로 슥슥)
function HairStrands({ item }: { item: Item }) {
  if (['buzz', 'mohawk', 'curly'].includes(item.style)) return null;
  return (
    <g fill="none" strokeWidth="2" opacity="0.7">
      <path d="M72 38 Q80 46 78 58" />
      <path d="M98 32 Q104 42 100 54" />
      <path d="M126 38 Q120 48 124 58" />
    </g>
  );
}

// 앞머리: 이마가 휑해 보이지 않게 스타일별로 덮기
function Bangs({ item, fill }: { item: Item; fill: string }) {
  const st = item.style;
  if (['buzz', 'mohawk', 'slick', 'curly', 'hime', 'twoblock'].includes(st)) return null;
  const female = FEMALE_HAIR.includes(st) || item.g === 'f';
  if (female)
    return (
      <g>
        <path d="M44 88 Q42 46 100 40 Q158 46 156 88 Q150 72 140 78 Q136 62 124 74 Q116 60 104 76 Q96 60 84 74 Q74 62 66 78 Q54 70 44 88 Z" fill={fill} stroke="none" />
        <path d="M156 88 Q150 72 140 78 Q136 62 124 74 Q116 60 104 76 Q96 60 84 74 Q74 62 66 78 Q54 70 44 88" fill="none" />
      </g>
    );
  return (
    <g>
      <path d="M44 80 Q46 44 100 38 Q156 44 156 80 Q148 66 138 72 Q132 56 118 68 Q108 54 96 68 Q86 56 76 70 Q64 60 56 74 Q50 72 44 80 Z" fill={fill} stroke="none" />
      <path d="M156 80 Q148 66 138 72 Q132 56 118 68 Q108 54 96 68 Q86 56 76 70 Q64 60 56 74 Q50 72 44 80" fill="none" />
    </g>
  );
}

// ── 헤어 ──
function HairBack({ item, fill }: { item: Item; fill: string }) {
  switch (item.style) {
    case 'long':
      return <path d="M44 92 Q38 176 72 182 L128 182 Q162 176 156 92 Z" fill={fill} />;
    case 'bob':
      return <path d="M40 96 Q38 146 62 150 L138 150 Q162 146 160 96 Z" fill={fill} />;
    case 'pig':
      return (
        <g fill={fill}>
          <ellipse cx="38" cy="124" rx="13" ry="22" />
          <ellipse cx="162" cy="124" rx="13" ry="22" />
          <circle cx="36" cy="150" r="7" fill="#F28DB5" />
          <circle cx="164" cy="150" r="7" fill="#F28DB5" />
        </g>
      );
    case 'pony':
      return <path d="M146 58 Q186 70 176 130 Q170 152 160 150 Q168 110 140 80 Z" fill={fill} />;
    case 'bun':
      return <circle cx="100" cy="26" r="24" fill={fill} />;
    case 'wavelong':
      return <path d="M42 90 Q30 130 44 150 Q34 170 54 184 Q70 192 86 184 L114 184 Q130 192 146 184 Q166 170 156 150 Q170 130 158 90 Z" fill={fill} />;
    case 'hime':
      return <path d="M42 92 Q40 180 70 184 L130 184 Q160 180 158 92 Z" fill={fill} />;
    case 'halfup':
      return (
        <g fill={fill}>
          <path d="M44 92 Q40 172 72 178 L128 178 Q160 172 156 92 Z" />
          <circle cx="100" cy="30" r="15" />
        </g>
      );
    case 'braid':
      return (
        <g fill={fill}>
          <path d="M44 92 Q42 130 60 140 L140 140 Q158 130 156 92 Z" />
          {[118, 134, 150, 166].map((y, i) => <ellipse key={y} cx={150 - i * 2} cy={y} rx="11" ry="9" />)}
          <circle cx="146" cy="180" r="5" fill="#F28DB5" />
        </g>
      );
    case 'highpony':
      return (
        <g fill={fill}>
          <path d="M118 22 Q160 4 170 40 Q178 90 160 120 Q166 70 140 40 Z" />
          <circle cx="116" cy="24" r="8" fill="#F28DB5" />
        </g>
      );
    case 'twin':
      return (
        <g fill={fill}>
          <circle cx="50" cy="40" r="20" />
          <circle cx="150" cy="40" r="20" />
        </g>
      );
    case 'curly':
      return (
        <g fill={fill}>
          {[[50, 50], [100, 26], [150, 50], [36, 92], [164, 92], [44, 128], [156, 128], [72, 32], [128, 32]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="24" />
          ))}
        </g>
      );
    default:
      return null;
  }
}

function HairFront({ item, fill }: { item: Item; fill: string }) {
  switch (item.style) {
    case 'wavy':
      return (
        <g fill={fill}>
          <path d="M38 96 Q28 62 44 44 Q48 20 76 20 Q90 8 108 16 Q132 8 148 26 Q174 38 164 72 Q168 86 160 98 Q158 70 142 60 Q130 74 114 62 Q100 76 84 64 Q70 76 58 64 Q44 74 38 96 Z" />
        </g>
      );
    case 'short':
      return <path d="M42 84 Q40 26 100 26 Q160 26 158 84 Q150 54 124 52 Q100 62 72 52 Q50 58 42 84 Z" fill={fill} />;
    case 'side':
      return <path d="M42 88 Q36 24 100 22 Q166 24 158 88 Q154 56 132 48 Q96 42 64 62 Q50 70 42 88 Z" fill={fill} />;
    case 'buzz':
      return <path d="M46 72 Q48 30 100 30 Q152 30 154 72 Q132 52 100 52 Q68 52 46 72 Z" fill={fill} opacity="0.85" />;
    case 'mohawk':
      return (
        <g fill={fill}>
          <path d="M48 72 Q50 34 100 34 Q150 34 152 72 Q130 56 100 56 Q70 56 48 72 Z" opacity="0.55" />
          <path d="M84 56 Q80 18 92 2 Q96 20 100 8 Q104 22 110 4 Q122 22 116 56 Z" />
        </g>
      );
    case 'curly':
      return (
        <g fill={fill}>
          {[[56, 52], [78, 40], [100, 36], [122, 40], [144, 52], [48, 72], [152, 72]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="17" />
          ))}
        </g>
      );
    case 'bob':
      return <path d="M40 102 Q36 24 100 24 Q164 24 160 102 L152 72 Q100 58 48 72 Z" fill={fill} />;
    case 'twoblock':
      return (
        <g fill={fill}>
          <path d="M48 74 Q48 40 100 40 Q152 40 152 74 Q130 62 100 62 Q70 62 48 74 Z" opacity="0.45" />
          <path d="M50 64 Q46 22 100 20 Q156 22 150 64 Q140 50 118 54 Q100 46 80 54 Q60 50 50 64 Z" />
        </g>
      );
    case 'dandy':
      return <path d="M40 90 Q34 24 100 22 Q166 24 160 90 Q154 64 140 62 Q124 76 110 70 Q96 80 80 72 Q66 80 58 66 Q46 70 40 90 Z" fill={fill} />;
    case 'slick':
      return (
        <g>
          <path d="M42 80 Q40 20 100 20 Q160 20 158 80 Q154 52 130 46 Q100 40 70 46 Q46 52 42 80 Z" fill={fill} />
          {[70, 88, 106, 124].map((x) => <path key={x} d={`M${x} 26 Q${x + 4} 36 ${x + 2} 46`} stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="2" fill="none" />)}
        </g>
      );
    case 'wavelong':
      return <path d="M40 104 Q34 24 100 24 Q166 24 160 104 Q156 70 136 60 Q120 70 108 60 Q100 74 84 62 Q62 66 54 80 Q44 88 40 104 Z" fill={fill} />;
    case 'hime':
      return (
        <g fill={fill}>
          <path d="M42 80 Q40 24 100 24 Q160 24 158 80 L158 68 Q100 56 42 68 Z" />
          <rect x="40" y="62" width="120" height="12" rx="3" />
          <path d="M42 74 L42 128 L56 128 L56 74 Z" />
          <path d="M144 74 L144 128 L158 128 L158 74 Z" />
        </g>
      );
    case 'shortf':
      return (
        <g>
          <path d="M40 104 Q34 22 100 22 Q166 22 160 104 Q156 70 140 58 Q118 70 96 58 Q70 68 52 70 Q44 84 40 104 Z" fill={fill} />
          <rect x="128" y="54" width="18" height="6" rx="3" fill="#FFD54F" transform="rotate(-20 137 57)" />
        </g>
      );
    default: // long · bun · pig · pony · twin 앞머리
      return <path d="M42 96 Q38 26 100 26 Q162 26 158 96 Q152 62 128 54 Q112 70 84 62 Q60 66 42 96 Z" fill={fill} />;
  }
}

function HairUnderHat({ item, fill }: { item: Item; fill: string }) {
  if (item.style === 'buzz') return null;
  return (
    <g fill={fill}>
      <path d="M42 70 Q40 96 46 104 L54 72 Z" />
      <path d="M158 70 Q160 96 154 104 L146 72 Z" />
    </g>
  );
}

// ── 상의 ──
const TORSO = 'M70 140 Q70 130 84 130 L116 130 Q130 130 130 140 L132 180 Q132 185 127 185 L73 185 Q68 185 68 180 Z';
const DRESS = 'M70 140 Q70 130 84 130 L116 130 Q130 130 130 140 L132 168 L146 202 Q100 212 54 202 L68 168 Z';

function Torso({ item, fill }: { item: Item; fill: string }) {
  const c1 = item.c1;
  const c2 = item.c2 ?? '#FFFFFF';
  return (
    <g>
      {item.style === 'hood' && <path d="M72 136 Q66 118 84 116 L116 116 Q134 118 128 136 Q100 146 72 136 Z" fill={shade(c1, -0.1)} />}
      <path d={item.style === 'dress' || item.style === 'dressdot' ? DRESS : TORSO} fill={fill} />
      {item.style === 'tee' || item.style === 'long' ? <path d="M88 131 Q100 140 112 131" fill="none" stroke={shade(c1, -0.12)} strokeWidth="3" strokeLinecap="round" /> : null}
      {item.style === 'stripe' && [142, 152, 162, 172].map((y) => <rect key={y} x="69" y={y} width="62" height="4.5" fill={c2} opacity="0.9" />)}
      {item.style === 'hood' && (
        <>
          <path d="M84 158 L116 158 L114 176 L86 176 Z" fill={shade(c1, -0.07)} />
          <path d="M94 134 L92 150 M106 134 L108 150" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {item.style === 'knit' && (
        <>
          {[78, 86, 94, 102, 110, 118].map((x) => <path key={x} d={`M${x} 136 L${x} 176`} stroke={shade(c1, -0.08)} strokeWidth="2" opacity="0.6" />)}
          <rect x="68" y="177" width="64" height="8" rx="4" fill={shade(c1, -0.08)} />
          <path d="M86 131 Q100 141 114 131" fill="none" stroke={shade(c1, -0.12)} strokeWidth="4" />
        </>
      )}
      {item.style === 'shirt' && (
        <>
          <path d="M86 130 L100 142 L114 130 L110 128 L100 136 L90 128 Z" fill="#FFFFFF" stroke={shade(c1, -0.15)} strokeWidth="1" />
          <path d="M100 140 L94 146 L100 176 L106 146 Z" fill={c2} />
          <path d="M96 140 L104 140 L102 146 L98 146 Z" fill={shade(c2, -0.15)} />
          <path d="M118 150 L126 150" stroke={shade(c1, -0.15)} strokeWidth="2" />
        </>
      )}
      {item.style === 'suit' && (
        <>
          <path d="M88 131 L100 160 L112 131 Z" fill="#FFFFFF" />
          <path d="M100 140 L96 146 L100 160 L104 146 Z" fill={c2} />
          <path d="M84 131 L100 166 L92 140 Z" fill={shade(c1, -0.12)} />
          <path d="M116 131 L100 166 L108 140 Z" fill={shade(c1, -0.12)} />
          {[170, 178].map((y) => <circle key={y} cx="100" cy={y} r="2.2" fill="#D4D4D8" />)}
          <path d="M114 150 L124 148 L124 152 Z" fill="#FFFFFF" />
        </>
      )}
      {item.style === 'polo' && (
        <>
          <path d="M84 130 L100 140 L116 130 L118 138 L100 146 L82 138 Z" fill={c2} />
          <rect x="98" y="140" width="4" height="16" fill={shade(c1, -0.12)} />
          {[146, 152].map((y) => <circle key={y} cx="100" cy={y} r="1.8" fill={c2} />)}
        </>
      )}
      {item.style === 'vest' && (
        <>
          <path d="M70 140 Q70 130 84 130 L100 160 L116 130 Q130 130 130 140 L132 180 Q132 185 127 185 L73 185 Q68 185 68 180 Z" fill={c1} />
          <path d="M86 130 L100 160 L114 130" fill={c2} />
          {[0, 1, 2, 3].map((i) => <path key={i} d={`M74 ${150 + i * 8} L126 ${150 + i * 8}`} stroke={shade(c1, -0.1)} strokeWidth="1.5" strokeDasharray="3 3" />)}
          <path d="M100 160 L100 184" stroke={shade(c1, -0.2)} strokeWidth="1.5" />
        </>
      )}
      {item.style === 'jersey' && (
        <>
          <path d="M84 130 Q100 146 116 130" fill="none" stroke={c2} strokeWidth="4" />
          <text x="100" y="170" textAnchor="middle" fontSize="22" fontWeight="900" fill={c2}>23</text>
          <rect x="68" y="178" width="64" height="5" fill={c2} />
        </>
      )}
      {item.style === 'aloha' && (
        <>
          {[[80, 146], [112, 142], [92, 166], [122, 172], [76, 176]].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-4" rx="3" ry="4.5" fill={c2} transform={`rotate(${a})`} />)}
              <circle r="2" fill="#FFFFFF" />
            </g>
          ))}
          <path d="M86 130 L100 144 L114 130" fill="none" stroke="#FFFFFF" strokeWidth="3" />
          <path d="M100 144 L100 184" stroke={shade(c1, -0.15)} strokeWidth="1.5" />
        </>
      )}
      {item.style === 'blouse' && (
        <>
          <path d="M82 132 Q86 142 92 134 Q96 144 100 136 Q104 144 108 134 Q114 142 118 132 Q110 126 100 126 Q90 126 82 132 Z" fill={c2} />
          <path d="M100 138 Q92 132 92 140 Q92 146 100 142 Q108 146 108 140 Q108 132 100 138 Z" fill={item.c2 === '#E9468F' ? c2 : '#E9A3BE'} />
          {[152, 162, 172].map((y) => <circle key={y} cx="100" cy={y} r="2" fill={shade(c1, -0.15)} />)}
        </>
      )}
      {item.style === 'puff' && <path d="M88 131 Q100 140 112 131" fill="none" stroke={shade(c1, -0.12)} strokeWidth="3" strokeLinecap="round" />}
      {item.style === 'cardigan' && (
        <>
          <path d="M90 130 L100 150 L110 130 L110 185 L90 185 Z" fill={c2} />
          <path d="M90 130 L100 150 L110 130" fill="none" stroke={shade(c1, -0.1)} strokeWidth="2" />
          {[158, 168, 178].map((y) => <circle key={y} cx="88" cy={y} r="2.4" fill="#FFFFFF" stroke={shade(c1, -0.2)} />)}
          <rect x="68" y="178" width="22" height="7" rx="3" fill={shade(c1, -0.08)} />
          <rect x="110" y="178" width="22" height="7" rx="3" fill={shade(c1, -0.08)} />
        </>
      )}
      {item.style === 'sailor' && (
        <>
          <path d="M76 132 L100 156 L124 132 L130 150 L100 164 L70 150 Z" fill={c2} />
          <path d="M80 140 L100 158 L120 140" fill="none" stroke="#FFFFFF" strokeWidth="2" />
          <path d="M100 158 L92 172 L100 168 L108 172 Z" fill="#E5484D" />
        </>
      )}
      {(item.style === 'dress' || item.style === 'dressdot') && (
        <>
          <path d="M70 164 L130 164 L131 170 L69 170 Z" fill={c2} />
          <path d="M100 164 L92 160 L92 172 Z M100 164 L108 160 L108 172 Z" fill={c2} />
          <path d="M88 131 Q100 140 112 131" fill="none" stroke={shade(c1, -0.12)} strokeWidth="3" />
          {item.style === 'dress' &&
            [[80, 182], [104, 188], [124, 182], [92, 196], [118, 198], [84, 146], [116, 150]].map(([x, y], i) => (
              <g key={i} transform={`translate(${x} ${y})`}>
                {[0, 90, 180, 270].map((a) => <circle key={a} cx="0" cy="-3" r="2.6" fill={c2} transform={`rotate(${a})`} />)}
                <circle r="1.6" fill="#FFD54F" />
              </g>
            ))}
          {item.style === 'dressdot' && [[78, 180], [96, 186], [114, 180], [128, 194], [72, 196], [104, 198], [86, 148], [112, 146]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.4" fill={c2} />)}
          <path d="M56 200 Q100 210 144 200" fill="none" stroke={shade(c1, -0.1)} strokeWidth="2" strokeDasharray="4 3" />
        </>
      )}
      {item.style === 'puffer' && (
        <>
          {[146, 160, 174].map((y) => <path key={y} d={`M69 ${y} Q100 ${y + 4} 131 ${y}`} stroke={c2} strokeWidth="2.5" fill="none" />)}
          <path d="M84 126 Q100 120 116 126 L118 136 Q100 132 82 136 Z" fill={c2} />
          <path d="M100 136 L100 184" stroke="#9CA3AF" strokeWidth="2" />
        </>
      )}
      {item.style === 'sweat' && <rect x="68" y="178" width="64" height="7" rx="3.5" fill={shade(c1, -0.1)} />}
      {item.style === 'denim' && (
        <>
          <path d="M92 131 L100 150 L108 131 Z" fill={c2} />
          <path d="M100 150 L100 184" stroke={shade(c1, -0.2)} strokeWidth="2" />
          {[158, 168, 178].map((y) => <circle key={y} cx="104" cy={y} r="2" fill="#E0B84F" />)}
          <path d="M74 150 L92 150 M108 150 L126 150" stroke={shade(c1, -0.2)} strokeWidth="2" />
        </>
      )}
      {item.style === 'rain' && [148, 162, 176].map((y) => <circle key={y} cx="100" cy={y} r="3" fill={c2} />)}
      {item.style === 'uniform' && (
        <>
          <rect x="69" y="150" width="62" height="6" fill={c2} />
          <circle cx="114" cy="142" r="6" fill="#FFFFFF" />
          <text x="114" y="145.5" textAnchor="middle" fontSize="9" fontWeight="900" fill={c1}>L</text>
          <path d="M88 131 L100 142 L112 131" fill="none" stroke="#FFFFFF" strokeWidth="3" />
        </>
      )}
      {item.style === 'hanbok' && (
        <>
          <path d="M70 140 Q70 130 84 130 L116 130 Q130 130 130 140 L131 158 L69 158 Z" fill={c1} />
          <path d="M86 131 L100 150 L114 131" fill="none" stroke="#FFFFFF" strokeWidth="5" />
          <path d="M100 150 Q112 156 108 170" fill="none" stroke={c2} strokeWidth="4" strokeLinecap="round" />
        </>
      )}
      {item.style === 'santa' && (
        <>
          <rect x="68" y="168" width="64" height="9" rx="4.5" fill="#FFFFFF" />
          <rect x="70" y="156" width="60" height="7" fill="#1F2937" />
          <rect x="94" y="154" width="12" height="11" rx="2" fill="#FACC15" />
          <path d="M100 131 L100 156" stroke="#FFFFFF" strokeWidth="4" />
        </>
      )}
    </g>
  );
}

function Arm({ x, item, fill, skin }: { x: number; item: Item; fill: string; skin: string }) {
  if (item.style === 'jersey')
    return (
      <g>
        <rect x={x + 2} y="140" width="12" height="32" rx="6" fill={skin} />
        <circle cx={x + 8} cy="174" r="8" fill={skin} />
      </g>
    );
  if (item.style === 'puff' || item.style === 'dress' || item.style === 'dressdot' || item.style === 'sailor')
    return (
      <g>
        <rect x={x + 2} y="148" width="12" height="24" rx="6" fill={skin} />
        <ellipse cx={x + 8} cy="146" rx="11" ry="10" fill={fill} />
        <circle cx={x + 8} cy="174" r="8" fill={skin} />
      </g>
    );
  const short = item.style === 'tee' || item.style === 'stripe' || item.style === 'polo' || item.style === 'aloha';
  const vestFill = item.style === 'vest' ? item.c2 ?? '#FFFFFF' : null;
  const cuff = item.style === 'hanbok' ? (x < 100 ? '#60A5FA' : '#F472B6') : item.style === 'santa' ? '#FFFFFF' : null;
  return (
    <g>
      {short ? (
        <>
          <rect x={x + 2} y="150" width="12" height="22" rx="6" fill={skin} />
          <rect x={x} y="138" width="16" height="17" rx="7" fill={fill} />
          {item.style === 'stripe' && <rect x={x} y="146" width="16" height="4" fill={item.c2} />}
        </>
      ) : (
        <>
          <rect x={x} y="138" width="16" height="34" rx="8" fill={vestFill ?? fill} />
          {cuff && <rect x={x} y="164" width="16" height="7" rx="3" fill={cuff} />}
          {item.style === 'uniform' && <rect x={x} y="158" width="16" height="4" fill={item.c2} />}
          {(item.style === 'shirt' || item.style === 'vest' || item.style === 'blouse') && <rect x={x} y="164" width="16" height="6" rx="2" fill={item.style === 'vest' ? item.c2 ?? '#FFF' : shade(item.c1, -0.06)} />}
          {item.style === 'puffer' && [148, 158].map((y) => <path key={y} d={`M${x} ${y} L${x + 16} ${y}`} stroke={item.c2} strokeWidth="2" />)}
        </>
      )}
      <circle cx={x + 8} cy="174" r="8" fill={skin} />
    </g>
  );
}

// ── 하의 ──
function Hips({ item }: { item: Item }) {
  const c1 = item.c1;
  if (item.style === 'skirt' || item.style === 'pleat')
    return (
      <g>
        <path d="M70 172 L130 172 L140 200 Q100 206 60 200 Z" fill={c1} />
        {item.style === 'pleat' && [78, 90, 100, 110, 122].map((x) => <path key={x} d={`M${x + (x - 100) * 0.05} 176 L${x + (x - 100) * 0.3} 202`} stroke={shade(c1, -0.15)} strokeWidth="2" />)}
        <rect x="70" y="172" width="60" height="6" rx="3" fill={shade(c1, -0.08)} />
      </g>
    );
  if (item.style === 'longskirt')
    return (
      <g>
        <path d="M70 172 L130 172 L142 210 Q100 216 58 210 Z" fill={c1} />
        {[80, 92, 100, 108, 120].map((x) => <path key={x} d={`M${x} 176 L${x + (x - 100) * 0.4} 210`} stroke={shade(c1, -0.12)} strokeWidth="1.6" />)}
        <rect x="70" y="172" width="60" height="6" rx="3" fill={shade(c1, -0.08)} />
      </g>
    );
  if (item.style === 'hanbok')
    return (
      <g>
        <path d="M68 168 L132 168 L146 212 Q100 220 54 212 Z" fill={c1} />
        <path d="M60 200 Q100 208 140 200" stroke={item.c2} strokeWidth="4" fill="none" />
      </g>
    );
  return (
    <g>
      <path d="M68 176 L132 176 L134 192 L66 192 Z" fill={c1} />
      <rect x="68" y="176" width="64" height="5" fill={shade(c1, -0.1)} />
      {item.style === 'pants' && item.id === 'b_jeans' && <circle cx="100" cy="183" r="1.6" fill="#E0B84F" />}
    </g>
  );
}

function Leg({ x, bottom, showSkin }: { x: number; bottom: Item | null; showSkin: boolean }) {
  const skin = SKIN.mid;
  if (!bottom) return showSkin ? <rect x={x} y="186" width="19" height="20" rx="8" fill={skin} /> : null;
  const c1 = bottom.c1;
  switch (bottom.style) {
    case 'shorts':
      return (
        <g>
          <rect x={x + 1} y="190" width="17" height="16" rx="7" fill={skin} />
          <rect x={x} y="184" width="19" height="12" rx="4" fill={c1} />
        </g>
      );
    case 'skirt':
    case 'pleat':
      return <rect x={x + 1} y="190" width="17" height="16" rx="7" fill={skin} />;
    case 'hanbok':
    case 'longskirt':
      return <rect x={x + 3} y="202" width="13" height="4" fill={skin} />;
    case 'leggings':
      return <rect x={x + 1} y="184" width="17" height="22" rx="7" fill={c1} />;
    case 'wide':
      return (
        <g>
          <path d={`M${x - 2} 184 L${x + 21} 184 L${x + 23} 206 L${x - 4} 206 Z`} fill={c1} />
          <path d={`M${x + 9.5} 186 L${x + 9.5} 205`} stroke={shade(c1, -0.12)} strokeWidth="1.2" />
        </g>
      );
    case 'suitpants':
      return (
        <g>
          <rect x={x} y="184" width="19" height="22" rx="6" fill={c1} />
          <path d={`M${x + 9.5} 186 L${x + 9.5} 205`} stroke={shade(c1, 0.12)} strokeWidth="1.2" />
        </g>
      );
    default:
      return (
        <g>
          <rect x={x} y="184" width="19" height="22" rx="7" fill={c1} />
          {bottom.style === 'pants' && bottom.c2 && bottom.c2 !== c1 && <rect x={x - 0.5} y="198" width="20" height="6" rx="2.5" fill={bottom.c2} />}
          {bottom.style === 'cargo' && <rect x={x + 3} y="189" width="12" height="8" rx="2" fill={shade(c1, -0.12)} />}
          {bottom.style === 'jogger' && <rect x={x} y="200" width="19" height="5" rx="2.5" fill={bottom.c2} />}
          {bottom.style === 'training' && <rect x={x < 100 ? x + 1 : x + 14} y="184" width="3" height="21" fill={bottom.c2} />}
        </g>
      );
  }
}

function Shoe({ cx, item }: { cx: number; item: Item }) {
  const c1 = item.c1;
  const c2 = item.c2 ?? '#E3E5E8';
  switch (item.style) {
    case 'boots':
      return (
        <g>
          <rect x={cx - 10} y="194" width="20" height="14" rx="5" fill={c1} />
          <ellipse cx={cx} cy="208" rx="13" ry="7" fill={c1} />
          <rect x={cx - 13} y="209" width="26" height="4" rx="2" fill={c2} />
        </g>
      );
    case 'hightop':
      return (
        <g>
          <rect x={cx - 10} y="196" width="20" height="12" rx="5" fill={c1} stroke="#E3E5E8" />
          <ellipse cx={cx} cy="208" rx="13" ry="7" fill={c1} stroke="#E3E5E8" />
          <circle cx={cx - 4} cy="202" r="3.5" fill={c2} />
          <rect x={cx - 13} y="210" width="26" height="3.5" rx="1.7" fill={c2} />
        </g>
      );
    case 'mary':
      return (
        <g>
          <ellipse cx={cx} cy="208" rx="12" ry="7" fill={c1} />
          <path d={`M${cx - 8} 204 L${cx + 8} 204`} stroke={c2} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx={cx + 6} cy="204" r="2" fill="#FFFFFF" />
        </g>
      );
    case 'loafer':
      return (
        <g>
          <ellipse cx={cx} cy="208" rx="13" ry="6.5" fill={c1} />
          <path d={`M${cx - 6} 204 Q${cx} 200 ${cx + 6} 204`} stroke={c2} strokeWidth="2" fill="none" />
          <ellipse cx={cx - 4} cy="206" rx="4" ry="1.6" fill="#FFFFFF" opacity="0.35" />
          <rect x={cx - 13} y="211" width="26" height="2.5" rx="1.2" fill={c2} />
        </g>
      );
    case 'heel':
      return (
        <g>
          <path d={`M${cx - 11} 210 Q${cx - 12} 202 ${cx - 2} 202 L${cx + 10} 206 Q${cx + 13} 208 ${cx + 11} 211 Z`} fill={c1} />
          <rect x={cx - 11} y="208" width="3" height="7" rx="1" fill={c2} />
          <circle cx={cx + 3} cy="203.5" r="2" fill="#FFFFFF" opacity="0.6" />
        </g>
      );
    case 'flat':
      return (
        <g>
          <ellipse cx={cx} cy="209" rx="12" ry="5.5" fill={c1} />
          <path d={`M${cx - 3} 205 L${cx - 7} 202 L${cx - 7} 208 Z M${cx - 3} 205 L${cx + 1} 202 L${cx + 1} 208 Z`} fill={c2} />
        </g>
      );
    case 'sandal':
      return (
        <g>
          <ellipse cx={cx} cy="210" rx="12" ry="4" fill={c1} />
          <path d={`M${cx - 8} 206 L${cx + 8} 206 M${cx - 5} 202 L${cx + 5} 202`} stroke={c1} strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case 'slipper':
      return (
        <g>
          <ellipse cx={cx} cy="210" rx="13" ry="5" fill={c1} />
          {[-5, 0, 5].map((d) => <rect key={d} x={cx + d - 1} y="203" width="2.5" height="7" fill={c2} />)}
          <rect x={cx - 10} y="203" width="20" height="6" rx="3" fill={c1} opacity="0.85" />
        </g>
      );
    default:
      return (
        <g>
          <ellipse cx={cx} cy="207" rx="12.5" ry="7.5" fill={c1} stroke={c1 === '#FFFFFF' ? '#E3E5E8' : 'none'} />
          <rect x={cx - 13} y="209" width="26" height="4" rx="2" fill={c2} />
          <path d={`M${cx - 6} 203 L${cx + 4} 203`} stroke={c2} strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
        </g>
      );
  }
}

// ── 소품 ──
function Acc({ item }: { item: Item }) {
  const c1 = item.c1;
  const c2 = item.c2 ?? '#FFFFFF';
  switch (item.style) {
    case 'leaf':
      return (
        <g>
          <path d="M100 30 Q99 18 100 8" stroke={c2} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M100 12 Q88 0 78 8 Q90 18 100 12 Z" fill={c1} />
          <path d="M100 12 Q112 -2 124 6 Q112 18 100 12 Z" fill={shade(c1, 0.1)} />
        </g>
      );
    case 'bucket':
      return (
        <g>
          <path d="M44 66 Q46 18 100 18 Q154 18 156 66 Z" fill={c1} />
          <ellipse cx="100" cy="66" rx="70" ry="12" fill={c2} />
          <rect x="46" y="54" width="108" height="7" fill={shade(c1, -0.15)} />
        </g>
      );
    case 'cap':
      return (
        <g>
          <path d="M44 72 Q46 24 100 24 Q154 24 156 72 Z" fill={c1} />
          <path d="M44 72 Q100 60 174 76 Q162 88 100 80 Q60 78 44 72 Z" fill={c2} />
          <circle cx="100" cy="26" r="5" fill={c2} />
        </g>
      );
    case 'band':
      return <path d="M42 66 Q100 40 158 66 L158 76 Q100 50 42 76 Z" fill={c1} stroke={c2} strokeWidth="1.5" />;
    case 'flame':
      return (
        <g>
          <path d="M100 32 Q80 22 92 4 Q94 14 100 12 Q98 0 110 -6 Q108 8 116 14 Q122 26 100 32 Z" fill={c1} />
          <path d="M100 30 Q92 24 98 14 Q102 20 106 18 Q110 26 100 30 Z" fill={c2} />
        </g>
      );
    case 'bow':
      return (
        <g transform="translate(138 42) rotate(20)">
          <path d="M0 0 L-16 -10 L-16 10 Z" fill={c1} />
          <path d="M0 0 L16 -10 L16 10 Z" fill={c1} />
          <circle r="5" fill={c2} />
        </g>
      );
    case 'crown':
      return (
        <g>
          <path d="M72 34 L76 8 L88 22 L100 2 L112 22 L124 8 L128 34 Z" fill={c1} stroke={shade(c1, -0.2)} strokeWidth="1.5" />
          <circle cx="100" cy="22" r="4" fill={c2} />
          <circle cx="82" cy="28" r="3" fill="#60A5FA" />
          <circle cx="118" cy="28" r="3" fill="#60A5FA" />
        </g>
      );
    case 'chef':
      return (
        <g>
          {[[72, 24], [100, 12], [128, 24], [86, 8], [114, 8]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="20" fill={c1} stroke={c2} />)}
          <rect x="56" y="30" width="88" height="26" rx="6" fill={c1} stroke={c2} />
        </g>
      );
    case 'beanie':
      return (
        <g>
          <path d="M42 70 Q42 16 100 16 Q158 16 158 70 Z" fill={c1} />
          {[60, 76, 92, 108, 124, 140].map((x) => <path key={x} d={`M${x} 24 L${x} 60`} stroke={shade(c1, -0.12)} strokeWidth="3" />)}
          <rect x="40" y="58" width="120" height="16" rx="8" fill={shade(c1, -0.08)} />
          <circle cx="100" cy="12" r="11" fill={c2} />
        </g>
      );
    case 'glasses':
      return (
        <g fill="none" stroke={c1} strokeWidth="3">
          <circle cx="78" cy="98" r="14" fill="#FFFFFF" fillOpacity="0.15" />
          <circle cx="122" cy="98" r="14" fill="#FFFFFF" fillOpacity="0.15" />
          <path d="M92 97 Q100 92 108 97 M64 96 L46 90 M136 96 L154 90" />
        </g>
      );
    case 'sunglasses':
      return (
        <g>
          <rect x="62" y="88" width="32" height="20" rx="9" fill={c1} />
          <rect x="106" y="88" width="32" height="20" rx="9" fill={c1} />
          <path d="M94 94 L106 94 M62 94 L46 90 M138 94 L154 90" stroke={c1} strokeWidth="3" />
          <rect x="68" y="92" width="10" height="4" rx="2" fill="#FFFFFF" opacity="0.4" />
          <rect x="112" y="92" width="10" height="4" rx="2" fill="#FFFFFF" opacity="0.4" />
        </g>
      );
    case 'flower':
      return (
        <g transform="translate(140 50)">
          {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-9" rx="6" ry="9" fill={c1} transform={`rotate(${a})`} />)}
          <circle r="5" fill={c2} />
        </g>
      );
    case 'earmuff':
      return (
        <g>
          <path d="M44 84 Q44 18 100 18 Q156 18 156 84" fill="none" stroke={c2} strokeWidth="6" />
          <circle cx="42" cy="92" r="16" fill={c1} />
          <circle cx="158" cy="92" r="16" fill={c1} />
        </g>
      );
    case 'headphones':
      return (
        <g>
          <path d="M44 88 Q42 16 100 16 Q158 16 156 88" fill="none" stroke={c1} strokeWidth="8" strokeLinecap="round" />
          <rect x="30" y="78" width="20" height="30" rx="9" fill={c1} />
          <rect x="150" y="78" width="20" height="30" rx="9" fill={c1} />
          <rect x="34" y="84" width="6" height="18" rx="3" fill={c2} />
          <rect x="160" y="84" width="6" height="18" rx="3" fill={c2} />
        </g>
      );
    case 'cat':
      return (
        <g>
          <path d="M50 52 L56 8 L86 34 Z" fill={c1} />
          <path d="M150 52 L144 8 L114 34 Z" fill={c1} />
          <path d="M58 42 L60 20 L76 34 Z" fill={c2} />
          <path d="M142 42 L140 20 L124 34 Z" fill={c2} />
        </g>
      );
    case 'santahat':
      return (
        <g>
          <path d="M46 62 Q70 6 132 18 Q172 28 178 70 L162 64 Q152 38 100 38 Q60 40 46 62 Z" fill={c1} />
          <rect x="40" y="52" width="120" height="16" rx="8" fill={c2} />
          <circle cx="178" cy="72" r="10" fill={c2} />
        </g>
      );
    case 'mustache':
      return <path d="M100 108 Q90 102 80 108 Q78 116 86 114 Q94 112 100 110 Q106 112 114 114 Q122 116 120 108 Q110 102 100 108 Z" fill={c1} />;
    case 'beard':
      return (
        <g fill={c1}>
          <path d="M54 104 Q56 150 100 150 Q144 150 146 104 Q138 128 124 126 Q112 136 100 130 Q88 136 76 126 Q62 128 54 104 Z" />
          <path d="M100 108 Q90 104 82 110 Q90 114 100 111 Q110 114 118 110 Q110 104 100 108 Z" />
        </g>
      );
    case 'bowtie':
      return (
        <g transform="translate(100 134)">
          <path d="M0 0 L-14 -8 L-14 8 Z" fill={c1} />
          <path d="M0 0 L14 -8 L14 8 Z" fill={c1} />
          <rect x="-4" y="-4" width="8" height="8" rx="2" fill={c2} />
        </g>
      );
    case 'fedora':
      return (
        <g>
          <ellipse cx="100" cy="58" rx="74" ry="13" fill={c1} />
          <path d="M54 58 Q54 16 100 14 Q146 16 146 58 Z" fill={c1} />
          <path d="M86 18 Q100 30 114 18" stroke={c2} strokeWidth="3" fill="none" />
          <rect x="54" y="44" width="92" height="9" fill={c2} />
        </g>
      );
    case 'squareglasses':
      return (
        <g fill="none" stroke={c1} strokeWidth="4">
          <rect x="62" y="86" width="30" height="24" rx="5" fill="#FFFFFF" fillOpacity="0.15" />
          <rect x="108" y="86" width="30" height="24" rx="5" fill="#FFFFFF" fillOpacity="0.15" />
          <path d="M92 96 L108 96 M62 94 L46 90 M138 94 L154 90" />
        </g>
      );
    case 'earring':
      return (
        <g>
          <circle cx="44" cy="106" r="5" fill={c1} stroke={c2} strokeWidth="1.5" />
          <circle cx="156" cy="106" r="5" fill={c1} stroke={c2} strokeWidth="1.5" />
          <circle cx="42.5" cy="104.5" r="1.5" fill="#FFFFFF" />
          <circle cx="154.5" cy="104.5" r="1.5" fill="#FFFFFF" />
        </g>
      );
    case 'necklace':
      return (
        <g>
          <path d="M84 131 Q100 146 116 131" fill="none" stroke={c1} strokeWidth="2" />
          <path d="M100 148 Q94 140 94 144 Q94 148 100 152 Q106 148 106 144 Q106 140 100 148 Z" fill={c2} />
        </g>
      );
    case 'ribbonband':
      return (
        <g>
          <path d="M44 74 Q46 28 100 26 Q154 28 156 74" fill="none" stroke={c1} strokeWidth="7" />
          <g transform="translate(120 32) rotate(18)">
            <path d="M0 0 L-18 -12 L-18 12 Z" fill={c1} />
            <path d="M0 0 L18 -12 L18 12 Z" fill={c1} />
            <circle r="5" fill={c2} />
          </g>
        </g>
      );
    case 'pearlband':
      return (
        <g>
          {Array.from({ length: 11 }, (_, i) => {
            const a = Math.PI + (i / 10) * Math.PI;
            return <circle key={i} cx={100 + Math.cos(a) * 54} cy={74 + Math.sin(a) * 48} r="5" fill={c1} stroke={c2} />;
          })}
        </g>
      );
    case 'beret':
      return (
        <g>
          <ellipse cx="96" cy="40" rx="62" ry="24" fill={c1} transform="rotate(-8 96 40)" />
          <rect x="96" y="10" width="4" height="10" rx="2" fill={shade(c1, -0.2)} />
        </g>
      );
    case 'hairpin':
      return (
        <g>
          <rect x="54" y="62" width="20" height="6" rx="3" fill={c1} transform="rotate(30 64 65)" />
          <rect x="126" y="58" width="20" height="6" rx="3" fill={c2} transform="rotate(-30 136 61)" />
          <rect x="132" y="70" width="16" height="5" rx="2.5" fill={c1} transform="rotate(-30 140 72)" />
        </g>
      );
    case 'scarf':
      return (
        <g>
          <path d="M72 126 Q100 140 128 126 L130 138 Q100 152 70 138 Z" fill={c1} />
          <rect x="108" y="136" width="13" height="30" rx="3" fill={c1} />
          {[142, 150, 158].map((y) => <path key={y} d={`M108 ${y} L121 ${y}`} stroke={c2} strokeWidth="2" />)}
          <path d="M80 130 L80 140 M100 134 L100 146 M118 130 L118 140" stroke={c2} strokeWidth="2" />
        </g>
      );
    case 'gyul':
      // 제주 감귤 모자: 동글동글 귤 껍질 + 초록 잎 꼭지
      return (
        <g>
          <path d="M40 72 Q38 14 100 12 Q162 14 160 72 Z" fill={c1} />
          {[[70, 34], [92, 24], [118, 28], [138, 44], [62, 54], [104, 46], [128, 60], [82, 60]].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="1.8" fill={shade(c1, -0.18)} stroke="none" />
          ))}
          <rect x="38" y="62" width="124" height="14" rx="7" fill={shade(c1, -0.1)} />
          <path d="M100 13 L100 3" stroke="#6B4A2A" strokeWidth="4" fill="none" />
          <path d="M100 6 Q84 -10 70 0 Q84 12 100 6 Z" fill={c2} />
          <path d="M100 6 Q114 -6 126 2 Q114 12 100 6 Z" fill={shade(c2, 0.12)} />
        </g>
      );
    case 'straw':
      return (
        <g>
          <ellipse cx="100" cy="62" rx="80" ry="15" fill={c1} />
          <path d="M52 62 Q54 14 100 14 Q146 14 148 62 Z" fill={c1} />
          <path d="M53 50 Q100 42 147 50 L148 60 Q100 52 52 60 Z" fill={c2} />
          {[66, 84, 100, 116, 134].map((x) => <path key={x} d={`M${x} 22 L${x - 2} 44`} stroke={shade(c1, -0.2)} strokeWidth="1.6" fill="none" />)}
        </g>
      );
    case 'heartglass':
      return (
        <g>
          {[78, 122].map((cx) => (
            <path key={cx} d={`M${cx} 110 L${cx - 15} 96 Q${cx - 19} 86 ${cx - 10} 84 Q${cx - 3} 83 ${cx} 90 Q${cx + 3} 83 ${cx + 10} 84 Q${cx + 19} 86 ${cx + 15} 96 Z`} fill={c1} />
          ))}
          <path d="M93 92 L107 92 M63 92 L46 88 M137 92 L154 88" fill="none" strokeWidth="3" />
        </g>
      );
    case 'bag':
      // 크로스백: 왼쪽 어깨 → 오른쪽 허리
      return (
        <g>
          <path d="M70 134 L134 178" fill="none" stroke={c2} strokeWidth="5" />
          <path d="M70 134 L134 178" fill="none" stroke={INK} strokeWidth="1.2" opacity="0.4" />
          <rect x="120" y="166" width="30" height="24" rx="6" fill={c1} />
          <path d="M120 174 Q135 182 150 174" fill="none" strokeWidth="2" />
          <circle cx="135" cy="180" r="2.4" fill="#F2C14E" />
        </g>
      );
    case 'halo':
      return <ellipse cx="100" cy="10" rx="34" ry="9" fill="none" stroke={c1} strokeWidth="6" style={{ filter: `drop-shadow(0 0 6px ${c2})` }} />;
    default:
      return null;
  }
}

// ── 썸네일 · 미니 얼굴 ──
const THUMB_VIEW: Record<ItemCat, string> = {
  foot: '0 0 200 200',
  hair: '24 -6 152 152',
  top: '44 114 112 80',
  bottom: '52 166 96 54',
  shoes: '62 186 76 34',
  acc: '30 50 140 110',
  hat: '20 -10 160 150',
  glasses: '34 62 132 78',
  neck: '46 100 108 100',
};

function thumbView(item: Item) {
  if (item.cat === 'top' && (item.style === 'dress' || item.style === 'dressdot')) return '40 114 120 100';
  if (item.cat === 'hair' && ['long', 'wavelong', 'hime', 'halfup', 'braid', 'highpony', 'pony', 'pig'].includes(item.style)) return '20 -6 162 196';
  if (item.cat === 'bottom' && (item.style === 'longskirt' || item.style === 'hanbok')) return '48 164 104 54';
  if (item.style === 'bag') return '46 110 120 100';
  return THUMB_VIEW[item.cat];
}

export function PartThumb({ item }: { item: Item }) {
  if (item.cat === 'foot')
    return (
      <div className="flex h-full w-full items-center justify-center gap-0.5">
        <span style={{ transform: 'rotate(-12deg) translateY(6px)' }} dangerouslySetInnerHTML={{ __html: pawSvg(item.style, item.c1, 30) }} />
        <span style={{ transform: 'rotate(12deg) translateY(-6px)' }} dangerouslySetInnerHTML={{ __html: pawSvg(item.style, item.c1, 30) }} />
      </div>
    );
  const base: Look = { hair: 'h_short_br', top: 't_tee_white', bottom: 'b_jeans', shoes: 's_white', acc: 'a_none', foot: 'f_human' };
  const look = { ...base, [item.cat]: item.id } as Look;
  if (item.style === 'none')
    return <span className="text-[13px] font-bold text-sub">없음</span>;
  return (
    <div className="h-full w-full">
      <CharacterSvg look={look} layers={[item.cat]} viewBox={thumbView(item)} animate={false} faintHead={['acc', 'hat', 'glasses'].includes(item.cat)} />
    </div>
  );
}

/** 얼굴만 (리더보드 · 지도 아이콘) */
// 손그림 그림 캐릭터는 껐어요 (옷·헤어를 입히는 펜 선 캐릭터로 통일)
const PIC_ON = false as boolean;
export const picOf = (look?: Look) => (PIC_ON && look?.pic && look.pic !== 'none' ? look.pic : null);
export const picUrl = (pic: string) => `${BASE}doodle/${pic}.png`;

export function HeadSvg({ look }: { look: Look }) {
  if (look.animal) return <AnimalDoll look={look} only="head" viewBox={DOLL_HEAD_VIEW} />;
  const pic = picOf(look);
  if (pic)
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full" style={{ overflow: 'visible' }}>
        <image href={picUrl(pic)} x="-2" y="-4" width="104" height="104" preserveAspectRatio="xMidYMin meet" />
      </svg>
    );
  return <CharacterSvg look={look} layers={['hair', 'acc', 'hat', 'glasses']} viewBox="14 -14 172 172" animate={false} />;
}

export function MiniAvatar({ member, look, size = 36, ring = true }: { member: RoleId; look?: Look; size?: number; ring?: boolean }) {
  const r = roleOf(member);
  return (
    <div
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full"
      style={{ width: size, height: size, background: r.soft, boxShadow: ring ? `0 0 0 2px ${r.color}` : undefined }}
    >
      <div style={{ width: size * 0.92, height: size * 0.92, marginTop: size * 0.1 }}>
        <HeadSvg look={withDoll(look ?? r.look, member)} />
      </div>
    </div>
  );
}

export function Slot({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
