import { useState } from 'react';
import { SHOP } from '../config';
import { copyText, longDate, won } from '../lib/format';
import { canShareFiles, downloadBlob, photoFiles } from '../lib/share';
import { getCat, getSize, total, type Draft } from '../lib/draft';
import { useToast } from '../lib/toast';

type Props = { d: Draft; orderId: string; text: string; onNew: () => void };

export default function StepDone({ d, orderId, text, onNew }: Props) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);
  const c = getCat(d)!, s = getSize(d)!;

  async function copyAndGo() {
    const ok = await copyText(text);
    setCopied(ok);
    toast(ok ? '주문서를 복사했어요. 채팅방에 붙여넣기 해 주세요' : '아래 주문서를 길게 눌러 복사해 주세요');
    if (ok && SHOP.kakaoChatUrl) setTimeout(() => { window.location.href = SHOP.kakaoChatUrl; }, 650);
  }

  async function sharePhotos() {
    const files = await photoFiles(d.photos);
    if (canShareFiles(files)) {
      try {
        await navigator.share({ files, title: `크림어스 참고사진 ${orderId}` });
        setSent(true);
        return;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
      }
    }
    files.forEach((f) => downloadBlob(f, f.name));
    setSent(true);
    toast('사진을 저장했어요. 채팅방에서 앨범으로 보내 주세요');
  }

  return (
    <div className="space-y-4 pb-10">
      <div className="card rise overflow-hidden">
        <div className="bg-[linear-gradient(160deg,#F3E6E0,#FAF7F2_70%)] px-5 pb-5 pt-7 text-center">
          <div className="pop mx-auto grid h-16 w-16 place-items-center rounded-full bg-white text-[30px] shadow-soft">🎂</div>
          <div className="eyebrow mt-3">Merci beaucoup</div>
          <h2 className="h-serif mt-1 text-[23px] leading-snug">주문서가 준비됐어요</h2>
          <p className="mt-1.5 text-[13.5px] text-mute">아직 접수 전이에요. 아래 순서대로 카톡으로 보내 주시면 접수돼요.</p>
          <div className="tnum mt-4 inline-block rounded-full border border-line bg-white px-4 py-1.5 text-[13px] font-bold tracking-wider">No. {orderId}</div>
        </div>
        <dl className="grid grid-cols-[84px_1fr] gap-y-2.5 px-5 py-5 text-[14.5px]">
          <dt className="text-mute">픽업</dt><dd className="font-semibold">{longDate(d.pickupDate)} {d.pickupTime}</dd>
          <dt className="text-mute">케이크</dt><dd className="font-semibold">{c.name} {s.name}</dd>
          {d.lettering.trim() && <><dt className="text-mute">레터링</dt><dd className="font-semibold">“{d.lettering.trim()}”</dd></>}
          {d.shopPicks.length > 0 && <><dt className="text-mute">고른 디자인</dt><dd className="font-semibold">{d.shopPicks.join(', ')}</dd></>}
          {d.colors.length > 0 && <><dt className="text-mute">색감</dt><dd className="font-semibold">{d.colors.join(' · ')}</dd></>}
          <dt className="text-mute">내 사진</dt><dd className="font-semibold">{d.photos.length ? `${d.photos.length}장` : '없음'}</dd>
          <dt className="text-mute">예상 금액</dt><dd className="tnum text-[18px] font-extrabold">{won(total(d))}원~</dd>
        </dl>
      </div>

      <div className="card rise p-5">
        <div className="flex items-start gap-3">
          <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[13px] font-bold ${copied ? 'bg-mocha text-white' : 'bg-blush'}`}>{copied ? '✓' : '1'}</span>
          <div className="flex-1">
            <div className="text-[16px] font-bold">주문서 복사하고 채팅방 열기</div>
            <p className="mt-0.5 text-[13px] text-mute">채팅방이 열리면 입력창을 길게 눌러 <b className="text-ink">붙여넣기</b> → 전송</p>
          </div>
        </div>
        <button type="button" onClick={copyAndGo} className="btn btn-kakao mt-3.5">💬 복사하고 카톡 채팅방 열기</button>

        {d.photos.length > 0 && (
          <>
            <div className="mt-5 flex items-start gap-3 border-t border-line pt-5">
              <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[13px] font-bold ${sent ? 'bg-mocha text-white' : 'bg-blush'}`}>{sent ? '✓' : '2'}</span>
              <div className="flex-1">
                <div className="text-[16px] font-bold">참고 사진 {d.photos.length}장 보내기</div>
                <p className="mt-0.5 text-[13px] text-mute">사진에 번호(1·2·3)가 찍혀 있어 메모와 바로 맞춰 볼 수 있어요. 공유 화면에서 <b className="text-ink">카카오톡 → 크림어스</b>를 골라 주세요.</p>
              </div>
            </div>
            <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar">
              {d.photos.map((p, i) => (
                <div key={p.id} className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl">
                  <img src={p.url} alt="" className="h-full w-full object-cover" />
                  <span className="absolute left-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-ink/80 text-[11px] font-bold text-white">{i + 1}</span>
                </div>
              ))}
            </div>
            <button type="button" onClick={sharePhotos} className="btn btn-soft mt-3.5">📷 사진 카톡으로 보내기</button>
          </>
        )}
      </div>

      <details className="card rise group p-5">
        <summary className="cursor-pointer list-none text-[15px] font-bold">보내질 주문서 미리보기 <span className="float-right text-mute group-open:rotate-180">⌄</span></summary>
        <pre className="mt-3 whitespace-pre-wrap break-keep rounded-2xl bg-cream p-4 font-sans text-[13.5px] leading-relaxed">{text}</pre>
      </details>

      <div className="px-2 text-center text-[12.5px] leading-relaxed text-mute">
        카톡이 안 열리면 카카오톡에서 <b className="text-ink">‘크림어스’</b> 채널을 검색해 주세요.<br />
        문의 <a href={`tel:${SHOP.phone}`} className="tnum font-semibold text-mocha underline">{SHOP.phone}</a>
      </div>
      <button type="button" onClick={onNew} className="mx-auto block text-[13.5px] font-semibold text-mute underline underline-offset-4">새 주문서 쓰기</button>
    </div>
  );
}
