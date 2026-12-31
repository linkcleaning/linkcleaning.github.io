/* =====================================================================
   🌏 월드뷰 4개 언어 (한국어 · English · 日本語 · 中文)
   - 화면에 그려진 한국어 글자를 찾아 고른 언어로 바꿔 줍니다.
   - 새 문구를 추가하면 아래 D 목록에  한국어|English|日本語|中文  한 줄만 넣으면 돼요.
   ===================================================================== */
const LANGS=[["ko","🇰🇷","한국어","ko-KR"],["en","🇺🇸","English","en-US"],["ja","🇯🇵","日本語","ja-JP"],["zh","🇨🇳","中文","zh-CN"]];
let LANG=(()=>{ try{ const u=new URLSearchParams(location.search).get("lang"); if(u&&["ko","en","ja","zh"].includes(u)){ localStorage.setItem("wv_lang",JSON.stringify(u)); return u; } }catch(e){}
  try{ const s=JSON.parse(localStorage.getItem("wv_lang")||"null"); if(s&&LANGS.some(l=>l[0]===s)) return s; }catch(e){}
  const n=(navigator.language||"ko").toLowerCase(); return n.startsWith("ko")?"ko":n.startsWith("ja")?"ja":n.startsWith("zh")?"zh":"en"; })();
const LOC=()=>LANGS.find(l=>l[0]===LANG)[3];
const LI=()=>({en:0,ja:1,zh:2})[LANG];

