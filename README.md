# 베이스 연습실 (데스크톱)

타브 편집, 실시간 채점, 레슨, 유튜브 플레이어롱이 들어 있는 베이스 연습 앱이에요.
Tauri 2로 맥과 윈도 앱을 같이 만들어요.

## 설치 파일 받기

1. 저장소의 **Actions** 탭 → 가장 최근 "앱 빌드 (맥·윈도)" 실행을 눌러요.
2. 아래 **Artifacts**에서 `bass-practice-mac`(.dmg) 또는 `bass-practice-windows`(.exe)를 받아요.

### 맥에서 처음 열 때
서명이 안 된 앱이라 처음엔 막혀요. 앱을 응용 프로그램 폴더로 옮긴 뒤
**시스템 설정 → 개인정보 보호 및 보안 → "그래도 열기"**를 눌러요.
그래도 "손상됨"이라고 나오면 터미널에서:

```
xattr -dr com.apple.quarantine "/Applications/베이스 연습실.app"
```

### 윈도에서 처음 열 때
SmartScreen 창이 뜨면 **추가 정보 → 실행**을 눌러요.

## 직접 빌드하기

Node 22와 Rust가 필요해요.

```
npm ci
npm run dev     # 개발 실행
npm run build   # 설치 파일 만들기
```

## 구조

- `dist/index.html`: 앱 화면 전체 (단일 HTML)
- `src-tauri/`: 데스크톱 껍데기. 화면을 `http://localhost:18765`로 띄워서 유튜브와 저장 데이터가 브라우저 버전처럼 동작해요.

## 다음 단계

- 오디오 입력·톤(EQ·컴프·드라이브·캐비닛)·판정 엔진을 Rust 네이티브(CoreAudio / WASAPI·ASIO)로 옮겨 지연 줄이기
