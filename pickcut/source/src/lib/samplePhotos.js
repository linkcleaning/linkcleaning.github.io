// ═════════════════════════════════════════════════════════════
// samplePhotos.js — 체험용 샘플 사진 (천지연폭포에서 찍은 실제 사진 20장)
//
// 같은 자리에서 여러 장 찍은 사진이라, 앱이 하는 일을 한눈에 볼 수 있습니다.
//   · 비슷한 사진끼리 묶기 (혼자 찍은 사진 / 가족 사진)
//   · 묶음마다 가장 잘 나온 1장 고르기
//   · 지나가는 사람이 걸리거나 눈을 감은 컷 걸러내기
//
// 사진은 pickcut/samples/ 폴더에 있고, '샘플로 체험하기'를 누를 때만 내려받습니다.
// ═════════════════════════════════════════════════════════════

export const SAMPLE_COUNT = 20;
export const SAMPLE_PLACE = '천지연폭포';

// 카카오톡으로 받은 사진이라 촬영일 정보가 지워져 있음 → 사진을 받은 날로 고정(화면엔 '날짜 추정'으로 표시됨)
const SAMPLE_DATE = new Date(2026, 11, 28, 14, 0).getTime();

const sampleUrl = (i) => `./samples/cheonjiyeon-${String(i).padStart(2, '0')}.jpg`;

/** 샘플 사진을 내려받아 File 목록으로 → usePhotoLibrary().addFiles()에 그대로 넣으면 됨 */
export async function createSamplePhotos() {
  const files = [];
  for (let i = 1; i <= SAMPLE_COUNT; i++) {
    try {
      const res = await fetch(sampleUrl(i));
      if (!res.ok) continue;
      const blob = await res.blob();
      files.push(new File([blob], `천지연폭포_${String(i).padStart(2, '0')}.jpg`, { type: 'image/jpeg', lastModified: SAMPLE_DATE + i * 60000 }));
    } catch {
      /* 인터넷이 끊겨 못 받은 사진은 건너뜀 */
    }
  }
  return files;
}
