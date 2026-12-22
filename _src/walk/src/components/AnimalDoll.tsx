// ───────────────────────────────────────────────
// 동물 종이인형 (v23)
//  · 6종 제주 동물이 모두 같은 몸 틀(머리 중심 100,78 · 몸통 70~130 · 다리 180~220)을 써서
//    어떤 옷을 입혀도 어긋나지 않게 겹쳐짐
//  · 레이어: 꼬리 → 동물 몸 → 하의 → 상의/외투 → (멜빵·원피스) → 모자 → 신발 → 안경 → 가방 → 손 소품
// ───────────────────────────────────────────────
import { AnimalId, DollSlot, DOLL_ITEM_BY_ID } from '../lib/doll';
import type { Look } from '../lib/types';

const INK = '#5B3F36';
const SW = 3; // 펜 선 굵기

type Pal = { body: string; light: string; dark: string; inner: string; under: string; foot: string };
const PAL: Record<AnimalId, Pal> = {
  horse: { body: '#FFFFFF', light: '#F7D9D2', dark: '#ECE3DC', inner: '#F6C6C0', under: '#F1E7D8', foot: '#8D7E76' },
  cat: { body: '#F6B567', light: '#FFF8EE', dark: '#E0893A', inner: '#F7B6B9', under: '#F1E7D8', foot: '#FFF8EE' },
  bear: { body: '#6E6662', light: '#A59E99', dark: '#4E4744', inner: '#8C8480', under: '#B9BDC4', foot: '#4E4744' },
  dog: { body: '#F4E0BA', light: '#FFF6E6', dark: '#E0C08A', inner: '#E8C79B', under: '#F1E7D8', foot: '#F4E0BA' },
  rabbit: { body: '#FFFFFF', light: '#FFFFFF', dark: '#EDE7E7', inner: '#F7B6C2', under: '#3C4250', foot: '#FFFFFF' },
  pig: { body: '#F8C9CC', light: '#F4A9B0', dark: '#8E8790', inner: '#F2A3AA', under: '#F1E7D8', foot: '#8E8790' },
};

const shade = (hex: string, amt: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + 255 * amt)));
  return `#${((f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, '0')}`;
};

export const DOLL_VIEW = '0 -18 200 250';
export const DOLL_HEAD_VIEW = '26 -10 148 148';

export function AnimalDoll({ look, only, viewBox = DOLL_VIEW, faint, clip }: { look: Look; only?: DollSlot | 'head'; viewBox?: string; faint?: boolean; clip?: boolean }) {
  const a = (look.animal ?? 'horse') as AnimalId;
  const p = PAL[a] ?? PAL.horse;
  const it = (slot: DollSlot) => {
    const id = look[slot];
    const x = id ? DOLL_ITEM_BY_ID[id] : undefined;
    return x && x.slot === slot ? x : undefined;
  };
  const hat = it('dhat');
  const top = it('dtop');
  const bottom = it('dbottom');
  const shoes = it('dshoes');
  const eyes = it('deyes');
  const bag = it('dbag');
  const hand = it('dhand');
  const dress = bottom?.style === 'dress';
  const headOnly = only === 'head';
  const show = (s: DollSlot) => !only || only === 'head' || only === s;

  return (
    <svg viewBox={viewBox} className="h-full w-full" style={{ overflow: clip ? 'hidden' : 'visible' }}>
      <g stroke={INK} strokeWidth={SW} strokeLinejoin="round" strokeLinecap="round">
        <g opacity={faint ? 0.25 : 1}>
          {!headOnly && show('dbag') && bag?.style === 'backpack' && <BagBack c={bag.c1} />}
          {!headOnly && <Tail a={a} p={p} />}
          {!headOnly && <Body a={a} p={p} />}
          <Head a={a} p={p} />
        </g>
        {!headOnly && show('dbottom') && bottom && !dress && <Bottom style={bottom.style} c1={bottom.c1} c2={bottom.c2} />}
        {!headOnly && show('dtop') && top && !dress && <Top style={top.style} c1={top.c1} c2={top.c2} />}
        {!headOnly && show('dbottom') && bottom?.style === 'overall' && <Bib c={bottom.c1} />}
        {!headOnly && show('dbottom') && dress && <Dress c1={bottom.c1} c2={bottom.c2} />}
        {show('dhat') && hat && <Hat style={hat.style} c1={hat.c1} c2={hat.c2} />}
        {!headOnly && show('dshoes') && shoes && <Shoes c1={shoes.c1} c2={shoes.c2} />}
        {show('deyes') && eyes && <Sunglasses c={eyes.c1} />}
        {!headOnly && show('dbag') && bag && <BagFront style={bag.style} c={bag.c1} c2={bag.c2} />}
        {!headOnly && show('dhand') && hand && <HandItem style={hand.style} c={hand.c1} c2={hand.c2} />}
      </g>
    </svg>
  );
}

