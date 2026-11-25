/* 참고 사진에 번호(1, 2, 3)를 찍어서 카톡으로 보내기 · 저장하기 */
import type { DraftPhoto } from './draft';

async function numbered(p: DraftPhoto, n: number): Promise<File> {
  const bmp = await createImageBitmap(p.blob);
  const c = document.createElement('canvas');
  c.width = bmp.width; c.height = bmp.height;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(bmp, 0, 0);
  bmp.close();
  const r = Math.round(Math.max(28, c.width * 0.045));
  const x = r * 1.5, y = r * 1.5;
  ctx.fillStyle = 'rgba(44,34,30,.82)';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FAF7F2';
  ctx.font = `700 ${Math.round(r * 1.1)}px -apple-system, system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(n), x, y + r * 0.04);
  const blob: Blob = await new Promise((res) => c.toBlob((b) => res(b || p.blob), 'image/jpeg', 0.85));
  return new File([blob], `creamus-ref-${n}.jpg`, { type: 'image/jpeg' });
}

export async function photoFiles(photos: DraftPhoto[]) {
  const out: File[] = [];
  for (let i = 0; i < photos.length; i++) {
    try { out.push(await numbered(photos[i], i + 1)); } catch { out.push(new File([photos[i].blob], `creamus-ref-${i + 1}.jpg`, { type: 'image/jpeg' })); }
  }
  return out;
}

export function canShareFiles(files: File[]) {
  return typeof navigator.canShare === 'function' && navigator.canShare({ files });
}

export function downloadBlob(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
