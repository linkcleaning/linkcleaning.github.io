// ═════════════════════════════════════════════════════════════
// SmartGallery — [핵심 화면 1] AI 스마트 갤러리
//
// 화면 구성(위 → 아래)
//   ① 헤더: 앱 이름 + 요약("32장 중 베스트 7장")
//   ② 탭: 베스트 / 전체 / 제외됨
//   ③ 사진 격자: 베스트 탭에서는 1위를 크게 보여줌
//   ④ 오른쪽 아래 둥근 + 버튼: 사진 추가
//   ⑤ 사진 탭 → 바텀 시트(편집 / 판정 바꾸기 / 삭제)
// ═════════════════════════════════════════════════════════════
import { useRef, useState } from 'react';
import ScrollTopButton from '../common/ScrollTopButton';
import PhotoCard from './PhotoCard';
import PhotoActionSheet from './PhotoActionSheet';
import SimilarGroups from './SimilarGroups';
import ExportSheet from './ExportSheet';
import WatermarkSheet from '../settings/WatermarkSheet';
import { dayKey, formatCapture } from '../../lib/exif';
import ConfirmButton from '../common/ConfirmButton';
import LibraryImportSheet from './LibraryImportSheet';
import { isNative } from '../../lib/nativeBridge';
import { createSamplePhotos, SAMPLE_COUNT, SAMPLE_PLACE } from '../../lib/samplePhotos';

// 탭 목록. 탭을 추가하려면 여기 한 줄 + usePhotoLibrary의 lists에 목록 추가
const TABS = [
  { key: 'best', label: '베스트' },
  { key: 'similar', label: '비슷한' },
  { key: 'all', label: '전체' },
  { key: 'rejected', label: '제외됨' },
];

