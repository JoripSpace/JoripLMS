<!-- joripcms:start -->

# JoripCMS 프로젝트 규칙

- 공개 프론트는 이 CMS 저장소와 별도 프로젝트 영역에서 관리한다.
- 프론트는 CMS DB나 `src/admin` 내부 모듈을 직접 import하지 않는다.
- 프론트는 `/api/cms/v1` 또는 공개 CMS SDK만 사용한다.
- 프로젝트 설정은 `cms/cms.config.ts`, 확장은 `cms/extensions/`에서 관리한다.
- `cms/generated/`는 직접 수정하지 않는다.
- 기존 migration은 수정하지 않고 새 forward-only migration을 추가한다.
- 비밀값을 소스, 설정, 문서 또는 로그에 기록하지 않는다.
- 완료 전에 `npm run cms:doctor`, `npm run typecheck`, `npm test`, `npm run build`를 실행한다.
- JoripSpace 템플릿 업데이트는 Git 이력 포함 설치에서만 지원한다.

<!-- joripcms:end -->

