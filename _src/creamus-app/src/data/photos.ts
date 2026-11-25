/* 크림어스 실제 케이크 사진 (카카오맵 매장 사진 · 카톡 채널 소식)
   카카오 사진 서버는 다른 사이트에서 부를 때 referrer를 빼야 보여서 <Photo>에서 no-referrer로 불러요. */
const store = (id: string, w = 800) => `https://img1.kakaocdn.net/cthumb/local/R${w}x0.q82/?fname=http%3A%2F%2Ft1.kakaocdn.net%2Fmystore%2F${id}`;
const post = (path: string) => `https://k.kakaocdn.net/dn/${path}/img_l.jpg`;
const local = (name: string) => `${import.meta.env.BASE_URL}img/${name}`;

export const P = {
  pinkRoseDrizzle: store('84101D721F934E49B7E151339B495FBF'),
  roseStand: store('97BACFFF42C54DE9B0D8CB69FC5B35F5'),
  blueWhite: store('3D3A0FAC724D41A5AE867C88DA6E74E7'),
  blueBoard: store('87982500B02D4BCBAA048E25C02CA87F'),
  twoMini: store('990D782D2A9644C49D20C9865FB0695B'),
  storefront: store('EF4F08B3602640E28A58E17147206E9D'),
  roseDrape: store('797F1B5C99654115ABF8BB1966CF1B96'),
  gerberaBox: store('20F0E614E6AF4AFB897616501FD0AA92'),
  cupBox: store('D9BDFC6B4E6F4A6F9C3108D5A7DB516D'),
  tulipHeart: store('A694DCB58D4848BA884C83BA469DBFDD'),
  heartLetter: store('4C2B0E8DFFA544B5982EAE4D5D85692B'),
  daisyBlue: store('5D7F907BF2514CA2BF06A09B36CBAF88'),
  pinkMini: store('5DD968ADD69A4A42AA8C000866D6C4CD'),
  gerberaTall: store('257EA9C5502E494C9FF62068AA1F382F'),
  redRose: store('5282DA5F005A4DFAA4FEC56CBA6B5F97'),
  pinkBoard: store('8823014071984DFD96D849289203805E'),
  daisyPink: store('2642CB44571F4454B77C3C821532703D'),
  roseBox: store('C49D4E46035C4178B72C949A64C9D4BB'),
  cupWhite: store('31420929FEB443FAA7915B3D352CD7FC'),
  cupMany: store('F988ED3574A14BCBB6B7BA8A3BB7C234'),
  loveYou: store('A0477275F7B34632ABD1500E578EED52'),
  heartSparkle: store('AF45B2A2958D4B61BAB482D3618F3321'),
  calendar: store('DEAB2BE67BF54D00903C445D6A3FC19F'),
  cupGerbera: store('324CDDC4CE3E4DE5B9C0D9075B44571C'),
  cupPair: store('B2B3A33EB74B46899BC867E3E37394DD'),
  tulipWhite: store('A11652B66E604A5AB495B40347E88976'),
  hydrangea: store('EA76AC31C5B648B5B26C552E49F30ABB'),
  daisyStand: store('DFDF4239E21144D487743027B20BD5B6'),
  ribbonPink: store('1DBD840A6BFC43A2BD2B71A6B6363255'),
  gerberaHeart: store('2F7147BADFE24B95BC2C51831B53B4C0'),
  fiveCalendar: post('kmQil/dJMcafNRswr/asxLTGpxZQt5TDNzsTRWu1'),
  heartRose: post('01etu/dJMcagMLkXW/o9FEFXhccPUJ0GaiFNjcd0'),
  fiveStanding: post('jvzMs/dJMcafmLUHc/Gp7ghGMWrBHKyHn63AyIq0'),
  blueStanding: post('TufcB/dJMcahdNDXr/sKQbpNQBbu2souuUWfCnX1'),
  wine1: local('wine-1.jpg'),
  wine2: local('wine-2.jpg')
};

/** 첫 화면 위쪽 갤러리 */
export const HERO = [P.daisyBlue, P.loveYou, P.gerberaTall, P.calendar, P.cupGerbera, P.tulipWhite, P.redRose, P.heartRose];
