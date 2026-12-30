// 휴대폰 앱에서만 쓰는 기능: 도착 알림, 티켓 저장, 화면 켜 두기, 뒤로 가기
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { LocalNotifications as LN } from '@capacitor/local-notifications';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Purchases } from '@revenuecat/purchases-capacitor';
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

// ── 플러스(유료) 결제: RevenueCat. 공개 키를 넣기 전에는 결제 화면만 보이고 '준비 중'으로 나옴 ──
const RC_KEY = { ios: '', android: '' }; // RevenueCat 공개 키 (appl_… / goog_…). 비밀 키가 아님
const ENT = 'plus'; // RevenueCat 권한 이름
const hasPlus = ci => !!ci?.entitlements?.active?.[ENT];
let rcOn = null; const KIND = { MONTHLY:'month', ANNUAL:'year', LIFETIME:'life' };
async function rc(){
  if (rcOn) return rcOn; const key = RC_KEY[Capacitor.getPlatform()];
  if (!key) throw new Error('nokey');
  return rcOn = Purchases.configure({ apiKey: key }).catch(e => { rcOn = null; throw e });
}
window.YaongApp.store = {
  ready: !!RC_KEY[Capacitor.getPlatform()],
  async init(onChange){ // 켤 때 한 번: 지금 플러스인지 알려 주고, 바뀌면 다시 알려 줌
    await rc(); Purchases.addCustomerInfoUpdateListener(ci => onChange(hasPlus(ci)));
    const { customerInfo } = await Purchases.getCustomerInfo(); onChange(hasPlus(customerInfo));
  },
  async offers(){ // [{kind:'month'|'year'|'life', price:'₩2,200', trial:7}]
    await rc(); const o = (await Purchases.getOfferings()).current;
    return (o?.availablePackages || []).filter(p => KIND[p.packageType]).map(p => ({ kind: KIND[p.packageType], id: p.identifier, price: p.product.priceString, amount: p.product.price, cur: p.product.currencyCode, trial: p.product.introPrice?.price === 0 ? p.product.introPrice.periodNumberOfUnits * ({DAY:1, WEEK:7, MONTH:30}[p.product.introPrice.periodUnit] || 1) : 0 }));
  },
  async buy(kind){ // true: 샀음, false: 사용자가 취소
    await rc(); const o = (await Purchases.getOfferings()).current, p = o?.availablePackages.find(p => KIND[p.packageType] === kind);
    if (!p) throw new Error('nopkg');
    try { const { customerInfo } = await Purchases.purchasePackage({ aPackage: p }); return hasPlus(customerInfo) }
    catch (e) { if (e?.code === '1' || e?.userCancelled) return false; throw e }
  },
  async restore(){ await rc(); const { customerInfo } = await Purchases.restorePurchases(); return hasPlus(customerInfo) },
  platform: Capacitor.getPlatform(),
};
