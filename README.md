# JoripLMS

JoripCMS를 사용하는 LMS 작업공간입니다. 기본 설정에서 강의, 회원, 미디어 관리를 사용할 수 있습니다.

```sh
npm ci
npm run db:migrate
npm run verify
npm run dev -- --ip 127.0.0.1
```

로컬 서버의 `/admin/setup`에서 최초 관리자를 설정합니다. `/`와 `/courses`에서 강의 목록을 확인할 수 있습니다. 로컬에서 예제 강의와 차시를 보려면 마이그레이션 후 `npm run db:demo`를 실행합니다. 예제 데이터는 운영 마이그레이션에 포함되지 않습니다.

수강생 프론트는 `frontend/`에서 관리하고 `/api/cms/v1`을 사용합니다. 운영에서 최초 관리자를 만들려면 프로젝트 Secret에 임의의 32~128자 영문·숫자·밑줄·하이픈으로 구성한 `ADMIN_SETUP_TOKEN`을 등록하고 `/admin/setup`에 입력합니다. 첫 계정을 만든 뒤에는 등록 화면이 닫히며 해당 Secret을 제거할 수 있습니다.

## 템플릿 미리보기

샘플 강좌와 자동 로그인 체험은 `JORIPLMS_SAMPLE_PREVIEW`를 `1`로 설정했을 때만 켜집니다. 일반 설치에서는 기본적으로 꺼져 있습니다.

로컬에서는 마이그레이션과 `npm run db:demo`를 실행한 뒤 `npm run dev -- --var JORIPLMS_SAMPLE_PREVIEW:1`로 시작합니다. 미리보기가 켜진 사이트의 첫 화면(`/`)이나 `/demo`를 열면 체험 수강생으로 로그인되어 내 강의 화면으로 이동합니다. 체험 세션은 한 시간 동안 유지되고, 샘플 강좌의 진도 저장과 차시 평가만 할 수 있습니다. 한국시간 매일 00시부터 새 체험 계정을 사용하므로 진도가 초기화됩니다.