// ── 동물 몸 ──
function Tail({ a, p }: { a: AnimalId; p: Pal }) {
  switch (a) {
    case 'horse':
      return <path d="M128 172 Q156 170 160 196 Q150 192 146 202 Q140 188 128 186 Z" fill="#F3EEE6" />;
    case 'cat':
      return <path d="M128 182 Q160 186 162 162 Q164 150 156 152 Q154 172 128 172 Z" fill={p.body} />;
    case 'dog':
      return <path d="M128 176 Q150 170 158 150 Q164 156 158 168 Q150 184 130 186 Z" fill={p.body} />;
    case 'rabbit':
      return <circle cx="132" cy="184" r="10" fill="#FFFFFF" />;
    case 'pig':
      return <path d="M130 182 Q142 176 140 186 Q138 194 146 190" fill="none" />;
    default:
      return null;
  }
}

function Body({ a, p }: { a: AnimalId; p: Pal }) {
  return (
    <g>
      {/* 다리 */}
      <rect x="76" y="176" width="21" height="42" rx="9" fill={p.body} />
      <rect x="103" y="176" width="21" height="42" rx="9" fill={p.body} />
      <path d="M77 210 L96 210 L96 216 Q96 220 90 220 L83 220 Q77 220 77 216 Z" fill={p.foot} />
      <path d="M104 210 L123 210 L123 216 Q123 220 117 220 L110 220 Q104 220 104 216 Z" fill={p.foot} />
      {/* 팔 */}
      <path d="M74 122 Q58 128 54 164 Q53 172 61 172 Q68 172 69 164 L77 136 Z" fill={p.body} />
      <path d="M126 122 Q142 128 146 164 Q147 172 139 172 Q132 172 131 164 L123 136 Z" fill={p.body} />
      {(a === 'horse' || a === 'bear' || a === 'pig') && (
        <>
          <path d="M54 160 Q61 158 68.5 160 L69 164 Q68 172 61 172 Q53 172 54 164 Z" fill={p.foot} />
          <path d="M146 160 Q139 158 131.5 160 L131 164 Q132 172 139 172 Q147 172 146 164 Z" fill={p.foot} />
        </>
      )}
      {/* 몸통 */}
      <path d="M72 124 Q72 114 84 114 L116 114 Q128 114 128 124 L131 176 Q131 186 121 186 L79 186 Q69 186 69 176 Z" fill={p.body} />
      {(a === 'cat' || a === 'dog' || a === 'bear') && <ellipse cx="100" cy="152" rx="20" ry="22" fill={a === 'bear' ? p.light : p.light} stroke="none" />}
      {a === 'pig' && <path d="M112 128 Q124 126 126 138 Q118 144 110 138 Z" fill={p.dark} stroke="none" />}
      {a === 'cat' && (
        <g stroke={p.dark} strokeWidth="2.5">
          <path d="M74 132 L82 134 M73 144 L81 145" />
          <path d="M126 132 L118 134 M127 144 L119 145" />
        </g>
      )}
      {/* 속옷 */}
      <path d="M69.5 166 L130.5 166 L131 176 Q131 186 121 188 Q110 190 100 184 Q90 190 79 188 Q69 186 69 176 Z" fill={p.under} />
      <path d="M71 170 L129 170" stroke={shade(p.under, -0.12)} strokeWidth="1.5" strokeDasharray="3 3" fill="none" />
    </g>
  );
}

