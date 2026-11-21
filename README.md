# precheck-web

React + TypeScript + Vite 기반 웹 프로젝트입니다.

## 기술 스택

- React 19
- TypeScript 7
- Vite 8
- Oxlint
- pnpm

## 시작하기

Node.js 22 이상과 pnpm이 필요합니다.

```bash
pnpm install
pnpm dev
```

## 스크립트

| 명령어 | 설명 |
| --- | --- |
| `pnpm dev` | 개발 서버 실행 |
| `pnpm build` | 타입 체크 후 프로덕션 빌드 (`dist/`) |
| `pnpm lint` | Oxlint 검사 |
| `pnpm preview` | 빌드 결과물 로컬 미리보기 |

## 참고

- 린터는 ESLint 대신 Oxlint를 사용합니다. 설정은 `.oxlintrc.json`에 있습니다.
- ESLint로 바꾸려면 TypeScript를 6.x로 내려야 합니다. typescript-eslint가 아직 TypeScript 7을 지원하지 않습니다.
