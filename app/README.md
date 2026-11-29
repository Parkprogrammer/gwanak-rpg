# SNU Online 앱 껍데기 (Capacitor)

게임 본체는 저장소 루트의 정적 사이트 그대로다. 이 폴더는 그 사이트를 안드로이드, 아이폰 앱으로 감싸는 껍데기만 담는다.
Pages 배포에서는 빠진다(`.github/workflows/pages.yml`의 `rm -rf ... app`). 스토어 제출 절차, 정책, 비용은 `docs/app-release.md`.

## 내 컴퓨터에서 빌드하기

준비물: Node 22 이상, 안드로이드는 Android Studio(Otter 2025.2.1 이상, SDK 36), 아이폰은 macOS + Xcode 26 이상.
(Capacitor 8 기준. 출처: https://capacitorjs.com/docs/updating/8-0 , 2026-11-29 확인)

```bash
git clone https://github.com/yj-yu/gwanak-rpg && cd gwanak-rpg/app
npm i                      # Capacitor와 플러그인 설치

npm run add:android        # android/ 만들기 + 권한, 버전 넣기 + 아이콘, 스플래시 생성 (처음 한 번)
npm run android            # 게임을 www/로 복사하고 Android Studio 열기 → ▶ 실행

npm run add:ios            # (맥에서) ios/ 만들기 + 위치 사용 이유 문구 + 아이콘 (처음 한 번)
npm run ios                # Xcode 열기 → Signing & Capabilities에서 Team 고르고 ▶ 실행
```

게임 코드를 고친 뒤에는 `npm run sync`(www 다시 복사 + 네이티브 프로젝트에 반영)만 다시 하면 된다.
`android/`, `ios/` 폴더는 한 번 만든 뒤 저장소에 커밋해 두는 것을 권한다(Capacitor 권장). 서명 열쇠는 `.gitignore`로 막혀 있다.

## 두 가지 방식

| 방식 | 설정 | 장점 | 단점 |
| --- | --- | --- | --- |
| **번들(기본)** | `webDir: "www"` (`npm run mode:bundle`) | 오프라인에서도 혼자 하기, 빠른 첫 화면, 심사에 유리 | 게임을 고칠 때마다 새 버전을 스토어에 올려야 앱에 반영 |
| 원격 URL | `server.url`에 GitHub Pages 주소 (`npm run mode:remote`) | push만 하면 앱도 바로 최신 | 인터넷 없으면 안 열림, 애플 4.2(웹사이트 포장) 거절 위험이 큼. 내부 시험용 |

- `build-www.mjs`는 Pages 배포와 똑같이 `?v=<커밋 8자리>`를 찍는다(브라우저 캐시 갈아 끼우기 규칙이 같다).
- 번들 방식에서 앱의 출처는 안드로이드 `https://localhost`, 아이폰 `capacitor://localhost`다. 멀티플레이 서버가 출처를 제한하고 있다면(Worker 변수 `ALLOWED_ORIGINS`) 이 두 출처를 더해야 함께하기가 붙는다. 지금 기본값은 제한 없음.
- 서비스 워커는 앱 안에서는 등록하지 않는다(`pwa.js`가 네이티브면 건너뜀). 오프라인은 www가 앱 안에 있어서 된다.

## 네이티브 쪽에서 하는 일 (`pwa.js`의 네이티브 부분)
- 상태 바: 게임 화면 위에 겹쳐 그리고 글자는 밝게. 화면 가장자리는 게임 CSS가 이미 `env(safe-area-inset-*)`로 노치, 둥근 모서리, 홈 막대를 피한다.
- 스플래시: 페이지 load 뒤 0.3초에 닫음(설정상 최대 4초).
- 안드로이드 뒤로 가기: 열린 창(카드, 시트, 대화창)이 있으면 Esc처럼 닫고, 현장 모드 페이지는 이전 페이지로, 아니면 2초 안에 한 번 더 누르면 앱을 내린다(종료 대신 최소화).
- 화면 방향: 세로, 가로 모두(게임이 둘 다 맞춰 그림). 아이패드는 전체 화면 전용(`UIRequiresFullScreen`).

## 권한 (`scripts/patch-native.mjs`가 넣음)
| 플랫폼 | 권한 | 이유 |
| --- | --- | --- |
| Android | `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION` | 현장 모드, 실제 위치 연동(켰을 때만, 화면에 떠 있을 때만) |
| Android | `VIBRATE` | 일부 미니게임 진동(`navigator.vibrate`) |
| Android | `INTERNET` | 템플릿 기본값, 함께하기 |
| Android | `uses-feature gps required=false` | GPS 없는 태블릿에도 설치되게 |
| iOS | `NSLocationWhenInUseUsageDescription` | 위와 같음(한국어+영어 한 문장) |
| iOS | `ITSAppUsesNonExemptEncryption=false` | HTTPS만 쓰므로 수출 규정 질문 건너뜀 |

카메라, 마이크, 연락처, 사진, 백그라운드 위치, 알림은 쓰지 않으므로 넣지 않는다. 나중에 푸시 알림을 넣으면 그때 추가.

알려진 점: 아이폰 WKWebView에서 위치를 처음 쓰면 앱 권한 창 뒤에 "localhost가 위치를 사용하려고 함" 창이 한 번 더 뜰 수 있다. 거슬리면 `@capacitor/geolocation` 플러그인으로 바꾸는 작업이 필요하다(field.js, field-link.js의 `navigator.geolocation` 부분).
안드로이드 15 이상(targetSdk 35+)은 화면 끝까지 그리기(edge-to-edge)가 강제되므로 첫 빌드에서 위, 아래 HUD가 상태 바나 제스처 막대에 가리지 않는지 실제 기기로 확인할 것.

## 아이콘과 스플래시
원본은 `app/assets/`(1024 아이콘, 전경, 배경, 2732 스플래시 밝은/어두운). `python3 tools/make_app_icons.py`로 다시 만들 수 있고(PWA 아이콘 `app-icons/`도 함께), `npm run assets`가 플랫폼별 크기를 만든다(`@capacitor/assets`).
그림은 관악산 능선과 빛알이다. 교표나 정문 모양은 넣지 않았다(학교 상징 사용 승인 문제는 `docs/app-release.md` 참고).

## 서명과 버전
- 버전은 `app/package.json`의 `version` 하나로 관리한다. 올린 뒤 `npm run patch`를 돌리면 안드로이드 `versionName`/`versionCode`, iOS `MARKETING_VERSION`/`CURRENT_PROJECT_VERSION`이 맞춰진다(빌드 번호 = 주*10000 + 부*100 + 수, 예: 0.1.0 → 100). 스토어는 빌드 번호가 늘 커져야 받는다.
- 안드로이드: Play App Signing을 쓴다. 올리기용 열쇠(upload key)만 내가 만든다:
  `keytool -genkey -v -keystore ~/snu-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000`
  Android Studio → Build → Generate Signed Bundle → AAB. 열쇠 파일과 비밀번호는 저장소 밖, 비밀번호 관리자에 둔다. 잃어버리면 Play Console에서 upload key 재설정 요청.
- iOS: Xcode의 Automatically manage signing + 내 Team. Product → Archive → Distribute App → App Store Connect.
