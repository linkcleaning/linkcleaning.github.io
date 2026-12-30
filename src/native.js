// 휴대폰 앱에서만 쓰는 기능: 도착 알림, 티켓 저장, 화면 켜 두기, 뒤로 가기
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { LocalNotifications as LN } from '@capacitor/local-notifications';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { NativePurchases } from '@capgo/native-purchases';
import { KeepAwake } from '@capacitor-community/keep-awake';
const ID = 1; let last = '', q = Promise.resolve();
const quiet = p => p.catch(() => {});
async function arrive(at, title, body){
  await quiet(LN.cancel({ notifications: [{ id: ID }] }));
  if (!at || at < Date.now()) return;
  let p = await LN.checkPermissions(); if (p.display === 'prompt' || p.display === 'prompt-with-rationale') p = await LN.requestPermissions();
  if (p.display !== 'granted') return;
  if (Capacitor.getPlatform() === 'android') await quiet(LN.createChannel({ id: 'arrive', name: title, importance: 4, visibility: 1 }));
  if (last !== at+body) return; // 물어보는 동안 멈추거나 내린 경우
  await LN.schedule({ notifications: [{ id: ID, title, body, channelId: 'arrive', ...(Capacitor.getPlatform() === 'ios' && { sound: 'default' }), schedule: { at: new Date(at), allowWhileIdle: true } }] });
}
window.YaongApp = {
  flight(at, title, body){ const k = at ? at+body : ''; if (k === last) return; last = k; q = quiet(q.then(() => arrive(at, title, body))) },
  awake(on){ quiet(on ? KeepAwake.keepAwake() : KeepAwake.allowSleep()) },
  async save(blob, name){
    const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(blob) });
    const { uri } = await Filesystem.writeFile({ path: name, data, directory: Directory.Cache }); await Share.share({ files: [uri] });
  },
  back(fn){ App.addListener('backButton', () => { if (!fn()) App.minimizeApp() }) },
};

// ── 플러스(유료) 결제: 애플·구글 결제를 바로 씀 (다른 회사 서버 없음). 한 번 사면 계속 쓰는 상품 하나 ──
// 스토어에 상품을 등록하고 나면 true. 그 전에는 결제 화면만 보이고 '준비 중'으로 나옴
const SELL = { ios: true, android: false }, PLUS = 'com.linkclean.yaong.plus';
// 구매 기록 확인: true 샀음 / false 환불됨 / null 기록을 못 찾음(로그아웃·일시 오류일 수 있으니 잠그지 않음)
const good = p => !p.revocationDate && (p.purchaseState == null || p.purchaseState === '1');
const own = async () => {
  const { purchases } = await NativePurchases.getPurchases({ productType: 'inapp' }), mine = purchases.filter(p => p.productIdentifier === PLUS);
  return mine.some(good) ? true : mine.some(p => p.revocationDate) ? false : null;
};
window.YaongApp.store = {
  ready: !!SELL[Capacitor.getPlatform()],
  async init(onChange){ await NativePurchases.addListener('transactionUpdated', () => own().then(onChange, () => {})); onChange(await own()) },
  async offers(){ // [{kind:'life', price:'₩9,900'}]
    const { products } = await NativePurchases.getProducts({ productIdentifiers: [PLUS], productType: 'inapp' });
    return products.filter(p => p.identifier === PLUS).map(p => ({ kind: 'life', price: p.priceString, amount: p.price, cur: p.currencyCode, trial: 0 }));
  },
  async buy(){ // true: 샀음, false: 사용자가 취소
    try { const t = await NativePurchases.purchaseProduct({ productIdentifier: PLUS, productType: 'inapp' }); if (good(t)) return true; throw Error('Transaction pending') }
    catch (e) { if (/cancel/i.test(e?.message || '')) return false; if (await own().catch(() => null)) return true; throw e }
  },
  async restore(){ if (await own().catch(() => null)) return true; await NativePurchases.restorePurchases(); return !!(await own()) },
  platform: Capacitor.getPlatform(),
};
