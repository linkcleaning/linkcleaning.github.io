// ───────────────────────────────────────────────
// 3D 클레이 피규어 스타일 캐릭터
//  · public/characters/ 에 PNG를 넣으면 자동으로 그 이미지로 교체
//    (이름 규칙은 public/characters/README.txt 참고)
//  · PNG가 없으면 내장 SVG 클레이 캐릭터(가족별 머리 모양·색, 의상별 옷) 표시
//  · idle: 숨쉬듯 말랑 바운스 / walking: 통통 걷기 + 팔다리 스윙
// ───────────────────────────────────────────────
import { motion } from 'framer-motion';
import { useEffect, useId, useState } from 'react';
import { OutfitId, OUTFITS, RoleId, ROLES } from '../lib/types';

type AvatarState = 'idle' | 'walking';

interface Props {
  member: RoleId;
  outfit?: OutfitId;
  state?: AvatarState;
  size?: number;
  shadow?: boolean;
  className?: string;
}

// ── PNG 자동 탐색 (결과 캐시) ──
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

function useCharacterImage(member: RoleId, outfit: OutfitId, state: AvatarState) {
  const key = `${member}/${outfit}/${state}`;
  const [src, setSrc] = useState<string | null>(() => cache.get(key) ?? null);
  useEffect(() => {
    let alive = true;
    if (cache.has(key)) {
      setSrc(cache.get(key)!);
      return;
    }
    const candidates = [
      `${BASE}characters/${member}/${outfit}/${state}.png`,
      `${BASE}characters/${member}/${state}.png`,
      `${BASE}characters/${outfit}/${state}.png`,
      `${BASE}characters/${state}.png`,
    ];
    (async () => {
      for (const c of candidates) {
        if (await probe(c)) {
          cache.set(key, c);
          if (alive) setSrc(c);
          return;
        }
      }
      cache.set(key, null);
      if (alive) setSrc(null);
    })();
    return () => {
      alive = false;
    };
  }, [key, member, outfit, state]);
  return src;
}