`npm run db:demo`는 강의 표지와 로고를 로컬 저장소에 올리고, 6개 예제 차시에 [Vimeo 공식 샘플 영상](https://vimeo.com/76979871)을 연결합니다.

미리보기의 **관리자 체험** 링크 또는 `/admin/demo`에서 체험 관리자로 로그인할 수 있습니다. 한 시간 동안 관리자 화면에서 샘플 강의와 공개 차시를 조회할 수 있습니다. 회원 정보 열람, 운영 설정 변경, 콘텐츠 저장과 삭제에는 일반 관리자 계정이 필요합니다.

공개 미리보기 프로젝트에는 샘플 데이터만 넣고 `JORIPLMS_SAMPLE_PREVIEW`를 `1`로 설정합니다. 실제 서비스로 쓸 때는 이 값을 지우거나 `0`으로 바꿔 체험 로그인을 끕니다.

## JoripCMS 원본 안내

Hono + Cloudflare Workers + D1 + R2용 공통 CMS 템플릿이다. 프로젝트별 공개 프론트와 분리하여 설치·업데이트하며 다음 공용 영역을 제공한다.

- 관리자 인증, 역할·권한, 감사 로그
- 회원, 게시물, 미디어
- 상품·주문·결제 웹훅·환불·배송
- 강좌·차시·수강권·진도
- 설정 가능한 상담·행사 신청 양식과 접수 처리
- 아웃박스, 실패 이벤트 재시도, 정기 정리
- 버전형 `/api/cms/v1` Delivery API와 프론트용 타입 계약

이 저장소는 공개 프론트를 소유하지 않는다. 프로젝트별 프론트는 별도 JoripSpace 프로젝트나 별도 저장소에서 만들고, CMS의 공개 API만 사용한다.

## JoripSpace 템플릿으로 사용

나중에 템플릿 업데이트를 받으려면 반드시 Git 이력 포함 방식으로 설치한다. 파일 복사 전용 설치는 `joripspace template pull` 연결을 만들지 않는다.

권장 프로젝트 배치는 다음과 같다.

```text
project-cms/   이 템플릿으로 설치, JoripSpace template pull 대상
project-site/  프로젝트별 프론트, CMS 템플릿 비관리
```

프로젝트별 값은 `cms/cms.config.ts`, 프로젝트 전용 CMS 확장은 `cms/extensions/`에서 관리한다. 템플릿 관리 파일을 직접 수정해야 한다면 먼저 eject 상태로 전환하고 이후 자동 업데이트 보장이 중단됨을 기록한다.

공개 프론트는 다음 API를 기준으로 구현한다.

- `GET /api/cms/v1/site`
- `GET /api/cms/v1/boards`
- `GET /api/cms/v1/boards/:slug/posts`
- `GET /api/cms/v1/boards/:slug/posts/:postSlug`
- `GET /api/cms/v1/board-access`, `/api/cms/v1/boards/me`
- `GET /api/cms/v1/products`
- `GET /api/cms/v1/products/:slug`
- `GET /api/cms/v1/courses`, `/courses/:slug`, `/samples`
- `GET /api/cms/v1/courses/:slug/lessons/:id`, `/me/courses`
- `POST /api/cms/v1/me/enroll/:courseId`, `/me/progress/:courseId/:lessonId`
- `GET /api/cms/v1/forms`, `/forms/:slug`
- `POST /api/cms/v1/forms/:slug/submissions`

강좌는 과목·수준·강사·수강기간과 미리보기 차시를 설정할 수 있다. 회원별 차시 조회와 진도 기록은 수강권 및 기간을 확인한다. 한 상품에 여러 강좌를 연결할 수 있다. 상담·행사 양식은 항목, 개인정보 동의 안내, 신청 기간과 정원을 관리자에서 설정한다. 접수 내용은 암호화하며 중복 요청은 멱등키로 구분한다. 양식 제출에는 `Idempotency-Key` 헤더와 조회한 양식 버전·동의 여부·입력값이 필요하다.

기존 프로젝트에 적용할 때는 스키마와 마이그레이션 이력을 비교하고 `027_learning_delivery.sql`부터 `030_paid_board_access.sql`까지 필요한 파일을 순서대로 적용한다. 유료 게시판 접근을 사용하려면 `030_paid_board_access.sql`이 필요하다. LMS와 신청 양식은 각 모듈을 활성화해야 사용할 수 있다. 실제 운영에 필요한 개인정보 안내와 수집·보관 정책은 프로젝트에서 설정한다.

`npm run cms:doctor`는 템플릿 소유권 중첩, 필수 파일, Delivery API 연결과 migration 변경 여부를 검사한다.

## 기존 소스 내보내기 방식

현재 저장소 루트에서 대상 디렉터리를 지정한다.

```powershell
npm run admin:export -- C:\work\new-site\admin-platform
```

내보낸 결과의 `src/`와 `migrations/`를 새 Hono 프로젝트에 합친 뒤 다음 작업을 한다.

1. `site-config.example.ts`를 `src/site-config.ts`로 복사하고 필요한 모듈만 선택한다.
   `adminTitle`과 `adminDescription`은 관리자 전용 텍스트다. 공개 사이트 로고 컴포넌트를 관리자 셸에 재사용하지 않는다.
2. 공통 관리자 UI는 `src/admin/ui.ts`를 사용한다. 공개 프론트 UI를 `src/site.ts`에 합치지 않는다.
3. `register.example.ts`를 참고해 관리자 페이지·API와 Delivery API를 등록한다.
4. D1 `DB`, R2 `STORAGE`와 필수 Secret을 연결한다.
5. migration, 타입 검사, 테스트와 빌드를 통과시킨 뒤 배포한다.

`reference/`는 현재 세무사 사이트의 결합 예시일 뿐 그대로 배포하는 파일이 아니다. 공개 페이지 문구를 새 사이트에 복사하지 않는다. 템플릿 migration에는 users, posts, media, shop, lms, forms와 운영 테이블을 포함하며 사이트별 콘텐츠는 별도 migration으로 추가한다.

`009_shop_checkout.sql` 적용 뒤 재고·환불 트리거 9개를 반드시 확인한다. 마이그레이션 도구가 트리거 본문의 세미콜론을 분할하는 환경에서는 `src/modules/shop/schema.ts`가 첫 상점 상태 변경 전에 고정된 트리거만 멱등 설치한다.

백엔드 구현·검수 규칙은 [BACKEND_GUIDE.md](./BACKEND_GUIDE.md)를 따른다.

## 소유권과 버전 관리

`template.manifest.json`의 `ownership`이 템플릿 관리, 프로젝트 관리, 생성 경로를 구분한다. `site/**`, `frontend/**`, `cms/cms.config.ts`, `cms/extensions/**`는 템플릿이 덮어쓰지 않는다. migration은 append-only이며 충돌 시 자동 덮어쓰기 대신 중단하고 보고한다.

현재 공통 런타임은 파일 allowlist 기반으로 동기화한다. `src/index.ts`, 프로젝트 공개 UI·CSS·JavaScript와 프로젝트 설정은 공통 소스 동기화 대상이 아니다.

## 현재 기준 프로젝트와 갱신

현재 공통 CMS 구현의 기준 프로젝트는 `princetax`다. 이 저장소는 여러 프로젝트에 재사용할 CMS 도구와 참조 Worker를 보관하며, 세무사 프로젝트에서 검증된 공통 관리자 코드와 migration을 동기화한다.

```powershell
cd ..\jorip-tax-office-lee-jae-hong
npm run admin:sync -- ..\joripspace-admin --force
cd ..\joripspace-admin
npm run typecheck
npm run build
```

`src/site-config.ts`, `wrangler.jsonc`, 사이트 전용 migration과 Secret은 프로젝트별로 유지한다. 동기화된 공통 migration은 이미 적용된 파일을 수정하지 않고, 새 기능은 다음 번호의 forward-only migration으로 추가한다.

공통 CMS 기능을 이 저장소에서 수정한 경우에는 `princetax` 작업공간에서 역방향 동기화를 실행한다.

```powershell
npm run admin:pull -- --check
npm run admin:pull -- --force
npm run typecheck
npm run build
```

역방향 동기화 뒤에는 양쪽 저장소의 공통 코드가 같아진다. 사이트별 설정과 migration은 각 프로젝트의 소유 영역으로 남는다.

## 쇼핑몰 모듈

`shop`은 선택형 기능이며 신규 설치에서 자동으로 켜지거나 샘플 상품·카테고리·쿠폰을 만들지 않는다. 기능 구성에서 `shop`과 의존 모듈인 `media`를 활성화하면 상품·카테고리·옵션, 다상품 장바구니, 회원/비회원 주문, 재고 예약과 조정 이력, 배송, 취소·반품·교환·환불, 세금·증빙과 쇼핑몰 설정 화면을 사용할 수 있다.

토스페이먼츠 V2, 나이스페이 카드 결제, 무통장입금 Provider가 구현되어 있다. 각 PG의 가맹점 식별자는 관리자 결제·PG 화면에 저장하고 Secret Key는 JoripSpace Secret에만 등록한다 (`TOSS_PAYMENTS_TEST_SECRET_KEY`, `TOSS_PAYMENTS_LIVE_SECRET_KEY`, `NICEPAY_TEST_MERCHANT_KEY`, `NICEPAY_LIVE_MERCHANT_KEY`). 주문 금액과 재고는 항상 서버에서 다시 계산하며, 결제 완료는 서버 승인과 응답 서명 검증 뒤에만 확정한다.

게시판 설정의 **상품·유료 접근** 탭에서 상품을 연결하면, 해당 상품의 검증된 결제가 끝난 회원에게 게시판 이용권을 발급한다. 기간을 비우면 무제한이고, 1~3,650일을 지정하면 결제 시각부터 만료 시각을 계산한다. 이용권 상품은 로그인한 계정이 옵션 없이 한 개씩 구매해야 한다. 전액 환불 시 회수하고 부분 환불은 유지한다. 주문 항목에 구매 당시 연결·기간을 저장하므로 이후 상품 연결을 바꿔도 이미 결제된 주문 처리가 달라지지 않는다.

쿠폰, 포인트, 주문 금액 조정과 알림 발송은 `019_shop_growth_extensions.sql`의 빈 스키마를 사용한다. 실제 정책/발송 사업자를 붙일 때는 `src/modules/shop/extensions.ts`의 `PromotionEngine`, `LoyaltyProvider`, `ShopNotificationProvider`, `ShipmentTrackingProvider` 계약을 구현한다. 연결 전에는 어떤 쿠폰·포인트·알림 레코드도 기본 생성되거나 자동 실행되지 않는다.

운영 시작 전에는 쇼핑몰 설정의 사업자 정보·정책 URL·배송 정책·증빙 정보를 채우고, 결제·PG 화면에서 테스트 결제를 승인·취소한 뒤 운영 키로 전환한다. PG 심사와 카드사 계약은 코드 배포와 별개이며 실제 사업자 계정으로 완료해야 한다.

## 공통 CMS 기능 (2026-11)

관리자 UI와 기능에 사이트 이름·도메인·게시판 ID로 분기하지 않는다. 사이트 이름은 `cms/cms.config.ts`에서, 게시판 이름과 필드는 DB 설정에서 읽는다. 브랜드는 JoripCMS를 유지한다. 대시보드 바로가기는 활성 게시판 목록으로 생성된다.

- 첫 관리자 등록·로그인은 하나의 중앙 정렬 카드로 제공한다. 최초 계정은 원자적으로 한 번만 생성한다.
- 온보딩은 실제 기능 ID를 전송한다. 전체 기능 구성 변경은 최고 관리자만 가능하고 다른 관리자는 표시 이름만 설정한다.
- 비공개 첨부파일은 글 작성자 또는 콘텐츠 조회 권한이 있는 관리자만 접근한다. 임시 저장·예약 전 자료는 공개하지 않는다. 기능을 끄면 화면·API·첨부파일 접근을 함께 차단한다.
- 유료 게시판은 공개 게시판 목록에서 제외하고, 게시글·첨부파일·게시글에 연결된 미디어를 서버에서 이용권과 기간까지 확인한다. 보호 응답은 `private, no-store`로 반환한다. 공개 상품 연결은 `/api/cms/v1/board-access`, 로그인한 회원의 이용 가능 게시판은 `/api/cms/v1/boards/me`에서 읽는다. 구매·환불 후 목록과 글 API를 다시 요청하면 최신 권한이 적용된다.
- 게시판 입력 필드에 **웹 주소**(`url`)와 **영상 주소**(`video`) 유형을 제공한다. 영상은 YouTube·Vimeo의 개별 HTTPS 주소를 검증하며 필드 키나 게시판 ID에 의존하지 않는다. 기존 `text` 필드의 유형은 migration으로 명시적으로 변경할 수 있다.
- 공개 API는 모든 게시판의 공개 필드 값과 첨부파일을 반환한다. 비공개 필드, 임시 저장·비공개·승인 전·삭제 글은 제외한다.

```ts
import { createCmsClient, videoEmbed } from './src/cms/client.ts';
const cms = createCmsClient({ baseUrl: 'https://your-site.example' });
const posts = await cms.posts('research-notes', {
  fields: { release_year: '2030' },
  facets: ['release_year'],
  sortField: 'release_year',
  sortDirection: 'desc',
});
const post = await cms.post('research-notes', posts.data[0].slug);
// post.data.fields: 공개 커스텀 필드; post.data.attachments: 첨부파일 목록
// videoEmbed(post.data.fields.recording): 안전한 플레이어 URL, 미지원 주소이면 빈 문자열
```

HTTP 쿼리는 `field.<필드키>=값`, `facets=키1,키2`, `sortField=키`, `sortDirection=asc|desc`이다. 필터·정렬·선택값은 공개로 설정된 필드만 사용한다. 선택값 집계는 요청당 최대 8개 필드, 필드당 최대 200개 값(200자 이하)으로 제한한다. 숫자 필드는 숫자로 정렬한다.

### 기존 설치 업데이트

CMS migrations `025_runtime_compatibility.sql`, `026_invariant_triggers.sql`을 기존 DB에 순서대로 적용한 뒤 런타임을 업데이트한다. 누락됐던 공통 메타데이터·게시글 이력 테이블과 재고/환불 불변 조건을 추가하며, 계정·게시글을 초기화하지 않는다. 유료 게시판 접근을 사용한다면 기존 스키마 상태를 확인해 `030_paid_board_access.sql`도 적용한다. 기존 migration 파일을 수정하거나 재실행하지 않는다. 기존 프로젝트가 자체 migration 번호를 사용한다면 SQL 중복 여부를 확인하고 다음 번호로 가져간다.

`src/index.ts`는 호스트 통합 파일이어서 템플릿 자동 동기화에서 제외된다. 기존 설치에는 이번의 모듈 접근 검사, 최초 등록, 온보딩 권한 검사, 첨부파일 검사, 실제 게시판 이름 전달과 CSS nonce 처리를 함께 이식해야 한다. 새 설치는 이 저장소의 통합 코드를 사용한다. UI/필드/공개 API만 복사하고 권한 이식이 끝났다고 보고하지 않는다.