const D={};
`월드뷰|WorldView|ワールドビュー|世界视窗
세계의 창문을 여는 시간|Open a window to the world|世界の窓をひらく時間|打开世界之窗
지금 서울|Your time|現在地の時刻|本地时间
설정|Settings|設定|设置
언어|Language|言語|语言
언어 선택|Choose language|言語を選択|选择语言
도시·장소 검색 (예: 도쿄, 알프스)|Search cities & places (e.g. Tokyo, Alps)|都市・場所を検索（例：東京、アルプス）|搜索城市·地点（例：东京、阿尔卑斯）
지역·도시로 웹캠 찾기 (예: 제주, 파리, 하와이)|Find webcams by city or region (e.g. Jeju, Paris, Hawaii)|地域・都市でカメラを探す（例：済州、パリ、ハワイ）|按地区·城市查找（例：济州、巴黎、夏威夷）
보기 선택|View|表示の切り替え|视图
추천 필터|Featured filters|おすすめフィルター|推荐筛选
메뉴|Menu|メニュー|菜单
둘러보기|Explore|ホーム|浏览
즐겨찾기|Favorites|お気に入り|收藏
세계시계|World Clock|世界時計|世界时钟
지도|Map|地図|地图
내 캠|My Cams|マイカメラ|我的摄像头
⭐ 추천|⭐ Featured|⭐ おすすめ|⭐ 推荐
🌐 전 세계 탐색|🌐 Explore World|🌐 世界を探す|🌐 探索全球
🎬 내 캠|🎬 My Cams|🎬 マイカメラ|🎬 我的摄像头
전체|All|すべて|全部
▶️ 유튜브|▶️ YouTube|▶️ YouTube|▶️ YouTube
📸 스냅샷|📸 Snapshots|📸 スナップショット|📸 快照
♥ 즐겨찾기|♥ Favorites|♥ お気に入り|♥ 收藏
도시|City|都市|城市
동물·자연|Wildlife & Nature|動物・自然|动物·自然
우주·하늘|Space & Sky|宇宙・空|太空·天空
기차·공항|Trains & Airports|鉄道・空港|火车·机场
화산·바다|Volcanoes & Sea|火山・海|火山·海洋
라이브 보기|Watch live|ライブを見る|观看直播
닫기|Close|閉じる|关闭
맨 위로|Back to top|トップへ|回到顶部
다른 도시로 바꾸기|Try another city|別の都市にする|换一个城市
오늘의 창문|Today's window|今日の窓|今日之窗
오늘의 창문 · LIVE|Today's window · LIVE|今日の窓 · LIVE|今日之窗 · LIVE
▶ 지금 이 창문 열기|▶ Open this window|▶ この窓をひらく|▶ 打开这扇窗
지금 바로 켜지는 창문|Ready to watch now|すぐに見られる窓|现在即可观看
♥ 내 즐겨찾기|♥ My favorites|♥ お気に入り|♥ 我的收藏
▶️ 유튜브 ›|▶️ YouTube ›|▶️ YouTube ›|▶️ YouTube ›
📸 스냅샷 ›|📸 Snapshots ›|📸 スナップ ›|📸 快照 ›
⭐ 내 캠 ›|⭐ My Cams ›|⭐ マイカメラ ›|⭐ 我的 ›
🌐 전 세계 ›|🌐 Worldwide ›|🌐 世界 ›|🌐 全球 ›
아무 곳이나 열어보기|Open anywhere at random|どこかをランダムに開く|随机打开一处
지금 고른 조건 안에서 한 곳을 골라요|Picks one from your current filters|今の条件からランダムに選びます|从当前筛选中随机挑选
세계 어딘가를 고르는 중…|Picking somewhere in the world…|世界のどこかを選んでいます…|正在挑选世界某处…
한 번 더 누르면 또 다른 곳으로|Tap again for another place|もう一度押すと別の場所へ|再点一次换个地方
잠시 뒤 다시 눌러 주세요|Please try again in a moment|しばらくしてからもう一度押してください|请稍后再试
더 많은 세계 창문 보기|More windows on the world|もっと世界の窓を見る|更多世界之窗
앱 밖에서 열려요|Opens outside the app|アプリの外で開きます|在应用外打开
공식 사이트 ↗|Official site ↗|公式サイト ↗|官方网站 ↗
공식 사이트|Official site|公式サイト|官方网站
유튜브 실시간 ↗|YouTube live ↗|YouTubeライブ ↗|YouTube直播 ↗
유튜브 실시간|YouTube live|YouTubeライブ|YouTube直播
유튜브가 앱 안 재생을 막아 둔 명소는 공식 웹캠 사이트나 유튜브 실시간 검색으로 연결해 드려요. 마음에 드는 라이브를 찾으면 '내 캠'에 추가해 앱 안에서 볼 수 있어요.|Spots that block in-app playback open on official webcam sites or YouTube live search. Found a stream you like? Add it to "My Cams" to watch it here.|アプリ内再生が制限されている場所は、公式サイトやYouTubeライブ検索につながります。気に入ったライブは「マイカメラ」に追加するとアプリで見られます。|无法在应用内播放的地点会跳转到官方网站或YouTube直播搜索。找到喜欢的直播后，可添加到“我的摄像头”在应用内观看。
📸 자동 새로고침|📸 Auto refresh|📸 自動更新|📸 自动刷新
🌐 Windy 웹캠|🌐 Windy webcam|🌐 Windyカメラ|🌐 Windy摄像头
Windy 웹캠|Windy webcam|Windyカメラ|Windy摄像头
Windy.com 웹캠|Windy.com webcam|Windy.comカメラ|Windy.com摄像头
Windy.com 공개 웹캠|Windy.com public webcam|Windy.com公開カメラ|Windy.com公开摄像头
Windy 공개 웹캠|Windy public webcam|Windy公開カメラ|Windy公开摄像头
라이브 찾기|Find live|ライブを探す|查找直播
🛰️ 우주에서 본 지구|🛰️ Earth from space|🛰️ 宇宙から見た地球|🛰️ 从太空看地球
UTC 기준 시각|Time in UTC|UTC時刻|UTC时间
새벽|Dawn|明け方|黎明
아침|Morning|朝|早上
낮|Daytime|昼|白天
저녁|Evening|夕方|傍晚
밤|Night|夜|夜晚
서울과 같은 시간|Same time as you|現在地と同じ時刻|与本地时间相同
오늘|Today|今日|今天
내일|Tomorrow|明日|明天
어제|Yesterday|昨日|昨天
여기|Here|ここ|这里
완료|Done|完了|完成
편집|Edit|編集|编辑
도시 추가|Add city|都市を追加|添加城市
도시 선택|Choose a city|都市を選択|选择城市
도시·나라 이름 (예: 다낭, Paris)|City or country (e.g. Da Nang, Paris)|都市・国名（例：ダナン、Paris）|城市或国家（例：岘港、Paris）
찾는 도시가 없어요. 영어 이름으로도 검색해 보세요.|No city found. Try the English name.|見つかりません。英語名でも検索してみてください。|未找到城市，请试试英文名称。
모든 도시를 이미 추가했어요.|You've added every city.|すべての都市を追加済みです。|已添加所有城市。
🔥 인기순|🔥 Popular|🔥 人気順|🔥 最热门
🆕 최신 등록순|🆕 Newest|🆕 新着順|🆕 最新添加
🇰🇷 한국|🇰🇷 Korea|🇰🇷 韓国|🇰🇷 韩国
🇯🇵 일본|🇯🇵 Japan|🇯🇵 日本|🇯🇵 日本
🇪🇺 유럽|🇪🇺 Europe|🇪🇺 ヨーロッパ|🇪🇺 欧洲
🇺🇸 미국|🇺🇸 USA|🇺🇸 アメリカ|🇺🇸 美国
🏖️ 해변|🏖️ Beaches|🏖️ ビーチ|🏖️ 海滩
⛰️ 산|⛰️ Mountains|⛰️ 山|⛰️ 山景
🏙️ 도시|🏙️ Cities|🏙️ 都市|🏙️ 城市
✈️ 공항|✈️ Airports|✈️ 空港|✈️ 机场
🌐 전 세계 웹캠|🌐 Webcams worldwide|🌐 世界のカメラ|🌐 全球摄像头
불러오는 중…|Loading…|読み込み中…|加载中…
이 조건에 맞는 웹캠이 없어요. 다른 칩을 눌러 보세요.|No webcams match. Try another filter.|条件に合うカメラがありません。別のフィルターを試してください。|没有符合条件的摄像头，请换个筛选。
무료 플랜은 한 목록에서 앞쪽 1,000곳까지만 넘겨볼 수 있어요. 지역·테마 칩이나 검색으로 좁혀 보세요.|Lists show up to the first 1,000 places. Narrow it down with filters or search.|一覧は最初の1,000件まで表示できます。フィルターや検索で絞り込んでください。|列表最多显示前1,000处，请用筛选或搜索缩小范围。
사진은 10분마다 새 주소로 바뀌어요|photos refresh every 10 minutes|写真は10分ごとに更新されます|照片每10分钟更新
위치 지우기|Clear location|場所をクリア|清除位置
그 지역을 못 찾았어요. 다른 이름으로 검색해 보세요|Place not found. Try another name|見つかりませんでした。別の名前で検索してください|未找到该地点，请换个名称
검색이 잠시 안 돼요. 잠시 뒤 다시 해 보세요|Search is unavailable. Try again shortly|検索できません。しばらくしてから再試行してください|暂时无法搜索，请稍后再试
더 불러올 수 없어요 (최대 1,000개)|Can't load more (max 1,000)|これ以上読み込めません（最大1,000件）|无法加载更多（最多1,000个）
오늘 호출 한도를 다 썼어요|Daily limit reached|本日の上限に達しました|今日调用次数已用完
API 키를 확인해 주세요|Please check the API key|APIキーを確認してください|请检查API密钥
연결 실패 (인터넷 확인)|Connection failed (check internet)|接続失敗（ネットを確認）|连接失败（请检查网络）
맑음|Clear|晴れ|晴
대체로 맑음|Mostly clear|おおむね晴れ|大部晴朗
구름 조금|Partly cloudy|晴れ時々曇り|少云
흐림|Cloudy|曇り|阴
안개|Fog|霧|雾
이슬비|Drizzle|霧雨|毛毛雨
비|Rain|雨|雨
눈|Snow|雪|雪
소나기|Showers|にわか雨|阵雨
눈 소나기|Snow showers|にわか雪|阵雪
뇌우|Thunderstorm|雷雨|雷雨
🌐 Windy 불러오는 중|🌐 Loading Windy|🌐 Windy読み込み中|🌐 正在加载Windy
🌐 Windy 키 넣기|🌐 Add Windy key|🌐 Windyキーを入力|🌐 输入Windy密钥
바로 보기 ›|Watch ›|見る ›|观看 ›
▶ 바로 보기|▶ Watch|▶ 見る|▶ 观看
내가 추가한 캠|Added by me|自分で追加したカメラ|我添加的摄像头
지도를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.|Couldn't load the map. Check your connection.|地図を読み込めませんでした。接続を確認してください。|地图加载失败，请检查网络。
Windy 결과 없음|No Windy results|Windyの結果なし|无Windy结果
핀을 눌러 보세요|tap a pin|ピンをタップ|点按图钉
Windy API 키가 없어서 전 세계 웹캠을 불러올 수 없어요.|No Windy API key, so worldwide webcams can't load.|Windy APIキーがないため世界のカメラを読み込めません。|没有Windy API密钥，无法加载全球摄像头。
⚙️ 키 넣으러 가기|⚙️ Add a key|⚙️ キーを入力する|⚙️ 去输入密钥
아직 즐겨찾기가 없어요.|No favorites yet.|お気に入りはまだありません。|还没有收藏。
카드의 ♡를 누르면 여기에 모여요.|Tap ♡ on any card to save it here.|カードの♡を押すとここに集まります。|点卡片上的♡即可收藏到这里。
직접 찾은 라이브 캠을 추가해 보세요.|Add a live cam you found yourself.|見つけたライブカメラを追加してみましょう。|添加你自己找到的直播摄像头。
+ 내 캠 추가|+ Add my cam|+ マイカメラを追加|+ 添加摄像头
+ 추가|+ Add|+ 追加|+ 添加
찾는 도시가 없어요. 다른 이름으로 검색해 보세요.|Nothing found. Try another name.|見つかりません。別の名前で検索してください。|未找到，请换个名称。
🌐 이 테마 전 세계 웹캠 보러 가기 ›|🌐 See worldwide webcams for this theme ›|🌐 このテーマの世界のカメラを見る ›|🌐 查看该主题的全球摄像头 ›
라이브를 모으는 중이에요|live cams coming soon|ライブを集めています|直播正在收集中
아래 카드를 누르면 지금 방송 중인 유튜브 실시간 라이브로 바로 이어져요.|Tap a card below to jump to live YouTube streams.|下のカードを押すと配信中のYouTubeライブにつながります。|点下方卡片即可前往正在直播的YouTube。
유튜브에서 라이브 찾기|Find live on YouTube|YouTubeでライブを探す|在YouTube查找直播
지금은 이 화면에서 재생이 안 돼요|This can't play here right now|今はここで再生できません|目前无法在此播放
방송이 잠시 쉬고 있거나, 채널이 앱 안 재생을 막아 두었어요. 유튜브에서 바로 보거나 지금 방송 중인 라이브를 찾아보세요.|The stream may be paused or the channel blocks in-app playback. Watch on YouTube or find a stream that's live now.|配信が休止中か、チャンネルがアプリ内再生を制限しています。YouTubeで見るか、配信中のライブを探してください。|直播可能暂停，或频道禁止应用内播放。请在YouTube观看或查找正在直播的内容。
방송이 잠시 쉬고 있거나 채널이 앱 안 재생을 막아 두었어요. 유튜브에서 바로 보거나 지금 방송 중인 라이브를 찾아보세요.|The stream may be paused or the channel blocks in-app playback. Watch on YouTube or find a stream that's live now.|配信が休止中か、チャンネルがアプリ内再生を制限しています。YouTubeで見るか、配信中のライブを探してください。|直播可能暂停，或频道禁止应用内播放。请在YouTube观看或查找正在直播的内容。
이 캠은 지금 방송 중인 영상을 찾아야 해요|This cam needs a current live link|配信中の動画を探す必要があります|需要查找正在直播的视频
지금 방송 중인 라이브를 유튜브에서 찾아보세요.|Find a stream that's live now on YouTube.|配信中のライブをYouTubeで探してください。|请在YouTube查找正在直播的内容。
라이브 주소는 방송사가 새로 켤 때마다 바뀌어요. 유튜브에서 찾아 '내 캠 주소 바꾸기'에 붙여 넣으면 다음부터 앱 안에서 바로 재생돼요.|Live links change when a stream restarts. Find it on YouTube and paste it into "Change my cam link" to play it here.|ライブのURLは配信のたびに変わります。YouTubeで探して「マイカメラのURL変更」に貼り付けるとアプリで再生できます。|直播链接会随重新开播而变化。在YouTube找到后粘贴到“更改摄像头链接”即可在应用内播放。
방송이 끝났거나 채널이 앱 안 재생을 막아 두었어요. 지금 방송 중인 라이브를 찾아 '내 캠 주소 바꾸기'에 붙여 넣으면 다음부터 바로 나와요.|The stream ended or blocks in-app playback. Find a current live stream and paste it into "Change my cam link".|配信が終了したか、アプリ内再生が制限されています。配信中のライブを探して「マイカメラのURL変更」に貼り付けてください。|直播已结束或禁止应用内播放。请找到正在直播的链接并粘贴到“更改摄像头链接”。
🔴 지금 방송 중인 라이브 찾기|🔴 Find a stream that's live now|🔴 配信中のライブを探す|🔴 查找正在直播的内容
유튜브에서 열기|Open in YouTube|YouTubeで開く|在YouTube打开
유튜브에서 보기|Watch on YouTube|YouTubeで見る|在YouTube观看
✏️ 내 캠 주소 바꾸기|✏️ Change my cam link|✏️ マイカメラのURL変更|✏️ 更改摄像头链接
✏️ 내 캠 수정·삭제|✏️ Edit or delete my cam|✏️ マイカメラの編集・削除|✏️ 编辑或删除
🎲 다른 창문 열기|🎲 Open another window|🎲 別の窓をひらく|🎲 打开另一扇窗
공유하기|Share|共有|分享
🔔 매일 오늘의 창문 알림|🔔 Daily window reminder|🔔 毎日の「今日の窓」通知|🔔 每日“今日之窗”提醒
정한 시간에 세계 어딘가의 라이브 창문을 하나 골라 알려 드려요.|At the time you choose, we'll pick a live window somewhere in the world for you.|決めた時間に、世界のどこかのライブ窓をひとつ選んでお知らせします。|在您设定的时间，为您挑选世界某处的一扇直播之窗。
알림 시간|Reminder time|通知時刻|提醒时间
🌏 오늘의 창문이 열렸어요|🌏 Today's window is open|🌏 今日の窓がひらきました|🌏 今日之窗已打开
아이폰 설정에서 월드뷰 알림을 허용해 주세요|Please allow WorldView notifications in iPhone Settings|iPhoneの設定でワールドビューの通知を許可してください|请在iPhone设置中允许世界视窗的通知
알림을 껐어요|Reminders turned off|通知をオフにしました|已关闭提醒
다른 창문|Another|別の窓|换一个
공유|Share|共有|分享
수정|Edit|編集|编辑
실시간 라이브 찾기|Find live now|ライブを探す|查找直播
🔴 실시간 라이브 찾기|🔴 Find live now|🔴 ライブを探す|🔴 查找直播
라이브 주소는 방송사가 새로 켤 때마다 바뀌어요. 유튜브에서 찾아 아래 '✏️ 수정'에 붙여 넣으면 다음부터 앱 안에서 바로 재생돼요.|Live links change when a stream restarts. Find it on YouTube and paste it via "✏️ Edit" below to play it here.|ライブのURLは配信のたびに変わります。YouTubeで探して下の「✏️ 編集」に貼り付けるとアプリで再生できます。|直播链接会随重新开播而变化。在YouTube找到后通过下方“✏️ 编辑”粘贴即可在应用内播放。
방송이 끝났거나 채널이 앱 안 재생을 막아 두었어요. 지금 방송 중인 라이브를 찾아 아래 '✏️ 수정'에 붙여 넣으면 다음부터 바로 나와요.|The stream ended or blocks in-app playback. Find a current live stream and paste it via "✏️ Edit" below.|配信が終了したか、アプリ内再生が制限されています。配信中のライブを探して下の「✏️ 編集」に貼り付けてください。|直播已结束或禁止应用内播放。请找到正在直播的链接并通过下方“✏️ 编辑”粘贴。
🔴 이 도시 실시간 라이브 검색|🔴 Search live streams for this place|🔴 この場所のライブを検索|🔴 搜索此地直播
최신 사진|Latest photo|最新写真|最新照片
🔄 불러오는 중|🔄 Loading|🔄 読み込み中|🔄 加载中
지금 새로고침|Refresh now|今すぐ更新|立即刷新
사진을 불러오지 못했어요|Couldn't load the photo|写真を読み込めませんでした|照片加载失败
사진 주소가 바뀌었거나 잠시 끊겼어요. 잠시 뒤 다시 시도해 주세요.|The photo link changed or is briefly down. Try again soon.|写真のURLが変わったか一時的に途切れています。しばらくして再試行してください。|照片链接已变更或暂时中断，请稍后再试。
사진 주소가 바뀌었거나 잠시 끊겼어요. 잠시 뒤 '지금 새로고침'을 눌러 보세요.|The photo link changed or is briefly down. Tap "Refresh now" in a moment.|写真のURLが変わったか一時的に途切れています。少し待って「今すぐ更新」を押してください。|照片链接已变更或暂时中断，请稍后点“立即刷新”。
🛰️ 세계 표준시(UTC) 기준 · 위성은 약 10분마다 새 사진을 찍어요|🛰️ Shown in UTC · the satellite takes a new photo about every 10 minutes|🛰️ 協定世界時（UTC）基準 · 衛星は約10分ごとに撮影します|🛰️ 以UTC为准 · 卫星约每10分钟拍摄一次
즐겨찾기에 담았어요|Added to favorites|お気に入りに追加しました|已加入收藏
즐겨찾기에서 뺐어요|Removed from favorites|お気に入りから外しました|已取消收藏
링크를 복사했어요|Link copied|リンクをコピーしました|链接已复制
지웠어요|Deleted|削除しました|已删除
새 영상 주소로 바꿨어요|Video link updated|動画URLを変更しました|视频链接已更新
⚙️ 고급 설정 (개발자용)|⚙️ Advanced (for developers)|⚙️ 詳細設定（開発者向け）|⚙️ 高级设置（开发者）
열기|Open|開く|展开
접기|Close|閉じる|收起
전 세계 웹캠은 기본으로 연결되어 있어 따로 설정할 필요가 없어요. 개발·시험용으로 다른 Windy API 키를 쓸 때만 입력하세요.|Worldwide webcams are connected by default — nothing to set up. Enter a Windy API key only for development or testing.|世界のカメラは初期設定で接続済みです。開発・テスト用に別のWindy APIキーを使う場合のみ入力してください。|全球摄像头已默认连接，无需设置。仅在开发或测试时输入其他Windy API密钥。
Windy API 키|Windy API key|Windy APIキー|Windy API密钥
여기에 붙여 넣기|Paste here|ここに貼り付け|粘贴到这里
저장|Save|保存|保存
지우기|Clear|削除|清除
키 발급:|Get a key:|キーの発行：|获取密钥：
키는 이 기기에만 저장돼요.|The key is stored only on this device.|キーはこの端末にのみ保存されます。|密钥仅保存在本设备。
키는 이 기기에만 저장돼요|The key is stored only on this device|キーはこの端末にのみ保存されます|密钥仅保存在本设备
기본 키로 연결되어 있어요|Connected with the built-in key|標準キーで接続中|已通过内置密钥连接
확인 중…|Checking…|確認中…|检查中…
✅ 연동 성공! 전 세계 웹캠을 불러와요|✅ Connected! Loading worldwide webcams|✅ 接続成功！世界のカメラを読み込みます|✅ 连接成功！正在加载全球摄像头
응답이 없어요|No response|応答がありません|无响应
키가 비어 있어요|The key is empty|キーが空です|密钥为空
앱 정보|About|アプリ情報|关于
버전|Version|バージョン|版本
전 세계 공식 라이브 캠과 공개 웹캠을 현지 시각·날씨와 함께 보여 주는 앱이에요.|See official live cams and public webcams around the world, with local time and weather.|世界の公式ライブカメラと公開ウェブカメラを、現地時刻・天気と一緒に見られるアプリです。|与当地时间、天气一起观看全球官方直播和公开摄像头的应用。
📡 데이터 및 영상 출처|📡 Data & video sources|📡 データ・映像の出典|📡 数据与视频来源
— 라이브 영상은 YouTube 공식 임베드 플레이어로 재생되며, 영상의 저작권은 각 채널에 있습니다.|— Live videos play in YouTube's official embedded player; copyright belongs to each channel.|— ライブ映像はYouTube公式の埋め込みプレーヤーで再生され、著作権は各チャンネルに帰属します。|— 直播通过YouTube官方嵌入播放器播放，版权归各频道所有。
— 전 세계 공개 웹캠 사진 (Webcams provided by|— Public webcam photos worldwide (Webcams provided by|— 世界の公開ウェブカメラ写真（Webcams provided by|— 全球公开摄像头照片（Webcams provided by
— 현재 날씨·시간대·지역 검색 (|— Current weather, time zones and place search (|— 現在の天気・タイムゾーン・地域検索（|— 当前天气、时区与地点搜索（
— 세계 지도 (지도 데이터 © OpenStreetMap 기여자, 지도 타일 © Esri, 지도 엔진|— World map (map data © OpenStreetMap contributors, tiles © Esri, engine|— 世界地図（地図データ © OpenStreetMap 貢献者、タイル © Esri、エンジン|— 世界地图（地图数据 © OpenStreetMap 贡献者，瓦片 © Esri，引擎
NOAA GOES 기상위성|NOAA GOES weather satellites|NOAA GOES 気象衛星|NOAA GOES 气象卫星
— '지구 실시간' 스냅샷 사진 (미국 해양대기청 공개 자료)|— "Live Earth" snapshot photos (public NOAA imagery)|—「リアルタイム地球」スナップ写真（NOAA公開データ）|—“实时地球”快照照片（NOAA公开资料）
🔒 개인정보 안내|🔒 Privacy|🔒 プライバシー|🔒 隐私说明
이 앱은 회원가입이나 서버 수집 없이 즐겨찾기와 '내 캠' 데이터를 사용자 기기(localStorage)에만 저장합니다.|No sign-up and no server collection: favorites and "My Cams" are stored only on your device (localStorage).|会員登録やサーバーへの収集はなく、お気に入りと「マイカメラ」は端末内（localStorage）にのみ保存されます。|无需注册，不向服务器收集数据，收藏和“我的摄像头”仅保存在您的设备（localStorage）中。
개인정보처리방침 보기|Privacy policy|プライバシーポリシー|隐私政策
캠 추가|Add cam|カメラを追加|添加摄像头
내 캠 추가|Add my cam|マイカメラを追加|添加我的摄像头
내 캠 수정|Edit my cam|マイカメラを編集|编辑我的摄像头
이름|Name|名前|名称
예: 우리 동네 바다|e.g. Our local beach|例：近所の海|例：家附近的海
캠 종류|Cam type|カメラの種類|摄像头类型
▶️ 유튜브 라이브|▶️ YouTube live|▶️ YouTubeライブ|▶️ YouTube直播
📸 스냅샷 이미지(.jpg)|📸 Snapshot image (.jpg)|📸 スナップ画像（.jpg）|📸 快照图片（.jpg）
유튜브 라이브 주소|YouTube live link|YouTubeライブのURL|YouTube直播链接
https://youtube.com/watch?v=… 또는 youtu.be/…|https://youtube.com/watch?v=… or youtu.be/…|https://youtube.com/watch?v=… または youtu.be/…|https://youtube.com/watch?v=… 或 youtu.be/…
사진 주소 (.jpg 이미지 URL)|Photo link (.jpg image URL)|写真のURL（.jpg画像）|照片链接（.jpg图片地址）
https://…/latest.jpg (자동으로 갱신되는 사진 주소)|https://…/latest.jpg (an auto-updating photo link)|https://…/latest.jpg（自動更新される写真URL）|https://…/latest.jpg（自动更新的照片链接）
새로고침 주기|Refresh interval|更新間隔|刷新间隔
위치 (선택 · 날씨와 지도 핀에 쓰여요)|Location (optional · used for weather and map pin)|場所（任意 · 天気と地図ピンに使用）|位置（可选 · 用于天气和地图图钉）
도시 이름 (예: 파리, Reykjavik)|City name (e.g. Paris, Reykjavik)|都市名（例：パリ、Reykjavik）|城市名（例：巴黎、Reykjavik）
찾기|Search|検索|查找
위도 (예: 48.86)|Latitude (e.g. 48.86)|緯度（例：48.86）|纬度（例：48.86）
경도 (예: 2.35)|Longitude (e.g. 2.35)|経度（例：2.35）|经度（例：2.35）
도시 시간대|Time zone|タイムゾーン|时区
테마|Theme|テーマ|主题
🏙️ 도시|🏙️ Cities|🏙️ 都市|🏙️ 城市
🦁 동물·자연|🦁 Wildlife & Nature|🦁 動物・自然|🦁 动物·自然
🚀 우주·하늘|🚀 Space & Sky|🚀 宇宙・空|🚀 太空·天空
🚄 기차·공항|🚄 Trains & Airports|🚄 鉄道・空港|🚄 火车·机场
🌋 화산·바다|🌋 Volcanoes & Sea|🌋 火山・海|🌋 火山·海洋
유튜브 앱에서 라이브 영상 → 공유 → 링크 복사 후 붙여 넣으면 돼요. 저장한 캠은 이 기기에만 보관돼요.|In the YouTube app: live video → Share → Copy link, then paste here. Saved cams stay on this device only.|YouTubeアプリでライブ動画 → 共有 → リンクをコピーして貼り付けてください。保存したカメラはこの端末にのみ保存されます。|在YouTube应用中：直播视频 → 分享 → 复制链接后粘贴。保存的摄像头仅保存在本设备。
주소 끝이 .jpg처럼 사진으로 끝나고, 열 때마다 최신 사진으로 바뀌는 웹캠 주소를 넣으세요. 저장한 캠은 이 기기에만 보관돼요.|Enter a webcam link that ends in an image like .jpg and updates each time it opens. Saved cams stay on this device only.|.jpgなど画像で終わり、開くたびに最新写真になるカメラのURLを入力してください。保存したカメラはこの端末にのみ保存されます。|请输入以.jpg等图片结尾、每次打开都会更新的摄像头链接。保存的摄像头仅保存在本设备。
저장하기|Save|保存する|保存
이 캠 지우기|Delete this cam|このカメラを削除|删除此摄像头
도시 이름을 적어 주세요|Enter a city name|都市名を入力してください|请输入城市名
찾는 중…|Searching…|検索中…|查找中…
못 찾았어요. 영어 이름으로 다시 찾거나 위도·경도를 직접 넣어 주세요.|Not found. Try the English name or enter latitude/longitude.|見つかりません。英語名で探すか、緯度・経度を入力してください。|未找到，请用英文名或直接输入经纬度。
유튜브 주소를 확인해 주세요|Please check the YouTube link|YouTubeのURLを確認してください|请检查YouTube链接
사진 주소(http로 시작)를 확인해 주세요|Please check the photo link (starts with http)|写真のURL（httpで始まる）を確認してください|请检查照片链接（以http开头）
15초|15 sec|15秒|15秒
30초|30 sec|30秒|30秒
1분|1 min|1分|1分钟
5분|5 min|5分|5分钟
대한민국|South Korea|韓国|韩国
일본|Japan|日本|日本
중국|China|中国|中国
홍콩|Hong Kong|香港|香港
마카오|Macau|マカオ|澳门
대만|Taiwan|台湾|台湾
몽골|Mongolia|モンゴル|蒙古
러시아|Russia|ロシア|俄罗斯
필리핀|Philippines|フィリピン|菲律宾
태국|Thailand|タイ|泰国
베트남|Vietnam|ベトナム|越南
캄보디아|Cambodia|カンボジア|柬埔寨
라오스|Laos|ラオス|老挝
미얀마|Myanmar|ミャンマー|缅甸
싱가포르|Singapore|シンガポール|新加坡
말레이시아|Malaysia|マレーシア|马来西亚
인도네시아|Indonesia|インドネシア|印度尼西亚
인도|India|インド|印度
네팔|Nepal|ネパール|尼泊尔
아랍에미리트|UAE|アラブ首長国連邦|阿联酋
카타르|Qatar|カタール|卡塔尔
튀르키예|Türkiye|トルコ|土耳其
이집트|Egypt|エジプト|埃及
케냐|Kenya|ケニア|肯尼亚
남아프리카공화국|South Africa|南アフリカ|南非
영국|UK|イギリス|英国
아일랜드|Ireland|アイルランド|爱尔兰
프랑스|France|フランス|法国
이탈리아|Italy|イタリア|意大利
스페인|Spain|スペイン|西班牙
포르투갈|Portugal|ポルトガル|葡萄牙
독일|Germany|ドイツ|德国
네덜란드|Netherlands|オランダ|荷兰
벨기에|Belgium|ベルギー|比利时
스위스|Switzerland|スイス|瑞士
오스트리아|Austria|オーストリア|奥地利
체코|Czechia|チェコ|捷克
헝가리|Hungary|ハンガリー|匈牙利
그리스|Greece|ギリシャ|希腊
핀란드|Finland|フィンランド|芬兰
스웨덴|Sweden|スウェーデン|瑞典
덴마크|Denmark|デンマーク|丹麦
노르웨이|Norway|ノルウェー|挪威
아이슬란드|Iceland|アイスランド|冰岛
미국|USA|アメリカ|美国
캐나다|Canada|カナダ|加拿大
미국 알래스카|Alaska, USA|アメリカ・アラスカ|美国阿拉斯加
미국 하와이|Hawaii, USA|アメリカ・ハワイ|美国夏威夷
멕시코|Mexico|メキシコ|墨西哥
페루|Peru|ペルー|秘鲁
브라질|Brazil|ブラジル|巴西
아르헨티나|Argentina|アルゼンチン|阿根廷
호주|Australia|オーストラリア|澳大利亚
뉴질랜드|New Zealand|ニュージーランド|新西兰
미국령|US territory|アメリカ領|美国属地
신트마르턴|Sint Maarten|シント・マールテン|荷属圣马丁
카리브해|Caribbean|カリブ海|加勒比海
카나리아 제도|Canary Islands|カナリア諸島|加那利群岛
우주|Space|宇宙|太空
정지궤도 기상위성|Geostationary weather satellite|静止気象衛星|地球静止气象卫星
타오위안|Taoyuan|桃園|桃园
홋카이도|Hokkaido|北海道|北海道
하와이|Hawaii|ハワイ|夏威夷
LA|LA|ロサンゼルス|洛杉矶
제주 성산일출봉|Seongsan Ilchulbong, Jeju|済州 城山日出峰|济州 城山日出峰
유네스코 세계자연유산, 바다 위로 솟은 거대한 분화구|A UNESCO World Heritage crater rising from the sea|海からそびえる巨大な火口、ユネスコ世界自然遺産|耸立海上的巨大火山口，联合国教科文组织世界自然遗产
일출봉과 성산 앞바다|Ilchulbong and the Seongsan coast|日出峰と城山の海|日出峰与城山海岸
제주 서귀포 감귤밭|Tangerine Farm, Seogwipo, Jeju|済州 西帰浦のみかん畑|济州 西归浦柑橘园
귤이 익어 가는 서귀포 남원 감귤밭과 제주 하늘|Ripening tangerines and the Jeju sky in Namwon, Seogwipo|みかんが実る西帰浦・南元の畑と済州の空|西归浦南元橘子渐熟的果园与济州天空
남원읍 감귤 농장|Tangerine farm in Namwon|南元邑のみかん農園|南元邑柑橘农场
대한민국 · 제주 서귀포|South Korea · Seogwipo, Jeju|韓国 · 済州 西帰浦|韩国 · 济州 西归浦
서울 한강|Han River, Seoul|ソウル 漢江|首尔 汉江
서울을 가로지르는 한강과 강변북로의 불빛|The Han River and riverside lights across Seoul|ソウルを横切る漢江と川沿いの夜景|横贯首尔的汉江与沿江灯火
마포·월드컵대교·여의도 방향|Toward Mapo, World Cup Bridge and Yeouido|麻浦・ワールドカップ大橋・汝矣島方面|麻浦·世界杯大桥·汝矣岛方向
도쿄 시부야 스크램블|Shibuya Scramble, Tokyo|東京 渋谷スクランブル交差点|东京 涩谷十字路口
신호 한 번에 수천 명이 건너는 세계에서 가장 붐비는 교차로|The world's busiest crossing — thousands cross each light|信号一回で数千人が渡る世界一混雑する交差点|一次绿灯数千人通过的全球最繁忙路口
하치코 출구 앞 교차로|Crossing at the Hachiko exit|ハチ公口前の交差点|八公出口前的路口
도쿄 신주쿠 가부키초|Kabukicho, Shinjuku, Tokyo|東京 新宿 歌舞伎町|东京 新宿 歌舞伎町
네온이 꺼지지 않는 도쿄의 밤거리, 가부키초 일번가|Tokyo's neon nightlife on Kabukicho Ichibangai|ネオンが消えない東京の夜、歌舞伎町一番街|霓虹不熄的东京夜街，歌舞伎町一番街
가부키초 이치방가이 거리|Kabukicho Ichibangai street|歌舞伎町一番街|歌舞伎町一番街
뉴욕 타임스스퀘어|Times Square, New York|ニューヨーク タイムズスクエア|纽约 时代广场
전광판이 밤낮없이 빛나는 세계의 교차로|The crossroads of the world, lit day and night|昼夜輝くビルボードの「世界の交差点」|昼夜闪耀的“世界十字路口”
원 타임스스퀘어에서 북쪽 방향|Looking north from One Times Square|ワン・タイムズスクエアから北向き|从一号时代广场向北
런던 애비로드|Abbey Road, London|ロンドン アビー・ロード|伦敦 艾比路
비틀즈 앨범 표지 그대로, 세상에서 가장 유명한 횡단보도|The world's most famous crosswalk, straight off the Beatles album|ビートルズのジャケットそのまま、世界一有名な横断歩道|披头士专辑封面同款，世界最著名的斑马线
비틀즈 횡단보도|The Beatles crossing|ビートルズの横断歩道|披头士斑马线
시드니 하버|Sydney Harbour|シドニー・ハーバー|悉尼港
오페라하우스와 하버브리지가 한눈에 들어오는 항구|The harbour with the Opera House and Harbour Bridge in one view|オペラハウスとハーバーブリッジを一望する港|一览歌剧院与海港大桥的港口
하버브리지·오페라하우스|Harbour Bridge & Opera House|ハーバーブリッジ・オペラハウス|海港大桥·歌剧院
대만 타오위안 공항|Taoyuan Airport, Taiwan|台湾 桃園空港|台湾 桃园机场
대만 관문 공항, 활주로를 오가는 비행기를 4K로|Taiwan's gateway airport — planes on the runway in 4K|台湾の玄関口、滑走路を行き交う飛行機を4Kで|台湾门户机场，4K观看跑道起降
TPE 활주로 전경|TPE runway view|TPE滑走路の全景|TPE跑道全景
홋카이도 신치토세 공항|New Chitose Airport, Hokkaido|北海道 新千歳空港|北海道 新千岁机场
눈 덮인 홋카이도 하늘길, 신치토세 공항 파노라마|Snowy Hokkaido skies — a New Chitose panorama|雪の北海道の空、新千歳空港パノラマ|白雪北海道的天空，新千岁机场全景
삿포로 관문 공항|Sapporo's gateway airport|札幌の玄関口の空港|札幌门户机场
이스탄불 공항|Istanbul Airport|イスタンブール空港|伊斯坦布尔机场
유럽과 아시아를 잇는 세계 최대급 허브 공항|One of the world's largest hubs, linking Europe and Asia|ヨーロッパとアジアを結ぶ世界最大級のハブ空港|连接欧亚的世界级枢纽机场
iGA 공식 카메라|Official iGA camera|iGA公式カメラ|iGA官方摄像头
카리브해 마호 비치 공항|Maho Beach Airport, Caribbean|カリブ海 マホ・ビーチ空港|加勒比海 马霍海滩机场
해변 바로 위로 비행기가 스치듯 내려앉는 마호 비치|Maho Beach, where planes land just over the sand|ビーチすれすれに飛行機が降りるマホ・ビーチ|飞机贴着沙滩降落的马霍海滩
SXM 프린세스 줄리아나 공항|SXM Princess Juliana Airport|SXM プリンセス・ジュリアナ空港|SXM 朱丽安娜公主机场
카나리아 란사로테 공항|Lanzarote Airport, Canary Islands|カナリア諸島 ランサローテ空港|加那利 兰萨罗特机场
화산섬 란사로테, 대서양 위로 오가는 비행기|Volcanic Lanzarote, with planes over the Atlantic|火山島ランサローテ、大西洋を行き交う飛行機|火山岛兰萨罗特，大西洋上空的航班
ACE 공항 활주로|ACE airport runway|ACE空港滑走路|ACE机场跑道
지구 실시간 · 대서양 쪽|Live Earth · Atlantic side|リアルタイム地球 · 大西洋側|实时地球 · 大西洋一侧
지구 실시간 · 태평양 쪽|Live Earth · Pacific side|リアルタイム地球 · 太平洋側|实时地球 · 太平洋一侧
아메리카·대서양 쪽 지구 전체를 10분마다 새로 찍는 위성 사진|Full-disk satellite photo of the Americas & Atlantic, every 10 minutes|アメリカ・大西洋側の地球全体を10分ごとに撮影する衛星写真|每10分钟拍摄美洲·大西洋一侧整个地球的卫星照片
태평양 쪽 지구 전체를 10분마다 새로 찍는 위성 사진|Full-disk satellite photo of the Pacific side, every 10 minutes|太平洋側の地球全体を10分ごとに撮影する衛星写真|每10分钟拍摄太平洋一侧整个地球的卫星照片
NOAA GOES-19 위성|NOAA GOES-19 satellite|NOAA GOES-19 衛星|NOAA GOES-19 卫星
NOAA GOES-18 위성|NOAA GOES-18 satellite|NOAA GOES-18 衛星|NOAA GOES-18 卫星
FNN 프라임 온라인 (후지TV 뉴스)|FNN Prime Online (Fuji TV News)|FNNプライムオンライン（フジテレビ）|FNN Prime Online（富士电视台新闻）
EarthCam 공식|EarthCam (official)|EarthCam公式|EarthCam官方
遊桃園 Taoyuan Travel (타오위안 관광 채널)|遊桃園 Taoyuan Travel (Taoyuan tourism channel)|遊桃園 Taoyuan Travel（桃園観光チャンネル）|遊桃園 Taoyuan Travel（桃园旅游频道）
HTB 홋카이도TV|HTB Hokkaido TV|HTB北海道テレビ|HTB北海道电视台
Istanbul Airport TV (공항 공식)|Istanbul Airport TV (official)|Istanbul Airport TV（空港公式）|Istanbul Airport TV（机场官方）
Flightradar24 공식|Flightradar24 (official)|Flightradar24公式|Flightradar24官方
NOAA/NESDIS/STAR (미국 해양대기청, 공공 저작물)|NOAA/NESDIS/STAR (US public domain)|NOAA/NESDIS/STAR（米国海洋大気庁、パブリックドメイン）|NOAA/NESDIS/STAR（美国国家海洋和大气管理局，公有领域）
직접 추가한 유튜브 라이브|YouTube live I added|自分で追加したYouTubeライブ|我添加的YouTube直播
직접 추가한 스냅샷 캠|Snapshot cam I added|自分で追加したスナップカメラ|我添加的快照摄像头
영상은 유튜브 공식 임베드로 재생되며 저작권은 각 채널에 있습니다.|Played via YouTube's official embed; copyright belongs to each channel.|YouTube公式埋め込みで再生され、著作権は各チャンネルにあります。|通过YouTube官方嵌入播放，版权归各频道所有。
Webcams provided by windy.com|Webcams provided by windy.com|Webcams provided by windy.com|Webcams provided by windy.com
전 세계 공식 라이브 웹캠|Official live webcams worldwide|世界の公式ライブカメラ|全球官方直播摄像头
유럽·지중해 명소 HD 웹캠|HD webcams of Europe & the Mediterranean|ヨーロッパ・地中海の名所HDカメラ|欧洲·地中海名胜高清摄像头
파리 에펠탑|Eiffel Tower, Paris|パリ エッフェル塔|巴黎 埃菲尔铁塔
센강과 에펠탑 실시간|The Seine and Eiffel Tower, live|セーヌ川とエッフェル塔のライブ|塞纳河与埃菲尔铁塔直播
센강과 에펠탑|The Seine & Eiffel Tower|セーヌ川とエッフェル塔|塞纳河与埃菲尔铁塔
베네치아|Venice|ヴェネツィア|威尼斯
대운하·리알토 다리|Grand Canal & Rialto Bridge|大運河・リアルト橋|大运河·里亚托桥
스위스 알프스|Swiss Alps|スイスアルプス|瑞士阿尔卑斯
체르마트·마터호른|Zermatt & the Matterhorn|ツェルマット・マッターホルン|采尔马特·马特洪峰
제주 한라산|Hallasan, Jeju|済州 漢拏山|济州 汉拿山
백록담·윗세오름|Baengnokdam & Witseoreum|白鹿潭・ウィッセオルム|白鹿潭·威势岳
오사카 도톤보리|Dotonbori, Osaka|大阪 道頓堀|大阪 道顿堀
글리코 간판 앞 거리|The street by the Glico sign|グリコ看板前の通り|固力果招牌前的街道
하와이 와이키키|Waikiki, Hawaii|ハワイ ワイキキ|夏威夷 威基基
다이아몬드헤드 해변|Diamond Head beach|ダイヤモンドヘッドのビーチ|钻石头海滩
라스베이거스|Las Vegas|ラスベガス|拉斯维加斯
스트립의 밤|The Strip at night|ストリップの夜|长街夜景
홍콩 빅토리아 하버|Victoria Harbour, Hong Kong|香港 ビクトリア・ハーバー|香港 维多利亚港
야경 라이브|Night view, live|夜景ライブ|夜景直播
아프리카 사파리|African safari|アフリカのサファリ|非洲野生动物
물웅덩이에 모이는 동물들|Animals at the watering hole|水場に集まる動物たち|聚集在水坑边的动物
판다|Pandas|パンダ|熊猫
중국 판다 기지 24시간|China's panda base, 24/7|中国のパンダ基地24時間|中国熊猫基地24小时
알래스카 곰|Alaska bears|アラスカのクマ|阿拉斯加棕熊
연어 잡는 불곰|Brown bears catching salmon|鮭を捕るヒグマ|捕捉三文鱼的棕熊
수족관|Aquarium|水族館|水族馆
해파리·상어 수조|Jellyfish & shark tanks|クラゲ・サメの水槽|水母·鲨鱼水箱
독수리 둥지|Eagle nest|ワシの巣|鹰巢
새끼를 키우는 독수리|Eagles raising chicks|ヒナを育てるワシ|养育雏鸟的鹰
NASA 우주정거장|NASA space station|NASA 宇宙ステーション|NASA 空间站
지구를 내려다보는 ISS|The ISS looking down on Earth|地球を見下ろすISS|俯瞰地球的国际空间站
오로라|Aurora|オーロラ|极光
북유럽·캐나다 밤하늘|Night skies of Scandinavia & Canada|北欧・カナダの夜空|北欧·加拿大夜空
로켓 발사|Rocket launches|ロケット打ち上げ|火箭发射
발사장 실시간 중계|Live from the launch pad|発射場からの生中継|发射场实时直播
별이 쏟아지는 밤하늘|A sky full of stars|星降る夜空|繁星满天的夜空
천문대 하늘 카메라|Observatory sky cams|天文台の空カメラ|天文台天空摄像头
일본 철도|Japanese railways|日本の鉄道|日本铁路
신칸센·도심 전철|Shinkansen & city trains|新幹線・都市の電車|新干线·城市电车
스위스 기차|Swiss trains|スイスの列車|瑞士火车
알프스를 달리는 열차|Trains through the Alps|アルプスを走る列車|穿越阿尔卑斯的列车
공항 비행기 착륙|Airport landings|空港の着陸|机场降落
세계 공항 실시간|Airports worldwide, live|世界の空港ライブ|全球机场直播
하네다 공항|Haneda Airport|羽田空港|羽田机场
도쿄 하네다 활주로|Tokyo Haneda runways|東京 羽田の滑走路|东京羽田跑道
인천공항|Incheon Airport|仁川空港|仁川机场
인천국제공항 실시간|Incheon International, live|仁川国際空港ライブ|仁川国际机场直播
미국 철도|US railroads|アメリカの鉄道|美国铁路
화물열차 레일캠|Freight train railcams|貨物列車レールカメラ|货运列车铁路摄像头
하와이 화산|Hawaii volcano|ハワイの火山|夏威夷火山
킬라우에아 화산|Kilauea volcano|キラウエア火山|基拉韦厄火山
아이슬란드 화산|Iceland volcano|アイスランドの火山|冰岛火山
레이캬네스 분화 현장|Reykjanes eruption site|レイキャネスの噴火現場|雷克雅内斯喷发现场
사쿠라지마|Sakurajima|桜島|樱岛
일본 가고시마 활화산|Active volcano in Kagoshima, Japan|鹿児島の活火山|日本鹿儿岛活火山
서핑 해변|Surf beaches|サーフビーチ|冲浪海滩
파도치는 바다|Rolling waves|波打つ海|翻涌的海浪
제주 바다|Jeju sea|済州の海|济州海
제주 해변 실시간|Jeju beaches, live|済州のビーチライブ|济州海滩直播
서울|Seoul|ソウル|首尔
부산|Busan|釜山|釜山
제주|Jeju|済州|济州
도쿄|Tokyo|東京|东京
오사카|Osaka|大阪|大阪
후쿠오카|Fukuoka|福岡|福冈
삿포로|Sapporo|札幌|札幌
오키나와|Okinawa|沖縄|冲绳
베이징|Beijing|北京|北京
상하이|Shanghai|上海|上海
타이베이|Taipei|台北|台北
울란바토르|Ulaanbaatar|ウランバートル|乌兰巴托
블라디보스토크|Vladivostok|ウラジオストク|符拉迪沃斯托克
마닐라|Manila|マニラ|马尼拉
세부|Cebu|セブ|宿务
방콕|Bangkok|バンコク|曼谷
치앙마이|Chiang Mai|チェンマイ|清迈
푸껫|Phuket|プーケット|普吉
하노이|Hanoi|ハノイ|河内
호찌민|Ho Chi Minh City|ホーチミン|胡志明市
다낭|Da Nang|ダナン|岘港
나트랑|Nha Trang|ニャチャン|芽庄
프놈펜|Phnom Penh|プノンペン|金边
비엔티안|Vientiane|ビエンチャン|万象
양곤|Yangon|ヤンゴン|仰光
쿠알라룸푸르|Kuala Lumpur|クアラルンプール|吉隆坡
코타키나발루|Kota Kinabalu|コタキナバル|亚庇
자카르타|Jakarta|ジャカルタ|雅加达
발리|Bali|バリ|巴厘岛
델리|Delhi|デリー|德里
뭄바이|Mumbai|ムンバイ|孟买
카트만두|Kathmandu|カトマンズ|加德满都
두바이|Dubai|ドバイ|迪拜
도하|Doha|ドーハ|多哈
이스탄불|Istanbul|イスタンブール|伊斯坦布尔
모스크바|Moscow|モスクワ|莫斯科
카이로|Cairo|カイロ|开罗
나이로비|Nairobi|ナイロビ|内罗毕
요하네스버그|Johannesburg|ヨハネスブルグ|约翰内斯堡
런던|London|ロンドン|伦敦
더블린|Dublin|ダブリン|都柏林
파리|Paris|パリ|巴黎
로마|Rome|ローマ|罗马
밀라노|Milan|ミラノ|米兰
바르셀로나|Barcelona|バルセロナ|巴塞罗那
마드리드|Madrid|マドリード|马德里
리스본|Lisbon|リスボン|里斯本
베를린|Berlin|ベルリン|柏林
프랑크푸르트|Frankfurt|フランクフルト|法兰克福
뮌헨|Munich|ミュンヘン|慕尼黑
암스테르담|Amsterdam|アムステルダム|阿姆斯特丹
브뤼셀|Brussels|ブリュッセル|布鲁塞尔
취리히|Zurich|チューリッヒ|苏黎世
빈|Vienna|ウィーン|维也纳
프라하|Prague|プラハ|布拉格
부다페스트|Budapest|ブダペスト|布达佩斯
아테네|Athens|アテネ|雅典
헬싱키|Helsinki|ヘルシンキ|赫尔辛基
스톡홀름|Stockholm|ストックホルム|斯德哥尔摩
코펜하겐|Copenhagen|コペンハーゲン|哥本哈根
오슬로|Oslo|オスロ|奥斯陆
레이캬비크|Reykjavik|レイキャビク|雷克雅未克
뉴욕|New York|ニューヨーク|纽约
워싱턴 D.C.|Washington, D.C.|ワシントンD.C.|华盛顿特区
보스턴|Boston|ボストン|波士顿
마이애미|Miami|マイアミ|迈阿密
애틀랜타|Atlanta|アトランタ|亚特兰大
토론토|Toronto|トロント|多伦多
시카고|Chicago|シカゴ|芝加哥
댈러스|Dallas|ダラス|达拉斯
휴스턴|Houston|ヒューストン|休斯敦
덴버|Denver|デンバー|丹佛
로스앤젤레스|Los Angeles|ロサンゼルス|洛杉矶
샌프란시스코|San Francisco|サンフランシスコ|旧金山
시애틀|Seattle|シアトル|西雅图
밴쿠버|Vancouver|バンクーバー|温哥华
앵커리지|Anchorage|アンカレッジ|安克雷奇
호놀룰루|Honolulu|ホノルル|檀香山
멕시코시티|Mexico City|メキシコシティ|墨西哥城
칸쿤|Cancun|カンクン|坎昆
리마|Lima|リマ|利马
상파울루|São Paulo|サンパウロ|圣保罗
부에노스아이레스|Buenos Aires|ブエノスアイレス|布宜诺斯艾利斯
시드니|Sydney|シドニー|悉尼
멜버른|Melbourne|メルボルン|墨尔本
브리즈번|Brisbane|ブリスベン|布里斯班
골드코스트|Gold Coast|ゴールドコースト|黄金海岸
퍼스|Perth|パース|珀斯
오클랜드|Auckland|オークランド|奥克兰
괌|Guam|グアム|关岛
사이판|Saipan|サイパン|塞班`.split("\n").forEach(l=>{ const a=l.split("|"); if(a.length===4) D[a[0]]=a.slice(1); });