export default function CharacterAvatar({ member, outfit = 'basic', state = 'idle', size = 200, shadow = true, className = '' }: Props) {
  const img = useCharacterImage(member, outfit, state);
  const walking = state === 'walking';

  const bounce = walking
    ? { y: [0, -10, 0], rotate: [-3, 3, -3], transition: { duration: 0.5, repeat: Infinity, ease: 'easeInOut' as const } }
    : { y: [0, -5, 0], scaleY: [1, 1.025, 1], scaleX: [1, 0.985, 1], transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' as const } };

  return (
    <div className={`relative flex flex-col items-center ${className}`} style={{ width: size, height: size * 1.15 }}>
      <motion.div className="relative z-10" style={{ width: size, height: size * 1.1, transformOrigin: '50% 100%' }} animate={bounce}>
        {img ? (
          <img src={img} alt="" draggable={false} className="h-full w-full select-none object-contain" style={{ filter: 'drop-shadow(0 10px 14px rgba(31,36,48,0.18))' }} />
        ) : (
          <ClayFigure member={member} outfit={outfit} walking={walking} />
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

// ───────── 내장 클레이 캐릭터 SVG ─────────
function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

function ClayFigure({ member, outfit, walking }: { member: RoleId; outfit: OutfitId; walking: boolean }) {
  const uid = useId().replace(/:/g, '');
  const role = ROLES[member];
  const o = OUTFITS.find((x) => x.id === outfit) ?? OUTFITS[0];
  const cloth = o.main === 'role' ? '#F3F3F1' : o.main;
  const pants = outfit === 'sporty' ? '#1E293B' : outfit === 'basic' ? '#27344F' : '#4B5563';
  const hair = member === 'mom' || member === 'daughter' ? '#5B3A29' : '#3A2A22';
  const swing = walking ? { rotate: [22, -22, 22] } : { rotate: [3, -3, 3] };
  const swingR = walking ? { rotate: [-22, 22, -22] } : { rotate: [-3, 3, -3] };
  const dur = walking ? 0.5 : 2.2;
  const limb = { transformBox: 'fill-box' as const, originX: '50%', originY: '0%' };

  return (
    <svg viewBox="0 0 200 220" className="h-full w-full" style={{ overflow: 'visible', filter: 'drop-shadow(0 8px 10px rgba(31,36,48,0.14))' }}>
      <defs>
        <radialGradient id={`skin${uid}`} cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#FFF1E4" />
          <stop offset="55%" stopColor="#FFD9BC" />
          <stop offset="100%" stopColor="#EDB38E" />
        </radialGradient>
        <radialGradient id={`cloth${uid}`} cx="35%" cy="25%" r="85%">
          <stop offset="0%" stopColor={shade(cloth, 0.22)} />
          <stop offset="60%" stopColor={cloth} />
          <stop offset="100%" stopColor={shade(cloth, -0.18)} />
        </radialGradient>
        <radialGradient id={`hair${uid}`} cx="40%" cy="25%" r="80%">
          <stop offset="0%" stopColor={shade(hair, 0.18)} />
          <stop offset="100%" stopColor={shade(hair, -0.08)} />
        </radialGradient>
        <radialGradient id={`gloss${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 뒷머리 (엄마·딸) */}
      {member === 'mom' && <path d="M44 92 Q40 170 70 178 L130 178 Q160 170 156 92 Z" fill={`url(#hair${uid})`} />}
      {member === 'daughter' && outfit !== 'santa' && (
        <>
          <circle cx="40" cy="112" r="20" fill={`url(#hair${uid})`} />
          <circle cx="160" cy="112" r="20" fill={`url(#hair${uid})`} />
          <circle cx="52" cy="100" r="6" fill={role.color} />
          <circle cx="148" cy="100" r="6" fill={role.color} />
        </>
      )}

      {/* 다리 */}
      <motion.g style={limb} animate={swing} transition={{ duration: dur, repeat: Infinity, ease: 'easeInOut' }}>
        <rect x="79" y="176" width="19" height="30" rx="8" fill={pants} />
        {outfit === 'basic' && <rect x="79" y="198" width="19" height="5" rx="2" fill="#5B6B8C" />}
        <ellipse cx="88" cy="207" rx="12" ry="7" fill="#FFFFFF" stroke="#E5E7EB" />
      </motion.g>
      <motion.g style={limb} animate={swingR} transition={{ duration: dur, repeat: Infinity, ease: 'easeInOut' }}>
        <rect x="102" y="176" width="19" height="30" rx="8" fill={pants} />
        {outfit === 'basic' && <rect x="102" y="198" width="19" height="5" rx="2" fill="#5B6B8C" />}
        <ellipse cx="112" cy="207" rx="12" ry="7" fill="#FFFFFF" stroke="#E5E7EB" />
      </motion.g>

      {/* 팔 */}
      <motion.g style={limb} animate={swingR} transition={{ duration: dur, repeat: Infinity, ease: 'easeInOut' }}>
        <rect x="56" y="138" width="16" height="34" rx="8" fill={`url(#cloth${uid})`} />
        <circle cx="64" cy="174" r="8" fill={`url(#skin${uid})`} />
      </motion.g>
      <motion.g style={limb} animate={swing} transition={{ duration: dur, repeat: Infinity, ease: 'easeInOut' }}>
        <rect x="128" y="138" width="16" height="34" rx="8" fill={`url(#cloth${uid})`} />
        <circle cx="136" cy="174" r="8" fill={`url(#skin${uid})`} />
      </motion.g>

      {/* 몸통 */}
      <path d="M70 140 Q70 130 84 130 L116 130 Q130 130 130 140 L134 178 Q134 188 122 188 L78 188 Q66 188 66 178 Z" fill={`url(#cloth${uid})`} />
      {outfit === 'sporty' && <path d="M98 131 L102 131 L102 187 L98 187 Z" fill={o.accent} />}
      {outfit === 'sporty' && <path d="M68 160 L132 160" stroke={o.accent} strokeWidth="4" />}
      {outfit === 'raincoat' && (
        <>
          <circle cx="100" cy="148" r="3" fill="#CA8A04" />
          <circle cx="100" cy="162" r="3" fill="#CA8A04" />
          <circle cx="100" cy="176" r="3" fill="#CA8A04" />
        </>
      )}
      {outfit === 'hanbok' && (
        <>
          <path d="M70 140 Q70 130 84 130 L116 130 Q130 130 130 140 L131 156 L69 156 Z" fill="#FDE047" />
          <path d="M86 131 L100 150 L114 131" fill="none" stroke="#FFFFFF" strokeWidth="5" />
          <path d="M100 150 Q112 156 108 170" fill="none" stroke={o.accent} strokeWidth="4" strokeLinecap="round" />
          <rect x="56" y="148" width="16" height="6" fill="#60A5FA" />
          <rect x="128" y="148" width="16" height="6" fill="#F472B6" />
        </>
      )}
      {outfit === 'santa' && (
        <>
          <rect x="66" y="170" width="68" height="10" rx="5" fill="#FFFFFF" />
          <rect x="68" y="156" width="64" height="8" fill="#1F2937" />
          <rect x="94" y="154" width="12" height="12" rx="2" fill="#FACC15" />
        </>
      )}
      {outfit === 'basic' && <path d="M112 150 q-4 -5 -8 0 q-1 4 8 10 q9 -6 8 -10 q-4 -5 -8 0 z" fill={role.color} />}

      {/* 머리 */}
      <circle cx="100" cy="86" r="58" fill={`url(#skin${uid})`} />
      <ellipse cx="44" cy="92" rx="7" ry="10" fill="#F2BE9B" />
      <ellipse cx="156" cy="92" rx="7" ry="10" fill="#F2BE9B" />

      {/* 앞머리 / 모자 */}
      {outfit === 'raincoat' ? (
        <path d="M38 96 Q36 22 100 22 Q164 22 162 96 Q150 52 100 50 Q50 52 38 96 Z" fill="#FACC15" />
      ) : outfit === 'santa' ? (
        <>
          <path d="M46 62 Q70 10 132 22 Q170 30 176 70 L160 64 Q150 40 100 40 Q60 42 46 62 Z" fill="#DC2626" />
          <rect x="42" y="52" width="116" height="16" rx="8" fill="#FFFFFF" />
          <circle cx="176" cy="72" r="10" fill="#FFFFFF" />
        </>
      ) : member === 'son' ? (
        <>
          <path d="M44 72 Q48 26 100 26 Q152 26 156 72 Z" fill={role.color} />
          <path d="M44 72 Q100 60 172 76 Q160 86 100 78 Q60 76 44 72 Z" fill={shade(role.color, -0.15)} />
          <circle cx="100" cy="30" r="5" fill={shade(role.color, -0.2)} />
        </>
      ) : member === 'dad' ? (
        <path d="M40 88 Q30 60 46 44 Q50 22 76 22 Q90 10 108 18 Q130 10 146 28 Q170 38 162 70 Q166 82 158 90 Q156 66 140 58 Q128 70 112 60 Q100 72 84 62 Q70 72 58 62 Q46 70 40 88 Z" fill={`url(#hair${uid})`} />
      ) : (
        <path d="M42 96 Q38 26 100 26 Q162 26 158 96 Q152 62 128 54 Q112 70 84 62 Q60 66 42 96 Z" fill={`url(#hair${uid})`} />
      )}
      {outfit === 'hanbok' && member !== 'son' && <path d="M70 38 L82 30 L80 44 Z" fill="#F472B6" />}

      {/* 얼굴 */}
      <ellipse cx="78" cy="96" rx="7" ry="9" fill="#2A2320" />
      <ellipse cx="122" cy="96" rx="7" ry="9" fill="#2A2320" />
      <circle cx="80.5" cy="92.5" r="2.6" fill="#FFFFFF" />
      <circle cx="124.5" cy="92.5" r="2.6" fill="#FFFFFF" />
      <ellipse cx="64" cy="112" rx="10" ry="6" fill="#FF8FA3" opacity="0.45" />
      <ellipse cx="136" cy="112" rx="10" ry="6" fill="#FF8FA3" opacity="0.45" />
      {walking ? (
        <path d="M90 114 Q100 126 110 114 Q100 118 90 114 Z" fill="#B4463E" />
      ) : (
        <path d="M91 114 Q100 122 109 114" fill="none" stroke="#7A3B32" strokeWidth="3.2" strokeLinecap="round" />
      )}

      {/* 반질반질 광택 */}
      <ellipse cx="76" cy="56" rx="22" ry="12" fill={`url(#gloss${uid})`} transform="rotate(-20 76 56)" />
      <ellipse cx="84" cy="142" rx="10" ry="5" fill={`url(#gloss${uid})`} />
    </svg>
  );
}

/** 지도·리더보드용 동그란 미니 아바타 */
export function MiniAvatar({ member, size = 36, ring = true }: { member: RoleId; size?: number; ring?: boolean }) {
  const r = ROLES[member];
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full"
      style={{ width: size, height: size, background: r.soft, boxShadow: ring ? `0 0 0 2px ${r.color}` : undefined, fontSize: size * 0.56 }}
    >
      <span style={{ lineHeight: 1 }}>{r.emoji}</span>
    </div>
  );
}