function Eyes({ y = 80 }: { y?: number }) {
  return (
    <g stroke="none">
      <ellipse cx="80" cy={y} rx="5.2" ry="6" fill={INK} />
      <ellipse cx="120" cy={y} rx="5.2" ry="6" fill={INK} />
      <circle cx="81.8" cy={y - 2.2} r="1.8" fill="#FFF" />
      <circle cx="121.8" cy={y - 2.2} r="1.8" fill="#FFF" />
      <ellipse cx="66" cy={y + 13} rx="9" ry="5.5" fill="#F6A1A6" opacity="0.55" />
      <ellipse cx="134" cy={y + 13} rx="9" ry="5.5" fill="#F6A1A6" opacity="0.55" />
    </g>
  );
}

function Head({ a, p }: { a: AnimalId; p: Pal }) {
  const face = <ellipse cx="100" cy="80" rx="50" ry="44" fill={p.body} />;
  switch (a) {
    case 'horse':
      return (
        <g>
          <path d="M66 52 L62 22 Q74 30 80 44 Z" fill={p.body} />
          <path d="M134 52 L138 22 Q126 30 120 44 Z" fill={p.body} />
          <path d="M67 46 L65 30 Q72 36 75 44 Z M133 46 L135 30 Q128 36 125 44 Z" fill={p.inner} stroke="none" />
          {/* 갈기 (오른쪽 뒤로 넘어감) */}
          <path d="M120 40 Q154 46 150 96 Q146 86 140 90 Q144 64 120 56 Z" fill="#F3EEE6" />
          {face}
          <path d="M70 52 Q80 28 112 32 Q126 36 128 50 Q112 44 104 52 Q96 42 84 54 Q78 48 70 52 Z" fill="#F3EEE6" />
          {/* 감귤 핀 */}
          <circle cx="126" cy="44" r="6" fill="#FF9F1C" />
          <path d="M126 38 Q130 32 136 34 Q132 40 126 38 Z" fill="#3E9B5C" strokeWidth="2" />
          <Eyes y={74} />
          <ellipse cx="100" cy="100" rx="25" ry="17" fill={p.light} />
          <ellipse cx="92" cy="98" rx="2.5" ry="3.5" fill={INK} stroke="none" />
          <ellipse cx="108" cy="98" rx="2.5" ry="3.5" fill={INK} stroke="none" />
          <path d="M92 108 Q100 114 108 108" fill="none" strokeWidth="2.5" />
        </g>
      );
    case 'cat':
      return (
        <g>
          <path d="M58 64 L60 26 Q78 36 88 46 Z" fill={p.body} />
          <path d="M142 64 L140 26 Q122 36 112 46 Z" fill={p.body} />
          <path d="M64 52 L65 36 Q74 42 80 48 Z M136 52 L135 36 Q126 42 120 48 Z" fill={p.inner} stroke="none" />
          {face}
          <path d="M92 38 L94 50 M100 36 L100 50 M108 38 L106 50" stroke={p.dark} strokeWidth="3" />
          <path d="M100 82 Q86 84 80 104 Q90 122 100 122 Q110 122 120 104 Q114 84 100 82 Z" fill={p.light} stroke="none" />
          <Eyes />
          <path d="M96 94 L104 94 L100 99 Z" fill="#F08A96" strokeWidth="2" />
          <path d="M100 99 Q96 106 91 103 M100 99 Q104 106 109 103" fill="none" strokeWidth="2.3" />
          <path d="M56 92 L76 96 M56 102 L76 100 M144 92 L124 96 M144 102 L124 100" strokeWidth="1.8" />
        </g>
      );
    case 'bear':
      return (
        <g>
          <circle cx="62" cy="44" r="15" fill={p.body} />
          <circle cx="138" cy="44" r="15" fill={p.body} />
          <circle cx="62" cy="45" r="8" fill={p.inner} stroke="none" />
          <circle cx="138" cy="45" r="8" fill={p.inner} stroke="none" />
          {face}
          <Eyes />
          <ellipse cx="100" cy="98" rx="19" ry="14" fill={p.light} />
          <ellipse cx="100" cy="92" rx="6.5" ry="4.5" fill="#2E2624" />
          <path d="M100 96 L100 101 Q94 106 90 102 M100 101 Q106 106 110 102" fill="none" strokeWidth="2.3" />
        </g>
      );
    case 'dog':
      return (
        <g>
          {face}
          <path d="M60 48 Q44 50 42 84 Q42 100 52 102 Q60 98 64 72 Z" fill={p.dark} />
          <path d="M140 48 Q156 50 158 84 Q158 100 148 102 Q140 98 136 72 Z" fill={p.dark} />
          <path d="M92 40 Q100 30 108 40" fill="none" stroke={p.dark} strokeWidth="2.5" />
          <Eyes />
          <ellipse cx="100" cy="100" rx="18" ry="12" fill={p.light} stroke="none" />
          <ellipse cx="100" cy="92" rx="6.5" ry="4.8" fill="#2E2624" />
          <path d="M100 97 L100 101 Q94 106 90 102 M100 101 Q106 106 110 102" fill="none" strokeWidth="2.3" />
          <path d="M96 104 Q100 114 104 104 Z" fill="#F07C86" strokeWidth="2" />
        </g>
      );
    case 'rabbit':
      return (
        <g>
          <path d="M80 46 Q70 6 80 -12 Q94 -4 94 38 Z" fill={p.body} />
          <path d="M120 46 Q130 6 120 -12 Q106 -4 106 38 Z" fill={p.body} />
          <path d="M84 36 Q78 10 82 -4 Q89 4 89 34 Z M116 36 Q122 10 118 -4 Q111 4 111 34 Z" fill={p.inner} stroke="none" />
          {face}
          <Eyes />
          <path d="M97 92 L103 92 L100 96 Z" fill="#F08A96" strokeWidth="2" />
          <path d="M100 96 Q96 103 92 100 M100 96 Q104 103 108 100" fill="none" strokeWidth="2.3" />
          <path d="M58 90 L76 94 M58 100 L76 98 M142 90 L124 94 M142 100 L124 98" strokeWidth="1.6" />
        </g>
      );
    case 'pig':
      return (
        <g>
          <path d="M58 56 L50 24 Q72 30 82 44 Z" fill={p.body} />
          <path d="M142 56 L150 24 Q128 30 118 44 Z" fill={p.body} />
          <path d="M60 46 L56 32 Q68 36 74 44 Z" fill={p.inner} stroke="none" />
          {face}
          {/* 흑돼지 얼룩 */}
          <path d="M124 44 Q146 50 148 76 Q136 74 130 64 Q122 58 124 44 Z" fill={p.dark} stroke="none" />
          <path d="M142 56 L150 24 Q128 30 118 44 Z" fill={p.dark} />
          <Eyes y={78} />
          <ellipse cx="100" cy="100" rx="17" ry="12" fill={p.light} />
          <ellipse cx="94" cy="100" rx="3" ry="4.5" fill={INK} stroke="none" />
          <ellipse cx="106" cy="100" rx="3" ry="4.5" fill={INK} stroke="none" />
          <path d="M94 116 Q100 120 106 116" fill="none" strokeWidth="2.3" />
        </g>
      );
    default:
      return face;
  }
}