/* 숫자·이름이 들어가는 문장 */
const P=[
 [/^([\d,]+)곳$/, (m)=>[`${m[1]} places`,`${m[1]}か所`,`${m[1]}处`]],
 [/^캠 ([\d,]+)곳$/, (m)=>[`${m[1]} cams`,`カメラ${m[1]}台`,`${m[1]}个摄像头`]],
 [/^Windy ([\d,]+)곳$/, (m)=>[`Windy ${m[1]}`,`Windy ${m[1]}台`,`Windy ${m[1]}个`]],
 [/^위치 없는 캠\(우주 등\) ([\d,]+)곳$/, (m)=>[`${m[1]} cams without a location (space, etc.)`,`位置のないカメラ（宇宙など）${m[1]}台`,`无位置摄像头（太空等）${m[1]}个`]],
 [/^전체 ([\d,]+)곳 중 ([\d,]+)곳$/, (m)=>[`${m[2]} of ${m[1]}`,`${m[1]}件中 ${m[2]}件`,`共${m[1]}处 · 显示${m[2]}处`]],
 [/^전 세계 ([\d,]+|수만)곳 (?:웹캠 )?중 한 곳으로 바로 떠나요$/, (m)=>{ const n=m[1]==="수만"?["tens of thousands of","数万","数万"]:[m[1],m[1],m[1]];
    return [`Jump to one of ${n[0]} webcams worldwide`,`世界${n[1]}か所のカメラからどこかへ`,`从全球${n[2]}个摄像头中随机前往`]; }],
 [/^더 보기 \(\+(\d+)개\)$/, (m)=>[`Show more (+${m[1]})`,`もっと見る (+${m[1]})`,`加载更多 (+${m[1]})`]],
 [/^다음 갱신까지 (\d+)초$/, (m)=>[`Next refresh in ${m[1]}s`,`次の更新まで${m[1]}秒`,`${m[1]}秒后刷新`]],
 [/^마지막 갱신 (.+)$/, (m)=>[`Updated ${m[1]}`,`最終更新 ${m[1]}`,`最后更新 ${m[1]}`]],
 [/^(\d+)초$/, (m)=>[`${m[1]} sec`,`${m[1]}秒`,`${m[1]}秒`]],
 [/^서울 ([+−])(\d+(?::\d+)?)시간$/, (m)=>[`${m[1]}${m[2]}h`,`${m[1]}${m[2]}時間`,`${m[1]}${m[2]}小时`]],
 [/^([+−])(\d+(?::\d+)?)시간$/, (m)=>[`${m[1]}${m[2]}h`,`${m[1]}${m[2]}時間`,`${m[1]}${m[2]}小时`]],
 [/^서울보다 (\d+)시간(?: (\d+)분)? (빠름|느림)$/, (m)=>{ const f=m[3]==="빠름", mm=m[2]?` ${m[2]}m`:"";
    return [`${m[1]}h${mm} ${f?"ahead of":"behind"} you`,`現在地より${m[1]}時間${m[2]?m[2]+"分":""}${f?"進んでいる":"遅れている"}`,`比本地${f?"快":"慢"}${m[1]}小时${m[2]?m[2]+"分钟":""}`]; }],
 [/^현지 (새벽|아침|낮|저녁|밤)$/, (m)=>{ const x=D[m[1]]; return [`${x[0]} there`,`現地は${x[1]}`,`当地${x[2]}`]; }],
 [/^지금 현지는 (새벽|아침|낮|저녁|밤)$/, (m)=>{ const x=D[m[1]]; return [`It's ${x[0].toLowerCase()} there now`,`現地はいま${x[1]}`,`当地现在是${x[2]}`]; }],
 [/^지금 (.+) 날씨: (.+), (-?[\d.]+°C)$/, (m)=>{ const c=tr(m[1]), w=tr(m[2]); return [`Now in ${c}: ${w}, ${m[3]}`,`${c}の現在の天気：${w}、${m[3]}`,`${c}当前天气：${w}，${m[3]}`]; }],
 [/^(.+?) (-?[\d.]+°C)$/, (m)=>{ const w=tr(m[1]); return w===m[1]?null:[`${w} ${m[2]}`,`${w} ${m[2]}`,`${w} ${m[2]}`]; }],
 [/^(.+) 라이브 보기$/, (m)=>{ const x=tr(m[1]); return [`Watch ${x} live`,`${x}のライブを見る`,`观看${x}直播`]; }],
 [/^(.+) 라이브 더 찾기$/, (m)=>{ const x=tr(m[1]); return [`More ${x} live`,`${x}のライブをもっと探す`,`更多${x}直播`]; }],
 [/^지금 (.+)의 라이브를 보러 가 볼까요\?$/, (m)=>{ const x=tr(m[1]); return [`Want to see ${x} live right now?`,`いまの${x}のライブを見に行きませんか？`,`现在去看看${x}的直播吧？`]; }],
 [/^매일 (\d\d:\d\d)에 알려 드릴게요$/, (m)=>[`We'll remind you every day at ${m[1]}`,`毎日${m[1]}にお知らせします`,`每天${m[1]}提醒您`]],
 [/^(.+) 라이브 찾기$/, (m)=>{ const x=tr(m[1]); return [`Find ${x} live`,`${x}のライブを探す`,`查找${x}直播`]; }],
 [/^(.+) 라이브를 모으는 중이에요$/, (m)=>{ const x=tr(m[1]); return [`${x} live cams coming soon`,`${x}のライブを集めています`,`${x}直播正在收集中`]; }],
 [/^(.+) 최신 사진$/, (m)=>{ const x=tr(m[1]); return [`Latest photo: ${x}`,`${x}の最新写真`,`${x}最新照片`]; }],
 [/^(.+) 지우기$/, (m)=>{ const x=tr(m[1]); return [`Remove ${x}`,`${x}を削除`,`删除${x}`]; }],
 [/^(.+) \(([A-Za-z_\/]+)\)$/, (m)=>{ const x=tr(m[1]); return x===m[1]?null:[`${x} (${m[2]})`,`${x} (${m[2]})`,`${x} (${m[2]})`]; }],
 [/^(.+) 주변 (\d+)km$/, (m)=>[`Around ${m[1]} (${m[2]} km)`,`${m[1]}周辺 ${m[2]}km`,`${m[1]}周边${m[2]}公里`]],
 [/^출처: (.+)$/, (m)=>{ const x=tr(m[1]); return [`Source: ${x}`,`出典：${x}`,`来源：${x}`]; }],
 [/^출처:$/, ()=>["Source:","出典：","来源："]],
 [/^광고 없는 최신 사진을 (\d+)초마다 새로 불러와요\.$/, (m)=>[`Ad-free latest photo, refreshed every ${m[1]} seconds.`,`広告なしの最新写真を${m[1]}秒ごとに更新します。`,`无广告最新照片，每${m[1]}秒刷新。`]],
 [/^＋를 눌러 전 세계 (\d+)개 도시 중에서 골라 추가하세요\. 막대는 하루 24시간이고, 흰 점이 지금 시각이에요\.$/, (m)=>[`Tap ＋ to add from ${m[1]} cities. The bar is 24 hours; the white dot is the current time.`,`＋を押して${m[1]}都市から追加できます。バーは1日24時間、白い点が現在時刻です。`,`点＋从${m[1]}个城市中添加。横条代表24小时，白点是当前时间。`]],
 [/^(.+) 시계를 추가했어요$/, (m)=>{ const x=tr(m[1]); return [`Added ${x} clock`,`${x}の時計を追加しました`,`已添加${x}时钟`]; }],
 [/^(.+)의 창문을 열었어요$/, (m)=>{ const x=tr(m[1]); return [`Opened a window on ${x}`,`${x}の窓をひらきました`,`已打开${x}之窗`]; }],
 [/^'(.+)'을\(를\) 지울까요\?$/, (m)=>[`Delete "${m[1]}"?`,`「${m[1]}」を削除しますか？`,`要删除“${m[1]}”吗？`]],
 [/^(.+) 테마에 추가했어요$/, (m)=>{ const x=tr(m[1]); return [`Added to ${x}`,`${x}に追加しました`,`已添加到${x}`]; }],
 [/^(.+) — 위치와 시간대를 채웠어요$/, (m)=>[`${m[1]} — location and time zone filled in`,`${m[1]} — 位置とタイムゾーンを入力しました`,`${m[1]} — 已填入位置和时区`]],
 [/^지금 (.+)은\(는\) (\d\d:\d\d) — 월드뷰로 같이 봐요$/, (m)=>{ const x=tr(m[1]); return [`It's ${m[2]} in ${x} right now — watch with me on WorldView`,`いま${x}は${m[2]} — ワールドビューで一緒に見よう`,`${x}现在是${m[2]} — 一起用世界视窗看看`]; }],
 [/^(연결 실패) \((\d+)\)$/, (m)=>[`Connection failed (${m[2]})`,`接続失敗（${m[2]}）`,`连接失败（${m[2]}）`]],
 [/^⚠️ (.+)$/, (m)=>{ const x=tr(m[1]); return x===m[1]?null:[`⚠️ ${x}`,`⚠️ ${x}`,`⚠️ ${x}`]; }],
];

