/** 주유 버튼 소리 — 내 녹음 > 대표님이 고른 기본 소리(v48) > 아이폰 기본 음성 순서 */
const BUNDLED = './sound/bap.m4a';
let pre: HTMLAudioElement | null = null;
const K_ON = 'scl-sound';
const K_REC = 'scl-voice-rec';

const get = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const set = (k: string, v: string | null) => {
  try {
    if (v == null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {
    /* 저장 공간 부족 등은 무시 */
  }
};

export const soundOn = () => get(K_ON) !== 'off';
export const setSoundOn = (on: boolean) => set(K_ON, on ? 'on' : 'off');
export const hasRecording = () => Boolean(get(K_REC));
export const clearRecording = () => set(K_REC, null);
export const saveRecording = (dataUrl: string) => set(K_REC, dataUrl);

/** 기본 소리 파일을 미리 불러 두어 누르자마자 나오게 */
export function prefetchVoice() {
  try {
    if (!pre) {
      pre = new Audio(BUNDLED);
      pre.preload = 'auto';
      pre.load();
    }
  } catch {
    /* 무시 */
  }
  return Promise.resolve();
}

function speakFallback() {
  try {
    const u = new SpeechSynthesisUtterance('밥 주세요!');
    u.lang = 'ko-KR';
    u.pitch = 1.9;
    u.rate = 1.1;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch {
    /* 무시 */
  }
}

/** 주유 버튼 소리 (force: 설정에서 들어보기) */
export function playBap(force = false) {
  if (!force && !soundOn()) return;
  const rec = get(K_REC);
  const a = rec ? new Audio(rec) : pre && pre.readyState >= 2 ? pre : new Audio(BUNDLED);
  try {
    a.currentTime = 0;
  } catch {
    /* 무시 */
  }
  a.play().catch(() => speakFallback());
}

/** 녹음 (최대 3초). stop()을 부르면 먼저 끝남 */
export async function record(onDone: (ok: boolean) => void) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const type = ['audio/mp4', 'audio/webm', 'audio/aac'].find((t) => (window.MediaRecorder as unknown as { isTypeSupported?: (t: string) => boolean })?.isTypeSupported?.(t));
  const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.onstop = () => {
    stream.getTracks().forEach((t) => t.stop());
    const blob = new Blob(chunks, { type: rec.mimeType || type || 'audio/mp4' });
    if (!blob.size) return onDone(false);
    const fr = new FileReader();
    fr.onload = () => {
      saveRecording(String(fr.result));
      onDone(true);
    };
    fr.onerror = () => onDone(false);
    fr.readAsDataURL(blob);
  };
  rec.start();
  const t = setTimeout(() => rec.state !== 'inactive' && rec.stop(), 3000);
  return () => {
    clearTimeout(t);
    if (rec.state !== 'inactive') rec.stop();
  };
}