// ── 하의 ──
function Bottom({ style, c1, c2 }: { style: string; c1: string; c2?: string }) {
  switch (style) {
    case 'shorts':
    case 'cargo':
      return (
        <g>
          <path d="M69 164 L131 164 L132 196 L104 196 L100 180 L96 196 L68 196 Z" fill={c1} />
          {style === 'cargo' && (
            <g fill={shade(c1, -0.08)}>
              <rect x="71" y="178" width="12" height="12" rx="2" />
              <rect x="117" y="178" width="12" height="12" rx="2" />
            </g>
          )}
          <path d="M70 170 L130 170" stroke={shade(c1, -0.2)} strokeWidth="1.6" fill="none" />
        </g>
      );
    case 'skirt':
      return (
        <g>
          <path d="M70 164 L130 164 L142 204 L58 204 Z" fill={c1} />
          <g stroke={c2 ?? '#7A1E1E'} strokeWidth="2" opacity="0.7">
            <path d="M80 164 L74 204 M100 164 L100 204 M120 164 L126 204 M64 184 L136 184" />
          </g>
          <g stroke="#FFFFFF" strokeWidth="1.2" opacity="0.6">
            <path d="M90 164 L87 204 M110 164 L113 204 M62 194 L138 194 M68 174 L132 174" />
          </g>
        </g>
      );
    case 'training':
      return (
        <g>
          <path d="M69 164 L131 164 L130 216 L104 216 L100 184 L96 216 L70 216 Z" fill={c1} />
          <rect x="69" y="210" width="28" height="8" rx="3" fill={shade(c1, -0.1)} />
          <rect x="103" y="210" width="28" height="8" rx="3" fill={shade(c1, -0.1)} />
          <path d="M70 170 L130 170" fill="none" strokeWidth="2" />
          <path d="M96 170 Q94 180 92 182 M104 170 Q106 180 108 182" fill="none" strokeWidth="1.8" />
          <path d="M72 178 L72 206 M128 178 L128 206" stroke="#FFFFFF" strokeWidth="2" />
        </g>
      );
    case 'overall':
      return (
        <g>
          <path d="M69 160 L131 160 L130 214 L104 214 L100 184 L96 214 L70 214 Z" fill={c1} />
          <rect x="69" y="206" width="28" height="9" rx="3" fill={shade(c1, 0.12)} />
          <rect x="103" y="206" width="28" height="9" rx="3" fill={shade(c1, 0.12)} />
          <path d="M84 172 Q86 180 94 180" fill="none" strokeWidth="1.8" />
        </g>
      );
    default:
      return null;
  }
}