export default function SmartGallery({ library, watermark, onOpenEditor }) {
  const {
    lists, photos, loaded, analyzingCount, addFiles, removePhoto, removeAll, overrideVerdict, keepOnlyInGroup, cleanupSimilar, removeRejected, addFromLibrary,
    notice, isFull, warnFull, maxPhotos,
  } = library;
  const [confirmClear, setConfirmClear] = useState(false); // '비우기' 두 번 눌러야 실행
  const [tab, setTab] = useState('best');
  const [selected, setSelected] = useState(null); // 바텀 시트에 띄울 사진
  const mainRef = useRef(null); // 사진 목록 스크롤 영역 (맨 위로 버튼용)
  const [sampleLoading, setSampleLoading] = useState(false); // 샘플 사진 받는 중
  const [exporting, setExporting] = useState(false);   // 내보내기 시트 열림
  const [wmOpen, setWmOpen] = useState(false);         // 로고 설정 시트 열림
  const fileInputRef = useRef(null);

  const current = lists[tab];

  // + 버튼: 꽉 찼으면 사진 선택 창을 열지 않고 안내만 띄움
  // 아이폰 앱 안에서는 '사진첩에서 기간으로 불러오기' 창을 먼저 띄움
  const [importOpen, setImportOpen] = useState(false);
  const openPicker = () => (isFull ? warnFull() : isNative ? setImportOpen(true) : fileInputRef.current?.click());
  const doneCount = photos.filter((p) => p.status === 'done').length;

  return (
    <div className="relative flex h-full flex-col">
      {/* ① 헤더 */}
      <header className="pt-safe px-4 pb-3">
        <div className="flex items-baseline justify-between">
          <h1 className="text-[26px] font-extrabold tracking-tight">
            픽컷<span className="text-mark">.</span>
          </h1>
          <div className="flex items-center gap-2">
          {photos.length > 0 && (
            <div className="flex items-center gap-2">
              {/* 현재 장수 / 최대 장수. 꽉 차면 경고 색으로 */}
              <span className={`font-mono text-sm tabular-nums ${isFull ? 'text-warn' : 'text-white/50'}`}>
                {photos.length} / {maxPhotos}
              </span>
              {/* 전체 비우기: 실수 방지를 위해 한 번 더 눌러야 실행.
                  3초 안에 다시 안 누르면 원래대로 돌아감 */}
              <button
                onClick={() => {
                  if (confirmClear) {
                    removeAll();
                    setConfirmClear(false);
                  } else {
                    setConfirmClear(true);
                    setTimeout(() => setConfirmClear(false), 3000);
                  }
                }}
                disabled={analyzingCount > 0}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition disabled:opacity-30
                  ${confirmClear ? 'bg-warn text-ink' : 'border border-line text-white/70'}`}
              >
                {confirmClear ? '한 번 더 누르면 전부 삭제' : '비우기'}
              </button>
            </div>
          )}
            {/* 로고 설정: 켜져 있으면 빨간 점 표시 */}
            <button
              onClick={() => setWmOpen(true)}
              className="relative rounded-full border border-line px-3 py-1 text-xs font-semibold text-white/70 active:bg-white/10"
              aria-label={`로고 설정 (${watermark.active ? '켜짐' : '꺼짐'})`}
            >
              로고
              {watermark.active && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-mark" />}
            </button>
          </div>
        </div>
        <p className="mt-1 text-sm text-white/60">
          {photos.length === 0
            ? '사진을 올리면 AI가 베스트 컷만 골라드려요'
            : analyzingCount > 0
              ? `${photos.length}장 분석 중… (${doneCount}/${photos.length})`
              : `${photos.length}장 중 베스트 ${lists.best.length}장 · 제외 ${lists.rejected.length}장`}
          {/* 정리하면 줄일 수 있는 장수 안내 → 누르면 비슷한 탭으로 */}
          {analyzingCount === 0 && lists.similarExtra > 0 && tab !== 'similar' && (
            <button onClick={() => setTab('similar')} className="ml-1.5 font-semibold text-mark underline underline-offset-2">
              비슷한 {lists.similarExtra}장 정리 가능
            </button>
          )}
        </p>
        {/* 분석 진행 막대 */}
        {analyzingCount > 0 && (
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-mark transition-all"
              style={{ width: `${(doneCount / photos.length) * 100}%` }}
            />
          </div>
        )}
      </header>

      {/* ② 탭 (세그먼트 컨트롤) */}
      <nav className="px-4">
        <div className="grid grid-cols-4 rounded-full bg-panel p-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`rounded-full py-2 text-[13px] font-semibold transition
                ${tab === t.key ? 'bg-white text-ink' : 'text-white/60'}`}
            >
              {t.label}
              <span className="ml-1 text-xs opacity-60">{lists[t.key].length}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* ③ 사진 격자 (이 영역만 스크롤) */}
      <main ref={mainRef} className="flex-1 overflow-y-auto px-4 pb-28 pt-4">
        {!loaded ? (
          <p className="py-16 text-center text-sm text-white/50">저장된 사진 불러오는 중…</p>
        ) : photos.length === 0 ? (
          <EmptyState
            onPick={openPicker}
            maxPhotos={maxPhotos}
            onSample={async () => {
              setSampleLoading(true);
              const files = await createSamplePhotos();
              setSampleLoading(false);
              addFiles(files);
            }}
            sampleLoading={sampleLoading}
          />
        ) : tab === 'similar' ? (
          <SimilarGroups
            groups={lists.similar}
            onKeepOnly={keepOnlyInGroup}
            onCleanupAll={cleanupSimilar}
            disabled={analyzingCount > 0}
          />
        ) : current.length === 0 ? (
          <p className="py-16 text-center text-sm text-white/50">
            {tab === 'best' && analyzingCount > 0 ? '분석이 끝나면 베스트 컷이 여기 모여요' : '해당하는 사진이 없어요'}
          </p>
        ) : (
          <>
          {/* 제외됨 탭: 한 번에 지우기 */}
          {tab === 'rejected' && (
            <div className="mb-3 grid gap-1.5">
              {isNative ? (
                <>
                  <ConfirmButton
                    direct
                    disabled={analyzingCount > 0}
                    label={`제외된 사진 ${lists.rejected.length}장 사진첩에서 삭제`}
                    onConfirm={() => removeRejected({ fromLibrary: true })}
                    className="!border-0 !bg-warn !text-ink"
                  />
                  <p className="text-xs text-white/50">누르면 아이폰이 한 번 더 물어봐요 · 최근 삭제된 항목에 30일 보관</p>
                </>
              ) : (
                <>
                  <ConfirmButton
                    disabled={analyzingCount > 0}
                    label={`제외된 사진 ${lists.rejected.length}장 지우기`}
                    confirmLabel="한 번 더 누르면 지워요"
                    onConfirm={() => removeRejected({ fromLibrary: false })}
                  />
                  <p className="text-xs text-white/50">앱에서만 지워지고 폰 갤러리 원본은 그대로예요</p>
                </>
              )}
            </div>
          )}
          {/* 베스트 탭: 한꺼번에 내보내기 */}
          {tab === 'best' && (
            <button
              onClick={() => setExporting(true)}
              disabled={analyzingCount > 0}
              className="mb-3 flex w-full items-center justify-between rounded-2xl bg-mark px-4 py-3 font-bold text-ink active:opacity-80 disabled:opacity-40"
            >
              <span>베스트 {lists.best.length}장 한꺼번에 저장</span>
              <span className="text-xs font-semibold opacity-70">
                {analyzingCount > 0 ? '분석 끝나면 가능' : watermark.active ? '로고 포함 ›' : '›'}
              </span>
            </button>
          )}
          {tab === 'all' ? (
            // 전체 탭: 촬영 날짜별로 묶어서 표시
            <div className="grid gap-5">
              {groupByDay(current).map(({ key, label, items }) => (
                <section key={key}>
                  <h2 className="mb-2 flex items-baseline justify-between text-sm font-semibold">
                    {label}
                    <span className="font-mono text-xs font-normal text-white/45">{items.length}장</span>
                  </h2>
                  <div className="grid grid-cols-2 gap-2">
                    {items.map((photo) => (
                      <PhotoCard key={photo.id} photo={photo} onTap={setSelected} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
          <div className="grid grid-cols-2 gap-2">
            {current.map((photo, i) => (
              <PhotoCard
                key={photo.id}
                photo={photo}
                large={tab === 'best' && i === 0} // 베스트 1위는 크게
                onTap={setSelected}
              />
            ))}
          </div>
          )}
          </>
        )}
      </main>

      {/* ④ 사진 추가 버튼 (엄지가 닿는 오른쪽 아래) */}
      <button
        onClick={openPicker}
        className={`absolute bottom-[calc(env(safe-area-inset-bottom)+20px)] right-5 z-30 grid h-14 w-14 place-items-center rounded-full text-3xl font-light shadow-lg active:scale-95
          ${isFull ? 'bg-white/15 text-white/40' : 'bg-mark text-ink shadow-mark/20'}`}
        aria-label={isFull ? `최대 ${maxPhotos}장, 더 추가할 수 없음` : '사진 추가'}
      >
        +
      </button>

      {/* ⑤ 맨 위로 버튼: 목록을 조금만 내려도 왼쪽 아래에 나타남 */}
      <ScrollTopButton targetRef={mainRef} />

      {/* 한도 초과 안내 (4초 뒤 자동으로 사라짐) */}
      {notice && (
        <div
          role="alert"
          className="absolute inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+92px)] z-30 rounded-2xl border border-warn/40 bg-panel px-4 py-3 text-sm leading-relaxed text-white shadow-xl"
        >
          <span className="mr-1.5 font-bold text-warn">!</span>
          {notice}
        </div>
      )}

      {/* 숨겨진 파일 선택 창. multiple = 여러 장 한 번에 선택 */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = ''; // 같은 사진을 다시 고를 수 있게 초기화
        }}
      />

      {/* ⑤ 바텀 시트 */}
      <PhotoActionSheet
        photo={selected}
        onClose={() => setSelected(null)}
        onEdit={(p) => {
          setSelected(null);
          onOpenEditor(p);
        }}
        onOverride={(id, verdict) => {
          overrideVerdict(id, verdict);
          setSelected(null);
        }}
        onRemove={async (id, opts) => {
          if (await removePhoto(id, opts)) setSelected(null);
        }}
      />

      {exporting && (
        <ExportSheet
          photos={lists.best}
          watermark={watermark}
          onOpenWatermark={() => setWmOpen(true)}
          onClose={() => setExporting(false)}
        />
      )}

      {/* 아이폰 앱: 사진첩에서 기간으로 불러오기 */}
      {importOpen && (
        <LibraryImportSheet
          remaining={maxPhotos - photos.length}
          onImport={addFromLibrary}
          onPickFiles={() => {
            setImportOpen(false);
            fileInputRef.current?.click();
          }}
          onClose={() => setImportOpen(false)}
        />
      )}

      {/* 로고 설정 (내보내기 시트 위에 겹쳐 열릴 수 있음) */}
      {wmOpen && (
        <WatermarkSheet
          watermark={watermark}
          previewUrl={lists.best[0]?.url ?? photos[0]?.url}
          onClose={() => setWmOpen(false)}
        />
      )}
    </div>
  );
}

/**
 * 촬영 날짜별로 묶기 (이미 촬영 순서로 정렬된 목록을 받음)
 * 날짜를 모르는 사진은 맨 끝 '날짜 정보 없음'에 모음
 */
function groupByDay(list) {
  const groups = [];
  const unknown = [];
  for (const p of list) {
    if (!p.captured) {
      unknown.push(p);
      continue;
    }
    const key = dayKey(p.captured.exif);
    const last = groups[groups.length - 1];
    if (last?.key === key) last.items.push(p);
    else groups.push({ key, label: formatCapture(p.captured.exif).slice(0, 15), items: [p] });
  }
  if (unknown.length) groups.push({ key: 'unknown', label: '날짜 정보 없음', items: unknown });
  // 사진 정보에 날짜가 없어 파일 시각으로 추정한 묶음은 표시해 둠
  groups.forEach((g) => {
    if (g.key !== 'unknown' && g.items.every((p) => p.captured?.source === 'file')) g.label += ' · 날짜 추정';
  });
  return groups;
}

/** 사진이 하나도 없을 때 보여주는 안내 화면 */
function EmptyState({ onPick, onSample, sampleLoading, maxPhotos }) {
  return (
    <div className="flex flex-col items-center py-14 text-center">
      <div className="mb-5 grid h-24 w-24 place-items-center rounded-3xl border border-line bg-panel text-4xl">
        <span className="font-mono text-base text-mark">36 EXP</span>
      </div>
      <p className="text-lg font-bold">{isNative ? '사진첩에서 기간만 고르세요' : '여행 사진, 연사 사진 몽땅 올려보세요'}</p>
      <p className="mt-2 text-sm leading-relaxed text-white/60">
        흔들린 사진, 너무 어둡거나 밝은 사진은 빼고
        <br />
        비슷한 연사 중 가장 잘 나온 1장만 남겨드려요.
        <br />
        <span className="text-white/40">
          한 번에 최대 {maxPhotos}장 · 사진은 폰 밖으로 나가지 않아요.
        </span>
      </p>
      <button onClick={onPick} className="mt-6 rounded-full bg-mark px-6 py-3 font-bold text-ink active:opacity-80">
        {isNative ? '사진첩에서 불러오기' : '사진 고르기'}
      </button>
      {/* 체험용: 천지연폭포에서 같은 자리로 여러 장 찍은 실제 사진으로 체험 */}
      {!isNative && (
        <button onClick={onSample} disabled={sampleLoading} className="mt-3 text-sm text-white/60 underline underline-offset-4 disabled:no-underline">
          {sampleLoading ? '샘플 사진 받는 중…' : `샘플 사진 ${SAMPLE_COUNT}장(${SAMPLE_PLACE})으로 체험하기`}
        </button>
      )}
    </div>
  );
}
