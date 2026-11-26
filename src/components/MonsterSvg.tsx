// ───────────────────────────────────────────────
// 제주 몬스터 그림 (발도장 오리지널 · 클레이 느낌)
// ───────────────────────────────────────────────
import { useState } from 'react';

let monSeq = 0;

function Face({ y = 100, x = 100, gap = 26, mood = 'smile', s = 1 }: { y?: number; x?: number; gap?: number; mood?: 'smile' | 'grin' | 'o' | 'proud'; s?: number }) {
  return (
    <g>
      <ellipse cx={x - gap} cy={y} rx={7 * s} ry={9 * s} fill="#2A2320" />
      <ellipse cx={x + gap} cy={y} rx={7 * s} ry={9 * s} fill="#2A2320" />
      <circle cx={x - gap + 2.5 * s} cy={y - 3.5 * s} r={2.6 * s} fill="#fff" />
      <circle cx={x + gap + 2.5 * s} cy={y - 3.5 * s} r={2.6 * s} fill="#fff" />
      <ellipse cx={x - gap - 10 * s} cy={y + 14 * s} rx={9 * s} ry={5.5 * s} fill="#FF7E95" opacity="0.4" />
      <ellipse cx={x + gap + 10 * s} cy={y + 14 * s} rx={9 * s} ry={5.5 * s} fill="#FF7E95" opacity="0.4" />
      {mood === 'smile' && <path d={`M${x - 8 * s} ${y + 14 * s} Q${x} ${y + 21 * s} ${x + 8 * s} ${y + 14 * s}`} stroke="#7A3B32" strokeWidth={3 * s} fill="none" strokeLinecap="round" />}
      {mood === 'grin' && <path d={`M${x - 10 * s} ${y + 12 * s} Q${x} ${y + 26 * s} ${x + 10 * s} ${y + 12 * s} Z`} fill="#B4463E" />}
      {mood === 'o' && <ellipse cx={x} cy={y + 17 * s} rx={5 * s} ry={6 * s} fill="#B4463E" />}
      {mood === 'proud' && <path d={`M${x - 10 * s} ${y + 16 * s} L${x + 10 * s} ${y + 16 * s}`} stroke="#3A2A22" strokeWidth={3.5 * s} strokeLinecap="round" />}
    </g>
  );
}