/** 멜빵 가슴판 (상의 위) */
function Bib({ c }: { c: string }) {
  return (
    <g>
      <path d="M82 130 L118 130 L120 166 L80 166 Z" fill={c} />
      <rect x="92" y="138" width="16" height="12" rx="2" fill={shade(c, -0.06)} />
      <path d="M82 132 L76 116 M118 132 L124 116" strokeWidth="6" stroke={c} />
      <path d="M82 132 L76 116 M118 132 L124 116" strokeWidth="1.2" stroke={INK} />
      <circle cx="86" cy="134" r="2.6" fill="#F2C14E" strokeWidth="1.5" />
      <circle cx="114" cy="134" r="2.6" fill="#F2C14E" strokeWidth="1.5" />
    </g>
  );
}

function Dress({ c1, c2 }: { c1: string; c2?: string }) {
  return (
    <g>
      <path d="M74 122 Q60 126 56 146 L70 150 L76 134 Z" fill={c1} />
      <path d="M126 122 Q140 126 144 146 L130 150 L124 134 Z" fill={c1} />
      <path d="M72 122 Q72 114 84 114 L116 114 Q128 114 128 122 L130 156 L146 204 Q100 212 54 204 L70 156 Z" fill={c1} />
      <g fill={c2 ?? '#F08A5D'} stroke="none" opacity="0.85">
        {[
          [80, 140], [112, 136], [96, 158], [72, 182], [100, 186], [128, 180], [86, 198], [116, 198], [64, 198], [136, 198], [120, 160],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" />
        ))}
      </g>
      <path d="M86 116 Q92 126 100 120 Q108 126 114 116" fill="#FFFFFF" />
      <circle cx="100" cy="134" r="2.2" fill={INK} stroke="none" />
      <circle cx="100" cy="144" r="2.2" fill={INK} stroke="none" />
    </g>
  );
}

