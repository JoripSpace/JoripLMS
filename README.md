# Admin Platform Starter

Hono + Cloudflare Workers + D1 + R2용 관리자 백엔드 스타터다. 특정 사이트의 공개 페이지를 포함하지 않고 다음 공용 영역만 내보낸다.

- 관리자 인증, 역할·권한, 감사 로그
- 회원, 게시물, 미디어
- 상품·주문·결제 웹훅·환불·배송
- 강좌·차시·수강권·진도
- 아웃박스, 실패 이벤트 재시도, 정기 정리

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

토스페이먼츠 V2와 무통장입금 Provider가 구현되어 있다. 토스 Client Key는 관리자 결제·PG 화면에 저장하고 Secret Key는 JoripSpace Secret `TOSS_PAYMENTS_TEST_SECRET_KEY` 또는 `TOSS_PAYMENTS_LIVE_SECRET_KEY`로만 등록한다. 주문 금액과 재고는 항상 서버에서 다시 계산하며, 결제 완료는 서버 승인 또는 검증된 이벤트로만 확정한다.

쿠폰, 포인트, 주문 금액 조정과 알림 발송은 `019_shop_growth_extensions.sql`의 빈 스키마를 사용한다. 실제 정책/발송 사업자를 붙일 때는 `src/modules/shop/extensions.ts`의 `PromotionEngine`, `LoyaltyProvider`, `ShopNotificationProvider`, `ShipmentTrackingProvider` 계약을 구현한다. 연결 전에는 어떤 쿠폰·포인트·알림 레코드도 기본 생성되거나 자동 실행되지 않는다.

운영 시작 전에는 쇼핑몰 설정의 사업자 정보·정책 URL·배송 정책·증빙 정보를 채우고, 결제·PG 화면에서 테스트 결제를 승인·취소한 뒤 운영 키로 전환한다. PG 심사와 카드사 계약은 코드 배포와 별개이며 실제 사업자 계정으로 완료해야 한다.