export default function MonsterSvg({ species, className = '', silhouette = false }: { species: string; className?: string; silhouette?: boolean }) {
  const [u] = useState(() => `mv${++monSeq}${Math.random().toString(36).slice(2, 6)}`);
  const g = (id: string, c1: string, c2: string, cx = '38%', cy = '30%') => (
    <radialGradient id={`${id}${u}`} cx={cx} cy={cy} r="80%">
      <stop offset="0%" stopColor={c1} />
      <stop offset="100%" stopColor={c2} />
    </radialGradient>
  );
  const f = (id: string) => `url(#${id}${u})`;
  let body: JSX.Element;
  let defs: JSX.Element[] = [];

  switch (species) {
    case 'gyul':
      defs = [g('b', '#FFD08A', '#F28A1A')];
      body = (
        <g>
          <circle cx="100" cy="112" r="66" fill={f('b')} />
          {[[70, 80], [130, 90], [80, 150], [140, 140], [100, 70], [60, 120]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.5" fill="#E07A10" opacity="0.5" />)}
          <path d="M100 48 Q98 36 104 28" stroke="#5B8C2A" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M104 36 Q128 18 142 32 Q124 46 104 36 Z" fill="#6DBE45" />
          <Face y={110} />
        </g>
      );
      break;
    case 'hallabong':
      defs = [g('b', '#FFC870', '#EA7A12')];
      body = (
        <g>
          <path d="M100 40 Q118 40 118 58 Q176 66 170 124 Q164 178 100 178 Q36 178 30 124 Q24 66 82 58 Q82 40 100 40 Z" fill={f('b')} />
          <rect x="96" y="28" width="8" height="14" rx="3" fill="#5B8C2A" />
          <Face y={116} mood="grin" />
        </g>
      );
      break;
    case 'jelly':
      defs = [g('b', '#D7F3FF', '#6FC4F0')];
      body = (
        <g>
          {[66, 86, 106, 126].map((x, i) => (
            <path key={i} d={`M${x + 4} 120 Q${x - 8} 150 ${x + 6} 170 Q${x + 14} 186 ${x + 2} 194`} stroke="#8FD3F6" strokeWidth="7" fill="none" strokeLinecap="round" opacity="0.85" />
          ))}
          <path d="M34 120 Q34 40 100 40 Q166 40 166 120 Q150 132 134 120 Q118 132 100 120 Q82 132 66 120 Q50 132 34 120 Z" fill={f('b')} opacity="0.95" />
          <ellipse cx="78" cy="66" rx="18" ry="9" fill="#fff" opacity="0.6" transform="rotate(-20 78 66)" />
          <Face y={92} />
        </g>
      );
      break;
    case 'canola':
      defs = [g('b', '#FFF3A0', '#F5C518'), g('w', '#FFF9D0', '#FFD84A')];
      body = (
        <g>
          <ellipse cx="54" cy="96" rx="40" ry="50" fill={f('w')} transform="rotate(-18 54 96)" />
          <ellipse cx="146" cy="96" rx="40" ry="50" fill={f('w')} transform="rotate(18 146 96)" />
          <circle cx="46" cy="90" r="10" fill="#FF9F43" opacity="0.6" />
          <circle cx="154" cy="90" r="10" fill="#FF9F43" opacity="0.6" />
          <ellipse cx="100" cy="116" rx="34" ry="52" fill={f('b')} />
          <path d="M88 66 Q80 40 70 36 M112 66 Q120 40 130 36" stroke="#3A2A22" strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx="70" cy="34" r="5" fill="#3A2A22" />
          <circle cx="130" cy="34" r="5" fill="#3A2A22" />
          <Face y={104} gap={16} s={0.85} />
        </g>
      );
      break;
    case 'snail':
      defs = [g('b', '#FFE3C2', '#E8A46A'), g('s', '#7FD0FF', '#1E88E5')];
      body = (
        <g>
          <path d="M26 168 Q26 140 60 136 L160 136 Q186 140 184 166 Q182 180 160 180 L44 180 Q26 180 26 168 Z" fill={f('b')} />
          <circle cx="118" cy="100" r="54" fill={f('s')} />
          <path d="M118 100 m-36 0 a36 36 0 1 0 36 -36 a26 26 0 1 0 0 52 a14 14 0 1 0 -10 -14" stroke="#FF8A1F" strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M44 140 Q40 110 34 98 M60 138 Q60 108 58 94" stroke="#E8A46A" strokeWidth="6" fill="none" strokeLinecap="round" />
          <circle cx="34" cy="96" r="6" fill="#2A2320" />
          <circle cx="58" cy="92" r="6" fill="#2A2320" />
          <path d="M40 158 Q50 166 60 158" stroke="#7A3B32" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      );
      break;
    case 'pony':
      defs = [g('b', '#D9A877', '#9A6235')];
      body = (
        <g>
          <path d="M60 52 L52 20 L80 44 Z M140 52 L148 20 L120 44 Z" fill="#9A6235" />
          <ellipse cx="100" cy="106" rx="62" ry="66" fill={f('b')} />
          <path d="M62 50 Q100 20 138 50 Q130 66 116 58 Q104 76 92 60 Q78 70 62 50 Z" fill="#3D2414" />
          <ellipse cx="100" cy="142" rx="32" ry="22" fill="#F3D6B5" />
          <circle cx="90" cy="142" r="4" fill="#6B3F26" />
          <circle cx="110" cy="142" r="4" fill="#6B3F26" />
          <Face y={104} mood="proud" s={0.95} />
        </g>
      );
      break;
    case 'camellia':
      defs = [g('b', '#FFE5D6', '#FFC2A6'), g('p', '#FF6B7A', '#C8102E')];
      body = (
        <g>
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <ellipse key={a} cx="100" cy="46" rx="28" ry="36" fill={f('p')} transform={`rotate(${a} 100 104)`} />
          ))}
          <circle cx="100" cy="104" r="50" fill={f('b')} />
          {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx="100" cy="62" r="5" fill="#FFD43B" transform={`rotate(${a} 100 104)`} />)}
          <Face y={102} gap={20} s={0.9} />
        </g>
      );
      break;
    case 'turtle':
      defs = [g('b', '#9DD6A4', '#4C9A57'), g('s', '#6B6F78', '#2E3138')];
      body = (
        <g>
          <ellipse cx="40" cy="160" rx="18" ry="12" fill={f('b')} />
          <ellipse cx="160" cy="160" rx="18" ry="12" fill={f('b')} />
          <ellipse cx="100" cy="128" rx="72" ry="50" fill={f('s')} />
          {[[70, 112], [100, 104], [130, 112], [84, 140], [116, 140], [100, 124]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="6" fill="#1E2025" opacity="0.8" />)}
          <circle cx="100" cy="62" r="38" fill={f('b')} />
          <Face y={60} gap={15} s={0.75} />
        </g>
      );
      break;
    case 'dolphin':
      defs = [g('b', '#BFD8EE', '#5B86AD')];
      body = (
        <g>
          <path d="M150 150 Q186 140 190 170 Q170 162 160 176 Z" fill="#5B86AD" />
          <path d="M100 30 L120 70 L90 66 Z" fill="#5B86AD" />
          <path d="M24 118 Q30 60 100 60 Q170 60 172 128 Q170 176 100 178 Q48 178 36 150 Q16 146 14 132 Q14 122 24 118 Z" fill={f('b')} />
          <path d="M40 150 Q90 170 150 150 Q120 176 90 174 Q60 172 40 150 Z" fill="#EAF4FB" />
          <Face y={108} x={92} gap={22} />
        </g>
      );
      break;
    case 'hareubang':
      defs = [g('b', '#A8ADB6', '#4B5059')];
      body = (
        <g>
          <path d="M56 70 Q56 30 100 28 Q144 30 144 70 Z" fill="#3E424A" />
          <rect x="46" y="64" width="108" height="14" rx="7" fill="#3E424A" />
          <path d="M52 76 Q48 180 100 182 Q152 180 148 76 Z" fill={f('b')} />
          {[[70, 160], [130, 150], [64, 120], [138, 112], [100, 170]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.5" fill="#33363C" opacity="0.6" />)}
          <ellipse cx="74" cy="108" rx="15" ry="17" fill="#fff" />
          <ellipse cx="126" cy="108" rx="15" ry="17" fill="#fff" />
          <circle cx="76" cy="110" r="9" fill="#1E2025" />
          <circle cx="128" cy="110" r="9" fill="#1E2025" />
          <ellipse cx="100" cy="134" rx="14" ry="10" fill="#5F646D" />
          <path d="M84 152 Q100 160 116 152" stroke="#2A2D33" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M60 150 Q78 166 76 182 M140 150 Q122 166 124 182" stroke="#3E424A" strokeWidth="9" fill="none" strokeLinecap="round" />
        </g>
      );
      break;
    case 'wind':
      defs = [g('b', '#E3F6FF', '#7CC8EE')];
      body = (
        <g>
          <path d="M100 24 L112 56 L88 56 Z" fill="#FFD43B" />
          <path d="M30 120 Q24 56 100 50 Q176 56 170 120 Q166 160 140 168 Q150 182 128 186 Q122 176 112 178 Q100 192 88 178 Q78 176 72 186 Q50 182 60 168 Q34 160 30 120 Z" fill={f('b')} />
          <path d="M44 128 Q70 112 92 128 Q112 144 140 124" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.8" />
          <path d="M168 84 Q192 80 188 64 M176 108 Q198 110 196 94" stroke="#7CC8EE" strokeWidth="5" fill="none" strokeLinecap="round" />
          <Face y={96} mood="grin" />
        </g>
      );
      break;
    case 'galchi':
      defs = [g('b', '#FFFFFF', '#AFC0CF')];
      body = (
        <g>
          <path d="M80 36 L88 18 L100 32 L112 18 L120 36 Z" fill="#FFD43B" stroke="#E0A800" strokeWidth="2" />
          <path d="M100 40 Q160 60 160 110 Q158 170 110 188 Q120 160 96 150 Q50 140 44 104 Q42 56 100 40 Z" fill={f('b')} />
          <path d="M60 80 L44 60 M60 96 L40 92" stroke="#C9D6E2" strokeWidth="4" strokeLinecap="round" />
          <path d="M104 58 Q150 74 148 112" stroke="#fff" strokeWidth="5" fill="none" opacity="0.8" />
          <Face y={98} x={96} gap={20} mood="proud" />
        </g>
      );
      break;
    default:
      body = <circle cx="100" cy="100" r="60" fill="#ccc" />;
  }

  return (
    <svg viewBox="0 0 200 200" className={className} style={{ overflow: 'visible', filter: silhouette ? 'brightness(0) opacity(0.18)' : 'drop-shadow(0 10px 12px rgba(31,36,48,0.25))' }}>
      <defs>{defs}</defs>
      {body}
    </svg>
  );
}