// ── 상의 ──
function Top({ style, c1, c2 }: { style: string; c1: string; c2?: string }) {
  const longSleeve = style !== 'tee';
  const longer = style === 'raincoat' || style === 'anorak' || style === 'jacket';
  const hem = longer ? 184 : 172;
  const sleeves = longSleeve ? (
    <>
      <path d="M74 120 Q57 127 53 164 L69 166 L77 134 Z" fill={c1} />
      <path d="M126 120 Q143 127 147 164 L131 166 L123 134 Z" fill={c1} />
      <path d="M53 158 L69 160 M147 158 L131 160" fill="none" strokeWidth="2" />
    </>
  ) : (
    <>
      <path d="M74 120 Q60 126 56 146 L70 150 L76 134 Z" fill={c1} />
      <path d="M126 120 Q140 126 144 146 L130 150 L124 134 Z" fill={c1} />
    </>
  );
  const body = <path d={`M71 124 Q71 113 84 113 L116 113 Q129 113 129 124 L132 ${hem} L68 ${hem} Z`} fill={c1} />;
  switch (style) {
    case 'tee':
      return (
        <g>
          {sleeves}
          {body}
          <path d="M88 114 Q100 124 112 114" fill="none" strokeWidth="2" />
        </g>
      );
    case 'hoodie':
      return (
        <g>
          {sleeves}
          {body}
          <path d="M72 122 Q78 108 100 112 Q122 108 128 122 Q112 134 100 128 Q88 134 72 122 Z" fill={shade(c1, -0.08)} />
          <path d="M94 128 L93 144 M106 128 L107 144" fill="none" strokeWidth="2" />
          <path d="M80 150 L120 150 L124 168 L76 168 Z" fill={shade(c1, -0.05)} />
          <rect x="68" y="166" width="64" height="7" rx="3" fill={shade(c1, -0.1)} />
          {c2 && <circle cx="100" cy="140" r="5" fill={c2} strokeWidth="2" />}
        </g>
      );
    case 'jacket':
      return (
        <g>
          {sleeves}
          {body}
          <path d="M90 113 L110 113 L108 184 L92 184 Z" fill={c2 ?? '#F4F3F0'} />
          <path d="M84 113 L94 130 L90 184 M116 113 L106 130 L110 184" fill="none" strokeWidth="2.4" />
          <rect x="74" y="134" width="13" height="10" rx="2" fill={shade(c1, -0.06)} strokeWidth="2" />
          <rect x="113" y="134" width="13" height="10" rx="2" fill={shade(c1, -0.06)} strokeWidth="2" />
          <path d="M70 176 L130 176" stroke={shade(c1, -0.2)} strokeWidth="1.5" fill="none" strokeDasharray="3 3" />
        </g>
      );
    case 'raincoat':
      return (
        <g>
          {sleeves}
          {body}
          <path d="M72 122 Q78 106 100 110 Q122 106 128 122 Q112 132 100 126 Q88 132 72 122 Z" fill={shade(c1, -0.06)} />
          <path d="M100 126 L100 184" fill="none" strokeWidth="2" />
          {[136, 150, 164].map((y) => (
            <circle key={y} cx="104" cy={y} r="2.2" fill={INK} stroke="none" />
          ))}
          <rect x="74" y="154" width="15" height="12" rx="2" fill={shade(c1, -0.06)} strokeWidth="2" />
          <rect x="111" y="154" width="15" height="12" rx="2" fill={shade(c1, -0.06)} strokeWidth="2" />
        </g>
      );
    case 'knit':
    case 'scarfknit':
      return (
        <g>
          {sleeves}
          {body}
          <g fill="none" stroke={shade(c1, -0.18)} strokeWidth="2">
            {[84, 100, 116].map((x) => (
              <path key={x} d={`M${x} 120 Q${x - 5} 128 ${x} 136 Q${x + 5} 144 ${x} 152 Q${x - 5} 160 ${x} 168`} />
            ))}
          </g>
          <rect x="68" y="166" width="64" height="7" rx="3" fill={shade(c1, -0.1)} />
          {style === 'scarfknit' && (
            <g>
              <path d="M74 118 Q100 134 126 118 L128 128 Q100 144 72 128 Z" fill={c2 ?? '#C0392B'} />
              <path d="M110 130 L112 166 L122 164 L118 128 Z" fill={c2 ?? '#C0392B'} />
              <path d="M112 166 L112 172 M117 165 L117 171 M121 164 L121 170" strokeWidth="1.8" />
            </g>
          )}
        </g>
      );
    case 'sweat':
      return (
        <g>
          {sleeves}
          {body}
          <path d="M86 114 Q100 126 114 114" fill="none" strokeWidth="2.4" />
          <rect x="68" y="166" width="64" height="7" rx="3" fill={shade(c1, -0.1)} />
        </g>
      );
    case 'anorak':
      return (
        <g>
          {sleeves}
          {body}
          <path d="M72 122 Q78 108 100 112 Q122 108 128 122 Q112 132 100 128 Q88 132 72 122 Z" fill={shade(c1, -0.08)} />
          <rect x="95" y="126" width="10" height="22" rx="2" fill={shade(c1, -0.06)} strokeWidth="2" />
          <circle cx="100" cy="134" r="1.8" fill={INK} stroke="none" />
          <circle cx="100" cy="142" r="1.8" fill={INK} stroke="none" />
          <path d="M80 154 L120 154 L124 172 L76 172 Z" fill={shade(c1, -0.05)} />
          <rect x="68" y="178" width="64" height="7" rx="3" fill={shade(c1, -0.1)} />
        </g>
      );
    default:
      return (
        <g>
          {sleeves}
          {body}
        </g>
      );
  }
}

