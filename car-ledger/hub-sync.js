/* ⛽ 스마트차계부 → 비서실 허브 (총무부 경리과, 11/23)
   주유·기타 비용의 날짜·금액만 비공개 허브로 보내 '오늘 장부'와 저녁 보고에서 기름값을 자동으로 씀. 위치·주행거리는 보내지 않음. */
(function () {
  var HUB = 'https://linkclean-promo.han0829.workers.dev/api/hub/car', last = '';
  function arr(k) { try { return JSON.parse(localStorage.getItem(k) || '[]') || []; } catch (e) { return []; } }
  function send() {
    var cars = {}; arr('smart_car_vehicles').forEach(function (v) { cars[v.id] = v.name || v.nickname || v.model || '차'; });
    var fuel = arr('smart_car_fuel_logs').map(function (f) { return { date: String(f.date || '').slice(0, 10), price: +f.totalPrice || 0, car: cars[f.vehicleId] || '' }; }).filter(function (f) { return f.date && f.price; });
    var other = arr('smart_car_other_expense_logs').concat(arr('smart_car_maintenance_logs')).map(function (o) { return { date: String(o.date || '').slice(0, 10), price: +(o.amount || o.totalPrice || o.cost || o.price) || 0, what: String(o.category || o.item || o.title || o.type || '').slice(0, 30), car: cars[o.vehicleId] || '' }; }).filter(function (o) { return o.date && o.price; });
    if (!fuel.length && !other.length) return; // 빈 앱(새로 설치 직후 등)이 허브의 기존 장부를 빈 값으로 덮어쓰지 않게
    var body = JSON.stringify({ data: { fuel: fuel.slice(-800), other: other.slice(-400) } });
    if (body === last) return; last = body;
    fetch(HUB, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body }).catch(function () { last = ''; });
  }
  setTimeout(send, 3000); setInterval(send, 60000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') send(); });
})();
