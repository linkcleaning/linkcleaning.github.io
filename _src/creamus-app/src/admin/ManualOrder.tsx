import { useState } from 'react';
import { formatPhone, timeSlots, validPhone } from '../lib/format';
import { SHOP } from '../config';
import { storage } from '../services/storageService';
import { useToast } from '../lib/toast';
import PhotoUploader from '../components/PhotoUploader';
import type { DraftPhoto } from '../lib/draft';
import type { Order } from '../types';

/* 카톡으로 받은 주문을 사장님이 직접 등록 — 손님이 카톡으로 보낸 사진도 함께 붙여 둘 수 있어요 */
export default function ManualOrder({ onDone }: { onDone: () => void }) {
  const toast = useToast();
  const [f, setF] = useState({ name: '', phone: '', date: '', time: '14:00', cake: '', lettering: '', text: '' });
  const [photos, setPhotos] = useState<DraftPhoto[]>([]);
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));

  /* 붙여넣은 카톡 주문서에서 성함·연락처·날짜를 대충 찾아 채워요 */
  function sniff(text: string) {
    const p: Partial<typeof f> = { text };
    const phone = text.match(/0\d{1,2}[\s.-]?\d{3,4}[\s.-]?\d{4}/);
    if (phone && !f.phone) p.phone = formatPhone(phone[0]);
    const nm = text.match(/성함[^\n]*?[:：]?\s*([가-힣]{2,4})/);
    if (nm && !f.name) p.name = nm[1];
    const dt = text.match(/(\d{1,2})\s*[/월.]\s*(\d{1,2})/);
    if (dt && !f.date) {
      const now = new Date();
      let y = now.getFullYear();
      const m = Number(dt[1]), d = Number(dt[2]);
      if (m < now.getMonth() + 1 - 1) y += 1;
      if (m >= 1 && m <= 12 && d >= 1 && d <= 31) p.date = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
    const tm = text.match(/(\d{1,2}):(\d{2})/);
    if (tm) p.time = `${tm[1].padStart(2, '0')}:${tm[2]}`;
    set(p);
  }

  async function save() {
    if (!f.name.trim()) return toast('성함을 적어 주세요');
    if (!f.date) return toast('픽업 날짜를 골라 주세요');
    if (f.phone && !validPhone(f.phone)) return toast('연락처를 확인해 주세요');
    const [y, m, d] = f.date.split('-').map(Number);
    const id = await storage.nextOrderId(new Date(y, m - 1, d));
    for (const p of photos) await storage.putPhoto(p.id, p.blob);
    const o: Order = {
      id, createdAt: Date.now(), status: '입금대기', categoryId: 'manual', categoryName: f.cake.trim() || '카톡 주문', sizeName: '',
      flavor: null, chocoSheet: false, designs: [], designNote: '', lettering: f.lettering.trim(), letterPos: '케이크 위', extras: [],
      photos: photos.map((p) => ({ id: p.id, memo: p.memo, width: p.width, height: p.height, bytes: p.bytes })),
      pickupDate: f.date, pickupTime: f.time, name: f.name.trim(), phone: f.phone, request: '', total: 0, summaryText: f.text.trim(), source: '카톡'
    };
    await storage.saveOrder(o);
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    toast(`${o.name}님 주문을 등록했어요`);
    onDone();
  }

  return (
    <div className="space-y-4">
      <section className="card p-5">
        <h2 className="h-serif text-[19px]">카톡 주문서 붙여넣기</h2>
        <p className="mt-1 text-[13px] text-mute">손님이 보낸 주문서를 길게 눌러 복사 → 아래에 붙여넣으면 이름·연락처·날짜를 찾아 채워요.</p>
        <textarea className="field mt-3 resize-none text-[14px]" rows={6} value={f.text} onChange={(e) => sniff(e.target.value)} placeholder="✔️성함/연락처 …" />
      </section>
      <section className="card p-5">
        <label className="label">성함</label>
        <input className="field" value={f.name} onChange={(e) => set({ name: e.target.value })} />
        <label className="label">연락처</label>
        <input className="field tnum" inputMode="tel" value={f.phone} onChange={(e) => set({ phone: formatPhone(e.target.value) })} placeholder="010-0000-0000" />
        <div className="grid grid-cols-2 gap-2">
          <div><label className="label">픽업 날짜</label><input type="date" className="field" value={f.date} onChange={(e) => set({ date: e.target.value })} /></div>
          <div><label className="label">시간</label>
            <select className="field" value={f.time} onChange={(e) => set({ time: e.target.value })}>
              {timeSlots('10:00', '21:00', SHOP.pickupStepMin).map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
        </div>
        <label className="label">케이크 (짧게)</label>
        <input className="field" value={f.cake} onChange={(e) => set({ cake: e.target.value })} placeholder="예) 생화 1호 쿠앤크" />
        <label className="label">레터링</label>
        <input className="field" value={f.lettering} onChange={(e) => set({ lettering: e.target.value })} />
      </section>
      <section className="card p-5">
        <h2 className="text-[15px] font-bold">손님이 보낸 참고 사진</h2>
        <p className="mb-3 mt-1 text-[13px] text-mute">카톡 사진을 앨범에 저장한 뒤 여기 올려 두면 작업대에서 크게 볼 수 있어요.</p>
        <PhotoUploader photos={photos} onChange={setPhotos} />
      </section>
      <button type="button" onClick={save} className="btn btn-primary">주문 등록하기</button>
    </div>
  );
}