// ── 모자 ──
function Hat({ style, c1, c2 }: { style: string; c1: string; c2?: string }) {
  switch (style) {
    case 'gyulcap':
      return (
        <g>
          <path d="M54 56 Q56 22 100 20 Q146 22 150 52 Q150 60 140 60 L62 62 Q52 62 54 56 Z" fill={c1} />
          <path d="M58 58 Q100 50 148 56" fill="none" strokeWidth="2" />
          {[[78, 34], [96, 28], [118, 30], [134, 42], [86, 46], [110, 44]].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="1.8" fill={shade(c1, -0.2)} stroke="none" />
          ))}
          <path d="M100 21 L101 10" strokeWidth="3.5" stroke="#6B4A2A" />
          <path d="M101 13 Q86 -2 74 8 Q88 18 101 13 Z" fill={c2 ?? '#3E9B5C'} />
          <path d="M101 13 Q114 2 126 10 Q114 20 101 13 Z" fill={shade(c2 ?? '#3E9B5C', 0.1)} />
        </g>
      );
    case 'explorer':
      return (
        <g>
          <ellipse cx="100" cy="52" rx="64" ry="13" fill={c1} />
          <path d="M60 50 Q60 14 100 14 Q140 14 140 50 Z" fill={c1} />
          <path d="M61 42 Q100 34 139 42 L140 50 Q100 42 60 50 Z" fill={c2 ?? '#C8962F'} />
          <path d="M66 54 Q70 86 82 96 M134 54 Q130 86 118 96" fill="none" strokeWidth="2" />
        </g>
      );
    case 'beanie':
      return (
        <g>
          <path d="M54 58 Q52 18 100 16 Q148 18 146 58 Z" fill={c1} />
          {[70, 85, 100, 115, 130].map((x) => (
            <path key={x} d={`M${x} 22 Q${x - 4} 34 ${x} 44`} fill="none" stroke={shade(c1, -0.15)} strokeWidth="2" />
          ))}
          <rect x="52" y="48" width="96" height="16" rx="8" fill={shade(c1, -0.06)} />
          {[62, 74, 86, 98, 110, 122, 134].map((x) => (
            <path key={x} d={`M${x} 51 L${x} 61`} stroke={shade(c1, -0.18)} strokeWidth="1.6" />
          ))}
          <circle cx="100" cy="12" r="11" fill={c2 ?? '#FFFFFF'} />
        </g>
      );
    case 'dolhat':
      return (
        <g>
          <ellipse cx="100" cy="50" rx="56" ry="11" fill={shade(c1, -0.12)} />
          <path d="M66 48 Q64 10 100 10 Q136 10 134 48 Z" fill={c1} />
          {[[82, 26], [110, 20], [122, 36], [92, 40]].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="2" fill={shade(c1, -0.2)} stroke="none" />
          ))}
        </g>
      );
    case 'goggles':
      return (
        <g>
          <path d="M50 56 Q100 44 150 56" fill="none" stroke={INK} strokeWidth="7" />
          <path d="M50 56 Q100 44 150 56" fill="none" stroke={c2 ?? '#3C4250'} strokeWidth="4" />
          <rect x="62" y="34" width="76" height="30" rx="14" fill={c1} />
          <rect x="68" y="39" width="30" height="20" rx="9" fill="#BDE7F5" />
          <rect x="102" y="39" width="30" height="20" rx="9" fill="#BDE7F5" />
          <path d="M74 44 L82 44 M108 44 L116 44" stroke="#FFFFFF" strokeWidth="2.5" />
        </g>
      );
    case 'gyulband':
      return (
        <g>
          <path d="M52 78 Q52 30 100 30 Q148 30 148 78" fill="none" stroke={INK} strokeWidth="9" />
          <path d="M52 78 Q52 30 100 30 Q148 30 148 78" fill="none" stroke={c1} strokeWidth="5.5" />
          <circle cx="100" cy="28" r="6" fill={c1} />
          <path d="M98 25 Q80 8 64 18 Q80 30 98 25 Z" fill={c2 ?? '#3E9B5C'} />
          <path d="M102 25 Q120 8 136 18 Q120 30 102 25 Z" fill={shade(c2 ?? '#3E9B5C', 0.1)} />
        </g>
      );
    default:
      return null;
  }
}