/** 보물상자 */
export function ChestSvg({ open = false, className = '' }: { open?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} style={{ overflow: 'visible', filter: 'drop-shadow(0 10px 12px rgba(31,36,48,0.3))' }}>
      <rect x="34" y="96" width="132" height="82" rx="12" fill="#B9692E" />
      <rect x="34" y="120" width="132" height="10" fill="#8A4A1C" />
      <rect x="90" y="110" width="20" height="28" rx="4" fill="#F2C14E" stroke="#B8860B" strokeWidth="2" />
      {open ? (
        <>
          <path d="M34 96 L40 46 Q100 26 160 46 L166 96 Z" fill="#C97A3A" transform="rotate(-24 34 96)" />
          <circle cx="80" cy="94" r="14" fill="#FBBF24" stroke="#D97706" strokeWidth="2" />
          <circle cx="108" cy="88" r="14" fill="#FBBF24" stroke="#D97706" strokeWidth="2" />
          <circle cx="128" cy="98" r="12" fill="#FBBF24" stroke="#D97706" strokeWidth="2" />
          {[[60, 40], [140, 36], [100, 20]].map(([x, y], i) => <path key={i} d={`M${x} ${y} l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 Z`} fill="#FFE27A" />)}
        </>
      ) : (
        <>
          <path d="M34 96 Q34 52 100 50 Q166 52 166 96 Z" fill="#C97A3A" />
          <path d="M34 96 Q34 52 100 50 Q166 52 166 96" fill="none" stroke="#8A4A1C" strokeWidth="6" />
          <rect x="90" y="50" width="20" height="48" fill="#F2C14E" />
        </>
      )}
    </svg>
  );
}
