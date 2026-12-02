# precheck-web

PreCheck(개인정보 처리 검토 Assistant)의 웹 화면입니다. 담당자가 직원의 개인정보 처리 질문을 붙여 넣으면, 모자란 정보를 되묻고 판정·해야 할 일·근거·회신문을 보여 줍니다.

구조와 작업 규칙은 [CLAUDE.md](CLAUDE.md)에 있습니다.

## 시작하기

Node.js 22 이상과 pnpm이 필요합니다.

```bash
pnpm install
pnpm dev        # http://localhost:5173
```

화면은 서버 세 개를 부릅니다. 로그인부터 서버가 필요하므로 함께 띄웁니다.

| 서버 | 레포 | 포트 | 실행 |
| --- | --- | --- | --- |
| 1번 근거 검색·분류 | precheck-kb | 8000 | `uvicorn kb.main:app --port 8000` |
| 2번 세션 | precheck-session | 8001 | `uvicorn api:app --port 8001` |
| 3번 사내 현황·판정·로그인 | precheck-action | 8002 | `uvicorn app.api.main:app --port 8002` |

3번은 포트를 주지 않으면 8000으로 떠서 1번과 겹칩니다. 시연 계정은 precheck-action의 README에 있습니다.

서버 주소를 바꾸려면 `.env.example`을 `.env`로 복사해 고칩니다. `.env`가 없으면 위 로컬 주소를 씁니다.

## 스크립트

| 명령어 | 설명 |
| --- | --- |
| `pnpm dev` | 개발 서버 실행 |
| `pnpm build` | 타입 체크 후 빌드 (`dist/`) |
| `pnpm lint` | Oxlint 검사 (레이어 경계 포함) |
| `pnpm test` | vitest |
| `pnpm preview` | 빌드 결과 미리 보기 |

## 배포

`pnpm build`로 만든 `dist/`를 정적 파일로 올리고, 같은 주소의 `/api/session`, `/api/action`, `/api/kb`를 각 서버로 넘깁니다. 넘길 때 지켜야 할 조건(1번은 조회만 열기, API 문서 막기, 닿지 못할 때의 응답)은 [deploy/nginx.conf.example](deploy/nginx.conf.example)에 적어 두었습니다.

## 참고

- 린터는 ESLint 대신 Oxlint를 씁니다. 설정은 `.oxlintrc.json`에 있습니다.
- ESLint로 바꾸려면 TypeScript를 6.x로 내려야 합니다. typescript-eslint가 아직 TypeScript 7을 지원하지 않습니다.