function Shoes({ c1, c2 }: { c1: string; c2?: string }) {
  return (
    <g>
      {[72, 100].map((x) => (
        <g key={x}>
          <path d={`M${x + 2} 210 L${x + 26} 210 Q${x + 30} 210 ${x + 30} 216 L${x + 30} 220 Q${x + 30} 224 ${x + 26} 224 L${x + 2} 224 Q${x - 2} 224 ${x - 2} 220 L${x - 2} 214 Q${x - 2} 210 ${x + 2} 210 Z`} fill={c1} />
          <path d={`M${x + 6} 212 Q${x + 14} 218 ${x + 24} 212`} fill="none" stroke={c2 ?? '#7FB3E6'} strokeWidth="3" />
          <path d={`M${x - 2} 220 L${x + 30} 220`} fill="none" strokeWidth="2" />
        </g>
      ))}
    </g>
  );
}

function Sunglasses({ c }: { c: string }) {
  return (
    <g>
      <path d="M60 74 L140 74" fill="none" strokeWidth="3" />
      <ellipse cx="80" cy="80" rx="15" ry="12" fill={c} />
      <ellipse cx="120" cy="80" rx="15" ry="12" fill={c} />
      <path d="M72 76 L78 76 M112 76 L118 76" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.6" />
    </g>
  );
}

function BagBack({ c }: { c: string }) {
  // 등산 배낭 본체 (몸 뒤로 양옆이 살짝 보임)
  return <rect x="62" y="118" width="76" height="62" rx="16" fill={c} />;
}

function BagFront({ style, c, c2 }: { style: string; c: string; c2?: string }) {
  if (style === 'backpack')
    return (
      <g>
        <path d="M78 116 Q76 140 80 166" fill="none" stroke={INK} strokeWidth="8" />
        <path d="M122 116 Q124 140 120 166" fill="none" stroke={INK} strokeWidth="8" />
        <path d="M78 116 Q76 140 80 166" fill="none" stroke={c} strokeWidth="5" />
        <path d="M122 116 Q124 140 120 166" fill="none" stroke={c} strokeWidth="5" />
      </g>
    );
  // 감귤 가방 (크로스)
  return (
    <g>
      <path d="M78 116 L130 168" fill="none" stroke={INK} strokeWidth="6" />
      <path d="M78 116 L130 168" fill="none" stroke={c2 ?? '#C8742A'} strokeWidth="3.5" />
      <path d="M118 166 Q118 156 132 156 Q146 156 146 166 L146 176 Q146 186 132 186 Q118 186 118 176 Z" fill={c} />
      <path d="M118 166 Q132 174 146 166" fill="none" strokeWidth="2" />
      <circle cx="132" cy="171" r="2.6" fill="#F2C14E" strokeWidth="1.5" />
      <path d="M132 156 Q136 150 142 152" fill="none" stroke="#3E9B5C" strokeWidth="2.5" />
    </g>
  );
}

function HandItem({ style, c, c2 }: { style: string; c: string; c2?: string }) {
  if (style === 'umbrella')
    return (
      <g>
        <path d="M144 166 L150 92" fill="none" strokeWidth="3" />
        <path d="M144 166 Q140 176 134 170" fill="none" strokeWidth="3" />
        <path d="M110 96 Q116 58 150 56 Q184 58 190 96 Q180 90 170 96 Q160 88 150 96 Q140 88 130 96 Q120 90 110 96 Z" fill={c} />
        <path d="M150 56 L150 96 M130 66 L130 96 M170 66 L170 96" fill="none" strokeWidth="1.6" opacity="0.6" />
      </g>
    );
  // 텀블러 (왼손)
  return (
    <g>
      <rect x="44" y="146" width="16" height="30" rx="5" fill={c} />
      <rect x="44" y="140" width="16" height="9" rx="3" fill={c2 ?? '#6B7280'} />
      <path d="M60 150 Q66 154 60 160" fill="none" strokeWidth="2" />
    </g>
  );
}
