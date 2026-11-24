// ───────────────────────────────────────────────
// 3D 클레이 피규어 스타일 캐릭터 (파츠 조립식)
//  · 헤어 · 상의 · 하의 · 신발 · 소품을 옷장 아이템(src/lib/items.ts)으로 조립
//  · public/characters/{가족id}/idle.png · walking.png 가 있으면 통째로 그 이미지 사용
//  · idle: 숨쉬듯 말랑 바운스 / walking: 통통 걷기 + 팔다리 스윙
// ───────────────────────────────────────────────
import { motion } from 'framer-motion';
import { ReactNode, useEffect, useId, useState } from 'react';
import { Item, ItemCat, itemOf } from '../lib/items';
import { Look, roleOf, RoleId } from '../lib/types';

type AvatarState = 'idle' | 'walking';
const SKIN = { hi: '#FFF1E4', mid: '#FFD9BC', lo: '#EDB38E', ear: '#F2BE9B' };

// ── PNG 자동 탐색 (가족별 통째 이미지) ──
const cache = new Map<string, string | null>();
const BASE = import.meta.env.BASE_URL;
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
}

export default function CharacterAvatar({ member, look, state = 'idle', size = 200, shadow = true, className = '', noImage }: Props) {
  const img = useCharacterImage(member, state);
  const walking = state === 'walking';
  const lk = look ?? roleOf(member).look;
  const bounce = walking
    ? { y: [0, -10, 0], rotate: [-3, 3, -3], transition: { duration: 0.5, repeat: Infinity, ease: 'easeInOut' as const } }
    : { y: [0, -5, 0], scaleY: [1, 1.025, 1], scaleX: [1, 0.985, 1], transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' as const } };

  return (
    <div className={`relative flex flex-col items-center ${className}`} style={{ width: size, height: size * 1.15 }}>
      <motion.div className="relative z-10" style={{ width: size, height: size * 1.1, transformOrigin: '50% 100%' }} animate={bounce}>
        {img && !noImage ? (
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
const ALL: Layer[] = ['body', 'hair', 'top', 'bottom', 'shoes', 'acc'];

export function CharacterSvg({
  look, walking = false, layers = ALL, viewBox = '0 0 200 220', animate = true, faintHead = false,
}: { look: Look; walking?: boolean; layers?: Layer[]; viewBox?: string; animate?: boolean; faintHead?: boolean }) {
  const uid = useId().replace(/:/g, '');
  const on = (l: Layer) => layers.includes(l);
  const hair = itemOf(look.hair, 'hair');
  const top = itemOf(look.top, 'top');
  const bottom = itemOf(look.bottom, 'bottom');
  const shoes = itemOf(look.shoes, 'shoes');
  const acc = itemOf(look.acc, 'acc');
  const dur = walking ? 0.5 : 2.2;
  const limb = { transformBox: 'fill-box' as const, originX: '50%', originY: '0%' };
  const sw = (dir: 1 | -1) => (animate ? (walking ? { rotate: [22 * dir, -22 * dir, 22 * dir] } : { rotate: [3 * dir, -3 * dir, 3 * dir] }) : undefined);
  const tr = { duration: dur, repeat: Infinity, ease: 'easeInOut' as const };
  const g = (id: string) => `url(#${id}${uid})`;
  const hatHidesHair = ['chef', 'santahat', 'beanie', 'bucket'].includes(acc.style);
  const showBody = on('body');

  return (
    <svg viewBox={viewBox} className="h-full w-full" style={{ overflow: 'visible', filter: 'drop-shadow(0 8px 10px rgba(31,36,48,0.14))' }}>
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
        <radialGradient id={`gloss${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 뒷머리 */}
      {on('hair') && <HairBack item={hair} fill={g('hair')} />}

      {/* 다리 + 신발 */}
      {(on('bottom') || on('shoes') || showBody) &&
        ([-1, 1] as const).map((d) => (
          <motion.g key={d} style={limb} animate={sw(d === -1 ? 1 : -1)} transition={tr}>
            <Leg x={d === -1 ? 79 : 102} bottom={on('bottom') || showBody ? bottom : null} showSkin={showBody || on('bottom')} />
            {(on('shoes') || showBody) && <Shoe cx={d === -1 ? 88 : 112} item={shoes} />}
          </motion.g>
        ))}

      {/* 팔 */}
      {(on('top') || showBody) &&
        ([-1, 1] as const).map((d) => (
          <motion.g key={d} style={limb} animate={sw(d === -1 ? -1 : 1)} transition={tr}>
            <Arm x={d === -1 ? 56 : 128} item={top} fill={g('top')} skin={g('skin')} />
          </motion.g>
        ))}

      {/* 하의 (엉덩이 · 치마) */}
      {(on('bottom') || showBody) && <Hips item={bottom} />}
      {/* 상의 */}
      {(on('top') || showBody) && <Torso item={top} fill={g('top')} />}

      {/* 머리 */}
      {(showBody || on('hair') || on('acc')) && (
        <g opacity={faintHead ? 0.28 : 1}>
          <circle cx="100" cy="86" r="58" fill={g('skin')} />
          <ellipse cx="44" cy="92" rx="7" ry="10" fill={SKIN.ear} />
          <ellipse cx="156" cy="92" rx="7" ry="10" fill={SKIN.ear} />
        </g>
      )}
      {on('hair') && !(hatHidesHair && on('acc')) && <HairFront item={hair} fill={g('hair')} />}
      {on('hair') && hatHidesHair && on('acc') && <HairUnderHat item={hair} fill={g('hair')} />}

      {/* 얼굴 */}
      {(showBody || on('hair')) && <Face walking={walking} />}
      {(showBody || on('hair')) && <ellipse cx="76" cy="56" rx="22" ry="12" fill={g('gloss')} transform="rotate(-20 76 56)" />}

      {/* 소품 */}
      {on('acc') && <Acc item={acc} />}
    </svg>
  );
}

function Face({ walking }: { walking: boolean }) {
  return (
    <g>
      <ellipse cx="78" cy="98" rx="7" ry="9" fill="#2A2320" />
      <ellipse cx="122" cy="98" rx="7" ry="9" fill="#2A2320" />
      <circle cx="80.5" cy="94.5" r="2.6" fill="#FFFFFF" />
      <circle cx="124.5" cy="94.5" r="2.6" fill="#FFFFFF" />
      <ellipse cx="64" cy="114" rx="10" ry="6" fill="#FF8FA3" opacity="0.4" />
      <ellipse cx="136" cy="114" rx="10" ry="6" fill="#FF8FA3" opacity="0.4" />
      {walking ? (
        <path d="M90 116 Q100 128 110 116 Q100 120 90 116 Z" fill="#B4463E" />
      ) : (
        <path d="M92 116 Q100 123 108 116" fill="none" stroke="#C0505A" strokeWidth="3.2" strokeLinecap="round" />
      )}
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

function Torso({ item, fill }: { item: Item; fill: string }) {
  const c1 = item.c1;
  const c2 = item.c2 ?? '#FFFFFF';
  return (
    <g>
      {item.style === 'hood' && <path d="M72 136 Q66 118 84 116 L116 116 Q134 118 128 136 Q100 146 72 136 Z" fill={shade(c1, -0.1)} />}
      <path d={TORSO} fill={fill} />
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
  const short = item.style === 'tee' || item.style === 'stripe';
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
          <rect x={x} y="138" width="16" height="34" rx="8" fill={fill} />
          {cuff && <rect x={x} y="164" width="16" height="7" rx="3" fill={cuff} />}
          {item.style === 'uniform' && <rect x={x} y="158" width="16" height="4" fill={item.c2} />}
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
      return null;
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
    case 'halo':
      return <ellipse cx="100" cy="10" rx="34" ry="9" fill="none" stroke={c1} strokeWidth="6" style={{ filter: `drop-shadow(0 0 6px ${c2})` }} />;
    default:
      return null;
  }
}

// ── 썸네일 · 미니 얼굴 ──
const THUMB_VIEW: Record<ItemCat, string> = {
  hair: '24 -6 152 152',
  top: '44 114 112 80',
  bottom: '52 166 96 54',
  shoes: '62 186 76 34',
  acc: '20 -10 160 150',
};

export function PartThumb({ item }: { item: Item }) {
  const base = { hair: 'h_short_br', top: 't_tee_white', bottom: 'b_jeans', shoes: 's_white', acc: 'a_none' };
  const look = { ...base, [item.cat]: item.id } as Look;
  if (item.style === 'none')
    return <span className="text-[13px] font-bold text-sub">없음</span>;
  return (
    <div className="h-full w-full">
      <CharacterSvg look={look} layers={[item.cat]} viewBox={THUMB_VIEW[item.cat]} animate={false} faintHead={item.cat === 'acc'} />
    </div>
  );
}

/** 얼굴만 (리더보드 · 지도 아이콘) */
export function HeadSvg({ look }: { look: Look }) {
  return <CharacterSvg look={look} layers={['hair', 'acc']} viewBox="14 -14 172 172" animate={false} />;
}

export function MiniAvatar({ member, look, size = 36, ring = true }: { member: RoleId; look?: Look; size?: number; ring?: boolean }) {
  const r = roleOf(member);
  return (
    <div
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full"
      style={{ width: size, height: size, background: r.soft, boxShadow: ring ? `0 0 0 2px ${r.color}` : undefined }}
    >
      <div style={{ width: size * 0.92, height: size * 0.92, marginTop: size * 0.1 }}>
        <HeadSvg look={look ?? r.look} />
      </div>
    </div>
  );
}

export function Slot({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
