// 휴대폰 앱에서만 쓰는 기능: 도착 알림, 티켓 저장, 화면 켜 두기, 뒤로 가기
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { LocalNotifications as LN } from '@capacitor/local-notifications';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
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
