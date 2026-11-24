# 발도장 · 우리가족 땅따먹기 걷기 앱 (v2)

가족이 함께 걸으면서 실제 지도를 100m × 100m 칸으로 나눠 땅을 칠하고 뺏는 걷기 앱입니다.
React + Vite + TypeScript + Tailwind + Leaflet + Framer Motion 으로 만든 PWA이고,
Capacitor로 감싸면 아이폰(애플워치/건강 앱) · 안드로이드(갤럭시워치/Health Connect) 앱이 됩니다.

---

## 1. 바로 실행 (PC 웹 · 테스트)

```bash
npm install
npm run dev
```
→ 터미널에 나온 주소(예: http://localhost:5173)를 열면 바로 됩니다.
Firebase 설정이 없으면 **이 기기 데모 모드**로 실행돼요 (가족 4명·주변 땅이 미리 깔려 있음).

**테스트 방법**
- 발자국 지도 → 오른쪽 🎮 버튼 → 조이스틱으로 이동하면 칸이 칠해져요.
- 칸을 누르면 그 칸으로 순간이동 + 25걸음, `+100걸음` 버튼은 지금 칸에서 100걸음.
- 탭 2개를 열고 MY → "이 폰은 누구 거예요?"를 아빠/엄마로 각각 바꾸면 실시간 대결 시험.
- MY → 가족 봇 움직이기: 다른 가족이 25초마다 내 주변 땅을 밟거나 뺏어요.

## 1-1. v2 바뀐 점
- **가족 8명** = 길쭈기 맞고 · 링크 더비와 같은 이름 (링크돌이·하나토탈이·리턴팩토리·기훈짱·까스돌이·링크순이·핑크공주·크림어스) — `src/lib/types.ts` 의 ROSTER
- **가족 공유 저장소**: 맞고·링크 더비가 쓰는 link-derby 온라인 저장소의 `/derby/walk/{가족코드}` 에 자동 저장 → Firebase 따로 안 만들어도 가족끼리 실시간 공유 (4초마다 새로 읽음)
- **옷장**: 헤어 20 · 상의 22 · 하의 13 · 신발 9 · 소품 19 = 83종 (`src/lib/items.ts`), 코인으로 사서 입기, New 탭
- **관리인 메뉴**: MY 맨 아래 버전 옆 작은 '관리' (링크돌이로 골랐을 때만 보임) → 맞고·링크 더비와 같은 관리인 비밀번호 → 코인 넣기/빼기/맞추기, 아이템 선물, 땅 비우기, 새 시즌(모든 땅 초기화). 내역은 `/derby/walk/{가족코드}/log` 에 남음
- MY → 혼자 연습 모드: 가족 데이터에 안 섞이게 이 폰에서만 연습 (가족 봇·주변 땅 깔기 가능)

## 2. 게임 규칙 (src/lib/types.ts 의 RULES 에서 숫자 변경)

| 항목 | 값 |
|---|---|
| 칸 크기 | 100m × 100m (격자 ID: `latIdx_lngIdx`) |
| 빈 칸 점령 | 그 칸에서 20걸음 → +10코인 |
| 가족 칸 뺏기 | 그 칸에서 100걸음 → +50코인, 상대에게 "뺏어갔어!" 알림 |
| 걸음 코인 | 100걸음마다 1코인 |
| 하루 목표 | 8,000걸음 |

## 3. 폴더 구조

```
public/
  characters/          ← 미드저니 캐릭터 PNG 넣는 곳 (README.txt 참고)
  manifest.webmanifest, sw.js, icon-*.png
src/
  App.tsx                         하단 탭 4개 + 산책 바 + 옷장
  components/
    CharacterAvatar.tsx           3D 클레이 캐릭터 (PNG 자동 교체)
    HomeScreen.tsx                홈 (코인·순위·말풍선·아바타·걸음·리더보드·옷장)
    TerritoryMapScreen.tsx        발자국 지도 (격자 땅따먹기·게이지·조이스틱)
    StatsScreen.tsx               기록 (주간 그래프·걷기 기록·가족 활동)
    MyScreen.tsx                  MY (이름·가족 코드·워치 연결·테스트)
    ui.tsx                        공통 UI (탭바·산책 바·시트·버튼)
  hooks/
    useWatchHealthSync.ts         HealthKit / Health Connect 걸음·거리 동기화
    useTerritoryTracker.ts        GPS → 격자 변환 → 점령 기록, 산책 기록
    useFamily.tsx                 가족 코드·나는 누구·백엔드 선택
  lib/
    game.ts                       점령/뺏기 규칙 (순수 함수)
    grid.ts                       위경도 ↔ 100m 격자
    firebaseBackend.ts            Firestore 실시간 동기화
    localBackend.ts               데모 모드 (localStorage + 탭 간 동기화)
```

## 4. 캐릭터 이미지 교체

v2부터는 옷장 조립식 캐릭터가 기본이에요. `public/characters/{가족id}/idle.png`, `walking.png` 를 넣으면
그 사람은 홈 화면에서 통째로 그 그림이 나와요 (옷장 미리보기는 계속 조립식).
가족id: link · hana · return · kihun · gas · soon · pink · cream

## 5. Firebase (가족끼리 실시간 공유)

1. https://console.firebase.google.com → 프로젝트 만들기
2. **Authentication → 로그인 방법 → 익명** 사용 설정
3. **Firestore Database → 데이터베이스 만들기** (지역: asia-northeast3 서울)
4. 프로젝트 설정 → 내 앱 → 웹 앱 추가 → 설정값을 `.env.example` 을 복사한 `.env` 에 붙여넣기
5. Firestore → 규칙에 아래 붙여넣고 게시

```
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /families/{familyId}/{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```
가족 코드를 남이 추측하기 어려운 것(예: `han-0829-jeju`)으로 정하세요. 같은 코드를 쓰는 사람끼리 공유됩니다.

데이터 구조: `families/{가족코드}/members/{dad…}`, `/tiles/{latIdx_lngIdx}`, `/events/{자동ID}`

## 6. 웹 배포 (GitHub Pages 하위 주소)

```bash
VITE_BASE=/walk/ npm run build    # dist 폴더를 저장소의 walk 폴더로
```

## 7. 아이폰 · 안드로이드 앱 (Capacitor 7)

```bash
npm run build
npx cap add ios          # 맥 + Xcode 필요
npx cap add android      # Android Studio 필요
npx cap sync
npx cap open ios         # 또는 npx cap open android
```

### iOS (애플워치 · 건강 앱)
1. Xcode → App 타깃 → Signing & Capabilities → **+ Capability → HealthKit** 추가
2. `ios/App/App/Info.plist` 에 추가:
```xml
<key>NSHealthShareUsageDescription</key>
<string>애플워치와 아이폰의 걸음 수·걸은 거리를 가족 순위와 기록에 보여주기 위해 사용해요.</string>
<key>NSHealthUpdateUsageDescription</key>
<string>걸음 기록을 건강 앱에 저장하지 않지만 시스템 요구로 필요해요.</string>
<key>NSLocationWhenInUseUsageDescription</key>
<string>걸으면서 지도 위 땅을 칠하기 위해 현재 위치를 사용해요.</string>
```
3. 애플워치 걸음은 아이폰 "건강" 앱으로 자동으로 모이므로 따로 워치 앱이 필요 없어요.
   (아이폰+워치 중복 기록은 앱이 기기별로 나눠 하루 최대값만 사용해 두 배로 세지 않아요.)

### Android (갤럭시워치 · Health Connect)
1. `android/app/src/main/AndroidManifest.xml` 의 `<manifest>` 안에:
```xml
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-feature android:name="android.hardware.location.gps" android:required="false" />
<queries>
  <package android:name="com.google.android.apps.healthdata" />
</queries>
```
2. 같은 파일 MainActivity `<activity>` 안에 (Health Connect 권한 설명 화면):
```xml
<intent-filter>
  <action android:name="androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE" />
</intent-filter>
```
`<application>` 안에 (안드로이드 14 이상):
```xml
<activity-alias android:name="ViewPermissionUsageActivity" android:exported="true"
    android:targetActivity=".MainActivity" android:permission="android.permission.START_VIEW_PERMISSION_USAGE">
  <intent-filter>
    <action android:name="android.intent.action.VIEW_PERMISSION_USAGE" />
    <category android:name="android.intent.category.HEALTH_PERMISSIONS" />
  </intent-filter>
</activity-alias>
```
3. 걸음·거리 Health 권한 선언은 플러그인(@capgo/capacitor-health)에 이미 들어 있어요.
4. `android/variables.gradle` 의 `minSdkVersion` 이 26 이상인지 확인
5. 갤럭시워치: 삼성 헬스 → 설정 → Health Connect → 걸음 수 "쓰기" 허용 → 앱에서 "걸음 수 읽기 허용하기"
6. 구글 플레이 출시 시 Health Connect 권한 사용 신고서(개인정보처리방침 URL 포함) 제출 필요

### 백그라운드 위치 (선택)
지금 버전은 앱이 화면에 켜져 있을 때 GPS로 땅을 칠해요. 주머니에 넣고 화면이 꺼진 상태에서도 칠하려면
`@capacitor-community/background-geolocation` 플러그인과 iOS `UIBackgroundModes: location`,
안드로이드 `ACCESS_BACKGROUND_LOCATION` + 포그라운드 서비스 설정이 추가로 필요합니다.
(걸음 수 자체는 워치 기록에서 가져오므로 화면이 꺼져 있어도 정확해요.)
