# mes-frontend-final

강의 최종 프론트엔드 프로젝트입니다.  
Vite 기반으로 개발되었으며, Fetch API로 백엔드와 통신하고 Chart.js 및 D3를 활용해 데이터를 시각화합니다.

---

## 실행 위치

반드시 **frontend 경로(프로젝트 루트)** 로 이동해서 실행해야 합니다.

```bash
cd frontend
```

---

## 사전 준비 사항

아래 항목이 로컬 환경에 설치되어 있어야 합니다.

- Node.js (권장: LTS 버전)
- npm (Node.js 설치 시 함께 설치됨)

버전 확인:
```bash
node -v
npm -v
```

---

## 설치 및 실행

의존성 설치:
```bash
npm install
```

개발 서버 실행 (Vite):
```bash
npm run dev
```

터미널에 출력되는 로컬 주소(예: http://localhost:5173)로 접속합니다.

---

## 폴더 구조 설명

```text
frontend
├─ node_modules/        # npm 의존성 (Git 관리 대상 아님)
├─ public/              # 정적 리소스 (아이콘, 이미지 등)
├─ src/
│  ├─ api.js            # 백엔드 API 호출 (Fetch API)
│  ├─ charts.js         # Chart.js 기반 차트 로직
│  ├─ counter.js        # 생산량/카운트 관련 상태 처리
│  ├─ d3-sunburst.js    # D3.js Sunburst 차트 시각화
│  ├─ main.js           # 진입점(entry point)
│  ├─ render.js         # 화면 렌더링 로직
│  ├─ state.js          # 전역 상태 관리
│  ├─ utils.js          # 공통 유틸 함수
│  └─ style.css         # 전체 스타일 정의
├─ .gitignore           # Git 제외 파일 설정
├─ index.html           # 메인 HTML 파일
├─ package.json         # 프로젝트 설정 및 스크립트
├─ package-lock.json    # 의존성 고정 파일
└─ vite.config.js       # Vite 설정 파일
```

---

## 주요 사용 기술

- **Vite**: 개발 서버 및 번들링
- **Fetch API**: 백엔드 통신
- **Chart.js**: 라인/바 차트 시각화
- **D3.js**: Sunburst 차트 시각화

---

## 레퍼런스

- Fetch API (MDN)  
  https://developer.mozilla.org/ko/docs/Web/API/Fetch_API/Using_Fetch

- Color Palette  
  https://colorhunt.co/palette/3674b5578fcaa1e3f9d1f8ef

- Chart.js  
  https://www.chartjs.org/
