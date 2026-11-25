import { useRef, useState } from 'react';
import { compressImage, formatBytes, uid } from '../lib/image';
import type { DraftPhoto } from '../lib/draft';
import { useToast } from '../lib/toast';
import { SHOP } from '../config';

type Props = { photos: DraftPhoto[]; onChange: (p: DraftPhoto[]) => void };

export default function PhotoUploader({ photos, onChange }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [drag, setDrag] = useState(false);
  const toast = useToast();
  const left = SHOP.maxPhotos - photos.length;

  async function add(files: FileList | File[]) {
    const list = Array.from(files).filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name));
    if (!list.length) return;
    if (list.length > left) toast(`사진은 최대 ${SHOP.maxPhotos}장까지 올릴 수 있어요`);
    const pick = list.slice(0, Math.max(0, left));
    setBusy(pick.length);
    const out: DraftPhoto[] = [];
    for (const f of pick) {
      try {
        const c = await compressImage(f, 1080, 0.8);
        out.push({ id: uid(), url: URL.createObjectURL(c.blob), blob: c.blob, memo: '', width: c.width, height: c.height, bytes: c.blob.size, originalBytes: f.size });
      } catch {
        toast('읽을 수 없는 사진이 있어요. 다른 사진으로 시도해 주세요');
      }
      setBusy((n) => n - 1);
    }
    onChange([...photos, ...out]);
    if (out.length) {
      const saved = out.reduce((a, p) => a + p.originalBytes, 0), now = out.reduce((a, p) => a + p.bytes, 0);
      toast(`${out.length}장 올렸어요 · ${formatBytes(saved)} → ${formatBytes(now)}`);
    }
  }

  const remove = (id: string) => {
    const p = photos.find((x) => x.id === id);
    if (p) URL.revokeObjectURL(p.url);
    onChange(photos.filter((x) => x.id !== id));
  };
  const memo = (id: string, v: string) => onChange(photos.map((p) => (p.id === id ? { ...p, memo: v } : p)));

  return (
    <div>
      {left > 0 && (
        <div
          onClick={() => input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}
          role="button"
          tabIndex={0}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-[20px] border-2 border-dashed px-4 py-7 text-center transition ${drag ? 'border-mocha bg-[#FBF3EF]' : 'border-rose/50 bg-[#FDFAF7]'}`}
        >
          <div className="grid h-14 w-14 place-items-center rounded-full bg-blush text-[26px]">📷</div>
          <div className="mt-3 text-[16px] font-bold">앨범에서 사진 고르기</div>
          <div className="mt-1 text-[13px] leading-relaxed text-mute">원하는 디자인 · 손그림 도안 · 기념일 사진<br />최대 {SHOP.maxPhotos}장 (지금 {left}장 더 가능)</div>
          {busy > 0 && <div className="mt-3 animate-pulse text-[13px] font-semibold text-mocha">사진을 가볍게 줄이는 중… ({busy})</div>}
        </div>
      )}
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { if (e.target.files) add(e.target.files); e.target.value = ''; }} />

      {photos.length > 0 && (
        <div className="mt-3 space-y-3">
          {photos.map((p, i) => (
            <div key={p.id} className="rise flex gap-3 rounded-[18px] border border-line bg-white p-2.5">
              <div className="relative h-[92px] w-[92px] shrink-0 overflow-hidden rounded-[14px] bg-blush">
                <img src={p.url} alt={`참고 사진 ${i + 1}`} className="h-full w-full object-cover" />
                <span className="absolute left-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-ink/80 text-[12px] font-bold text-white">{i + 1}</span>
                <button type="button" onClick={() => remove(p.id)} aria-label={`${i + 1}번 사진 삭제`}
                  className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-white/95 text-[15px] font-bold text-ink shadow">✕</button>
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="mb-1.5 text-[12px] font-medium text-mute">{i + 1}번 사진 · {formatBytes(p.bytes)}</div>
                <textarea
                  value={p.memo}
                  maxLength={80}
                  onChange={(e) => memo(p.id, e.target.value)}
                  placeholder={i === 0 ? '예) 테두리 크림을 이렇게 짜 주세요' : i === 1 ? '예) 이 사진 색감으로 해 주세요' : '이 사진에서 원하는 부분을 적어 주세요'}
                  className="field min-h-0 flex-1 resize-none px-3 py-2 text-[14px]"
                  rows={2}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
