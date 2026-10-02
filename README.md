# Jorip Admin template

Hono + Cloudflare Workers + D1 + R2로 독립 실행하는 관리자 템플릿이다. 다음 운영 영역을 바로 재사용할 수 있다.

- 관리자 인증, 역할·권한, 감사 로그
- 대시보드 UI와 관리자 설정
- 문의(컨택트폼), 답변·상태 이력
- 게시판, 게시글, 댓글 승인·스팸 처리
- 기능 구성(모듈 활성화/비활성화)
- 회원, 게시물, 미디어
- 상품·주문·결제 웹훅·환불·배송
- 강좌·차시·수강권·진도
- 아웃박스, 실패 이벤트 재시도, 정기 정리

## 로컬 개발

```powershell
npm install
npm run db:migrate
npm run dev
```

브라우저에서 `http://127.0.0.1:8787/admin/setup`을 열어 첫 최고 관리자 계정을 만든다. 이후 `/admin`에서 문의, 게시판·댓글, 설정, 기능 구성과 기존 회원·판매·교육 기능을 개발할 수 있다.

검증 명령은 `npm run typecheck`와 `npm run build`다. 로컬 Secret은 Git에서 제외된 `.dev.vars`에만 둔다.

`migrations/013_admin_template.sql`은 게시판 스키마·댓글·첨부·캡차·문의·답변 이력을 추가하고, 게시판은 설치 후 관리자 화면에서 직접 만든다. 기존 설치에 남아 있던 무변경 기본 시드는 `migrations/014_remove_default_boards.sql`에서 정리한다. `src/index.ts`, `src/site.ts`, `src/styles.ts`, `src/client.ts`가 실제 Worker에서 사용하는 관리자 템플릿 소스이며, `reference/`는 원본 결합 예시로 보존한다.

## 다른 프로젝트에서 사용

현재 저장소 루트에서 대상 디렉터리를 지정한다.

```powershell
npm run admin:export -- C:\work\new-site\admin-platform
```

내보낸 결과의 `src/`와 `migrations/`를 새 Hono 프로젝트에 합친 뒤 다음 작업을 한다.

1. `site-config.example.ts`를 `src/site-config.ts`로 복사하고 필요한 모듈만 선택한다.
   `adminTitle`과 `adminDescription`은 관리자 전용 텍스트다. 공개 사이트 로고 컴포넌트를 관리자 셸에 재사용하지 않는다.
2. `site-adapter.example.ts` 계약에 맞춰 새 사이트의 `src/site.ts`를 구현한다.
3. `register.example.ts`를 참고해 페이지와 API를 Hono 앱에 등록한다.
4. D1 `DB`, R2 `STORAGE`와 필수 Secret을 연결한다.
5. migration, 타입 검사, 테스트와 빌드를 통과시킨 뒤 배포한다.

`reference/`는 현재 세무사 사이트의 결합 예시일 뿐 그대로 배포하는 파일이 아니다. 공개 페이지 문구를 새 사이트에 복사하지 않는다. 템플릿 migration에는 users, posts, media, shop, lms와 운영 테이블만 포함하며 사이트별 문의·콘텐츠 테이블은 별도 migration으로 추가한다.

`009_shop_checkout.sql` 적용 뒤 재고·환불 트리거 9개를 반드시 확인한다. 마이그레이션 도구가 트리거 본문의 세미콜론을 분할하는 환경에서는 `src/modules/shop/schema.ts`가 첫 상점 상태 변경 전에 고정된 트리거만 멱등 설치한다.

백엔드 구현·검수 규칙은 [BACKEND_GUIDE.md](./BACKEND_GUIDE.md)를 따른다.

## 버전 관리

이 스타터는 런타임 공유 패키지가 아니라 복제 시점의 소스 스냅샷이다. 각 사이트는 독립 Worker·D1·R2와 migration 이력을 가진다. 공용 기능 개선은 먼저 기준 프로젝트에서 검증하고, 필요한 변경만 사이트별로 반영한다.
