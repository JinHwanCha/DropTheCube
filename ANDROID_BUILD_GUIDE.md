# Drop the Cube - Android 앱 빌드 가이드

이 가이드는 Drop the Cube HTML5 게임을 Android 네이티브 앱으로 빌드하고 실행하는 방법을 설명합니다.

## 사전 요구사항

### 필수 설치
1. **Node.js** (v18 이상)
2. **Android Studio** (최신 버전 권장)
   - 다운로드: https://developer.android.com/studio
3. **Java Development Kit (JDK 17)**
   - Android Studio와 함께 설치됨

### Android Studio 설정
1. Android Studio 설치 후 실행
2. **SDK Manager** 열기 (Tools > SDK Manager)
3. 다음 항목 설치:
   - Android SDK Platform-Tools
   - Android SDK Build-Tools (최신 버전)
   - Android 13 (API 33) 또는 최신 SDK
4. **에뮬레이터 설정** (선택사항):
   - AVD Manager에서 가상 기기 생성

### 환경 변수 설정
```powershell
# Windows PowerShell에서 실행
[Environment]::SetEnvironmentVariable("ANDROID_HOME", "$env:LOCALAPPDATA\Android\Sdk", "User")
[Environment]::SetEnvironmentVariable("PATH", "$env:PATH;$env:LOCALAPPDATA\Android\Sdk\platform-tools", "User")
```

## 프로젝트 구조

```
DropTheCube/
├── android/                 # Android 네이티브 프로젝트
│   └── app/
│       └── src/main/
│           ├── assets/      # 빌드된 웹 앱
│           ├── java/        # Android Java 코드
│           └── res/         # 리소스 (아이콘, 스플래시 등)
├── src/                     # 소스 코드
├── dist/                    # 빌드된 웹 앱
├── capacitor.config.ts      # Capacitor 설정
└── package.json
```

## 빌드 명령어

### 개발 빌드

```bash
# 웹 앱 빌드 + Android 동기화
npm run android:build

# Android Studio에서 프로젝트 열기
npm run android:open
```

### 개별 명령어

```bash
# 1. 웹 앱만 빌드
npm run build

# 2. Android에 복사
npm run cap:copy

# 3. 플러그인 동기화
npm run cap:sync

# 4. Android Studio에서 열기
npm run cap:open:android
```

## Android Studio에서 실행

1. `npm run android:open` 실행
2. Android Studio가 열리면 Gradle 동기화 대기
3. 에뮬레이터 또는 실제 기기 선택
4. **Run** (▶️) 버튼 클릭

### 실제 기기에서 테스트

1. 안드로이드 폰 설정:
   - 설정 > 개발자 옵션 > USB 디버깅 활성화
   - (개발자 옵션이 없으면: 설정 > 휴대전화 정보 > 빌드 번호 7회 탭)
2. USB로 PC 연결
3. Android Studio에서 기기 선택 후 실행

## APK 빌드 (릴리스)

### 1. 서명 키 생성 (최초 1회)

```bash
keytool -genkey -v -keystore release-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias dropthecube
```

### 2. 릴리스 빌드

Android Studio에서:
1. **Build > Generate Signed Bundle / APK**
2. **APK** 선택
3. 키스토어 선택 및 비밀번호 입력
4. **release** 빌드 타입 선택
5. 빌드 완료 후 `android/app/release/app-release.apk` 생성

## 앱 설정 변경

### 앱 이름 변경
파일: `android/app/src/main/res/values/strings.xml`
```xml
<string name="app_name">Drop the Cube</string>
```

### 앱 ID 변경
파일: `capacitor.config.ts`
```typescript
appId: 'com.dropthecube.app'
```
변경 후 `npm run cap:sync` 실행

### 앱 아이콘 변경
- `android/app/src/main/res/mipmap-*` 폴더의 이미지 교체
- 또는 Android Studio의 Asset Studio 사용:
  1. res 폴더 우클릭 > New > Image Asset
  2. Launcher Icons 선택
  3. 이미지 업로드 및 적용

### 스플래시 화면 변경
- `android/app/src/main/res/drawable/splash.png` 교체
- 또는 `android/app/src/main/res/drawable-*` 폴더별 이미지 교체

## 주요 Capacitor 플러그인

이 프로젝트에서 사용하는 네이티브 기능:

| 플러그인 | 기능 |
|---------|------|
| @capacitor/app | 앱 라이프사이클, 뒤로가기 버튼 |
| @capacitor/status-bar | 상태바 스타일 |
| @capacitor/splash-screen | 스플래시 화면 |
| @capacitor/keyboard | 키보드 이벤트 |
| @capacitor/haptics | 진동 피드백 |

## 문제 해결

### Gradle 동기화 실패
```bash
cd android
./gradlew clean
cd ..
npm run cap:sync
```

### SDK 버전 오류
`android/app/build.gradle`의 SDK 버전 확인:
```gradle
android {
    compileSdkVersion 34
    defaultConfig {
        minSdkVersion 22
        targetSdkVersion 34
    }
}
```

### 웹 앱이 표시되지 않음
```bash
npm run build
npm run cap:copy
npm run cap:sync
```

### 인터넷 연결 안됨 (Supabase 연동)
`android/app/src/main/AndroidManifest.xml` 확인:
```xml
<uses-permission android:name="android.permission.INTERNET" />
```

## 환경 변수 (.env)

Supabase 연동을 위한 환경 변수:
```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## Play Store 배포

1. Google Play Console 계정 생성 ($25)
2. 앱 서명 키 등록
3. AAB 파일 빌드 (APK 대신):
   - Build > Generate Signed Bundle / APK > Android App Bundle
4. Play Console에 업로드
5. 스토어 등록 정보 작성 (스크린샷, 설명 등)
6. 검토 제출

---

## 빠른 시작 요약

```bash
# 1. 의존성 설치
npm install

# 2. Android 빌드
npm run android:build

# 3. Android Studio 열기
npm run android:open

# 4. Android Studio에서 Run 버튼 클릭
```

Happy Gaming! 🎮