function tr(s){
  if(LANG==="ko"||typeof s!=="string"||!/[가-힣]/.test(s)) return s;
  const i=LI(); let v=D[s]; if(v) return v[i];
  for(const [re,f] of P){ const m=s.match(re); if(m){ const r=f(m); if(r) return r[i]; } }
  const e=s.match(/^([^\p{L}\p{N}('"]*)(.*?)([\s›↗…:.!?]*)$/u);   // 앞뒤 이모지·기호 떼고 다시
  if(e&&(e[1]||e[3])&&e[2]){ const c=tr(e[2]); if(c!==e[2]) return e[1]+c+e[3]; }
  if(s.includes(" · ")){ const a=s.split(" · "), b=a.map(tr); if(b.some((x,k)=>x!==a[k])) return b.join(" · "); }
  return s;
}

/* 화면 글자 자동 번역 (원래 한국어는 기억해 두었다가 언어를 바꾸면 다시 번역) */
const I18N={
  ATTRS:["placeholder","aria-label","title","alt"],
  node(n){ if(n.parentNode&&/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) return;
    const cur=n.data; if(/[가-힣]/.test(cur)) n.__ko=cur; if(n.__ko===undefined) return;
    if(n.__out!==undefined&&cur!==n.__out&&!/[가-힣]/.test(cur)) { n.__ko=undefined; return; }   // 앱이 숫자 등으로 바꾼 경우
    const lead=n.__ko.match(/^\s*/)[0], trail=n.__ko.match(/\s*$/)[0], core=n.__ko.trim();
    const out=core?lead+tr(core)+trail:n.__ko; n.__out=out; if(cur!==out) n.data=out; },
  el(e){ if(!e.getAttribute) return; for(const a of this.ATTRS){ const v=e.getAttribute(a); if(v==null) continue; e.__koA=e.__koA||{}; e.__koO=e.__koO||{};
      if(/[가-힣]/.test(v)) e.__koA[a]=v; else if(e.__koA[a]===undefined||e.__koO[a]!==v){ e.__koA[a]=undefined; continue; }
      const out=tr(e.__koA[a]); e.__koO[a]=out; if(v!==out) e.setAttribute(a,out); } },
  tree(root){ if(!root) return; if(root.nodeType===3){ this.node(root); return; } if(root.nodeType!==1) return;
    if(/^(SCRIPT|STYLE)$/.test(root.nodeName)) return; this.el(root);
    const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT); let n;
    while((n=w.nextNode())){ if(n.nodeType===3) this.node(n); else this.el(n); } },
  start(){ this.tree(document.body);
    this.mo=new MutationObserver(ms=>{ for(const m of ms){ if(m.type==="characterData") this.node(m.target); else if(m.type==="attributes") this.el(m.target); else m.addedNodes.forEach(x=>this.tree(x)); } });
    this.mo.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:this.ATTRS}); },
  apply(){ document.documentElement.lang=LANG; document.title=LANG==="ko"?"월드뷰 WorldView · 세계의 창문":"WorldView · "+tr("세계의 창문을 여는 시간"); this.tree(document.body); }
};
