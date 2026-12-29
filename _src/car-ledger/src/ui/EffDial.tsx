import { fmt } from '../calc';

/** 연비 계기판 — 대표님이 고른 노란 자동차 계기판 사진(public/g). p 바늘 축, n0 사진 속 바늘 각도, a 눈금 0~10의 실제 각도 */
const DIAL: { p: number[]; n0: number; a: number[] } = {"p": [100.64, 101.07], "n0": -179.09, "a": [-179.1, -152.8, -126.5, -100.2, -73.4, -46.5, -19.9, 7.0, 33.2, 59.5, 85.7]};

const xy = (d: number, r: number) => {
  const t = (d * Math.PI) / 180;
  return `${(DIAL.p[0] + r * Math.sin(t)).toFixed(2)} ${(DIAL.p[1] - r * Math.cos(t)).toFixed(2)}`;
};

export function EffDial({ eff, official, unit }: { eff: number; official: number; unit: string }) {
  const top = Math.max(eff, official);
  const max = top <= 10 ? 10 : top <= 20 ? 20 : top <= 30 ? 30 : 50; // 10이 넘는 차는 눈금이 커짐
  const deg = (v: number) => {
    const t = Math.max(0, Math.min(10, (v / max) * 10));
    const i = Math.min(9, Math.floor(t));
    return DIAL.a[i] + (DIAL.a[i + 1] - DIAL.a[i]) * (t - i);
  };
  const label = eff ? `최근 실연비 ${fmt(eff, 1)} ${unit}${official ? `, 공인 연비 ${fmt(official, 1)}` : ''}` : '아직 연비 없음';
  return (
    <svg viewBox="0 0 200 200" className="effdial" role="img" aria-label={label}>
      <defs>
        <clipPath id="ed-clip"><circle cx="100" cy="100" r="99" /></clipPath>
      </defs>
      <g clipPath="url(#ed-clip)">
        <image href="./g/plan.webp" width="200" height="200" />
        {max > 10 && <text x="72" y="84" textAnchor="middle" fontSize="13" fontWeight="700" fill="#5a4a08">눈금×{max / 10}</text>}
        {official > 0 && <path d={`M${xy(deg(official), 91)}L${xy(deg(official), 72)}`} stroke="#d8480f" strokeWidth="6" strokeLinecap="round" />}
        <text x="139" y="140" textAnchor="middle" fontSize={eff >= 10 ? 22 : 27} fontWeight="800" fill="#fff">{eff ? fmt(eff, 1) : '-'}</text>
        <image href="./g/plan-n.webp" width="200" height="200" transform={`rotate(${(deg(eff) - DIAL.n0).toFixed(2)} ${DIAL.p[0]} ${DIAL.p[1]})`} />
      </g>
    </svg>
  );
}
