# 파인템(Finetem) 기업 소개 사이트

누구나 제품 기획을 올리고 펀딩을 받을 수 있는 플랫폼, 파인템의 기업 소개 사이트입니다.
정적 HTML/CSS/JS로 작성되어 있으며 별도의 빌드 도구가 필요 없습니다.

## 구성

```
.
├── index.html        # 홈
├── about.html         # 회사 소개
├── service.html       # 서비스 소개
├── projects.html      # 프로젝트·사례
├── contact.html       # 문의
├── assets/
│   ├── css/style.css  # 공통 스타일(디자인 토큰 포함)
│   ├── js/main.js     # 공통 인터랙션(모바일 내비게이션, 스크롤 모션, FAQ, 문의 폼)
│   └── images/        # 로고·파비콘·사진 등 (현재 플레이스홀더 상태)
└── docs/              # 기획/브리프 등 작업 문서
```

## 로컬 실행

빌드 과정이 없으므로 정적 파일 서버로 바로 확인할 수 있습니다.

```bash
# Python이 설치되어 있다면
python3 -m http.server 8000

# 또는 Node.js가 설치되어 있다면
npx --yes serve .
```

브라우저에서 `http://localhost:8000` 접속 후 확인합니다. (`file://`로 직접 열어도 대부분 동작하지만, 로컬 서버 사용을 권장합니다.)

## 빌드

별도 빌드 과정이 없습니다. HTML/CSS/JS 파일을 그대로 배포하면 됩니다.

## 배포

**현재 배포 주소**: https://fliklab.github.io/claude-finetem-web/

GitHub Pages로 배포되어 있으며, `main` 브랜치 루트(`/`)를 그대로 서빙합니다(별도 빌드 없음).
`main`에 푸시하면 자동으로 반영됩니다.

```bash
git push origin main
```

GitHub Pages 설정은 저장소의 Settings → Pages에서 확인/변경할 수 있습니다
(`gh api repos/fliklab/claude-finetem-web/pages`로도 조회 가능).

다른 정적 호스팅 서비스(Netlify, Vercel, Cloudflare Pages 등)로 옮기고 싶다면, 저장소를 연결하고
빌드 명령 없이 저장소 루트를 배포 디렉터리로 지정하면 됩니다.

## 편집 패널 (미리보기 전용)

주소 끝에 `?edit=1`을 붙여 접속하면 좌측 하단에 "편집" 버튼이 나타나, 화면에서 제목/본문/버튼
문구와 글꼴·글자 크기·버튼 스타일을 바로 바꿔보고 변경사항을 텍스트로 복사할 수 있습니다.
자세한 사용법은 [docs/edit-panel.md](docs/edit-panel.md) 참고.

## 확인이 필요한 항목 (미확정 사실)

실제 운영 전 아래 항목을 확정해 반영해야 합니다. 사이트 내 `확인 필요` 배지로 표시되어 있습니다.

- 로고 이미지, 파비콘 (현재 텍스트 워드마크 및 임시 SVG 아이콘 사용 중)
- 첫 화면 이미지, 본문(팀/사례) 이미지
- 회사 연락처(이메일/전화/주소/운영시간), 사업자등록번호
- 수수료, 정산 주기, 프로젝트 심사 기준
- 팀 소개 정보
- 프로젝트·사례 페이지의 실제 사례 콘텐츠
- 문의 폼 제출 대상(이메일 주소 또는 API 엔드포인트), 스팸 방지 설정

자세한 기획 배경은 [docs/brief.md](docs/brief.md)를 참고하세요.
