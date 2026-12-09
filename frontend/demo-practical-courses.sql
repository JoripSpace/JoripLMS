-- Additional text-based practice courses for the demo catalog only.
INSERT INTO courses (id, slug, title, description, status, access_type, subject, level, instructor, created_at, updated_at) VALUES
  ('demo-marketplace-operations', 'marketplace-operations', '쿠팡 판매 실전 · 첫 주문부터 배송·반품·재고까지', '<p>등록한 상품에 주문이 들어온 뒤 해야 할 일을 순서대로 연습합니다. 예시 주문으로 출고 체크리스트와 재발주표를 만드는 글 중심 실습입니다.</p>', 'published', 'paid', '창업·부업', '초급', 'JoripLMS', unixepoch()*1000-1000, unixepoch()*1000),
  ('demo-search-blog', 'search-blog', '검색으로 방문자가 들어오는 블로그 만들기', '<p>독자가 실제로 검색할 질문을 찾고, 한 주제에서 서로 다른 글 세 편을 기획합니다. 키워드 지도와 첫 글 초안을 완성하는 글 중심 실습입니다.</p>', 'published', 'free', '창업·부업', '입문', 'JoripLMS', unixepoch()*1000-2000, unixepoch()*1000),
  ('demo-ai-shop-support', 'ai-shop-support', 'AI로 쇼핑몰 문의 정리하고 답변 초안 만들기', '<p>가상의 고객 문의를 배송·교환·상품 질문으로 나누고, 확인된 정책을 바탕으로 답변 초안을 만듭니다. 담당자 검수까지 이어지는 응대 흐름을 설계합니다.</p>', 'published', 'paid', 'AI 활용', '초급', 'JoripLMS', unixepoch()*1000-3000, unixepoch()*1000),
  ('demo-auction-practice', 'auction-practice', '부동산 경매 입문 · 공고 읽기와 모의 입찰', '<p>가상의 경매 공고로 사건 기본정보를 옮기고, 서류마다 확인할 내용과 남은 질문을 나눠 정리합니다. 실제 입찰 없이 점검표를 만드는 글 중심 실습입니다.</p>', 'published', 'paid', '부동산·재테크', '입문', 'JoripLMS', unixepoch()*1000-4000, unixepoch()*1000),
  ('demo-affiliate-writing', 'affiliate-writing', '제휴마케팅 입문 · 비교 글 쓰고 클릭 추적하기', '<p>같은 예산의 독자가 고를 수 있는 두 제품을 비교합니다. 공통 비교 기준을 세우고 링크별 클릭을 기록하는 글 중심 실습입니다.</p>', 'published', 'paid', '창업·부업', '입문', 'JoripLMS', unixepoch()*1000-5000, unixepoch()*1000),
  ('demo-payday-budget', 'payday-budget', '월급날 돈 관리 · 한 달 현금흐름표 만들기', '<p>가상의 한 달 거래를 입금일과 출금일 기준으로 정리합니다. 고정비·생활비·저축을 구분하고 주별 잔액을 확인하는 글 중심 실습입니다.</p>', 'published', 'free', '부동산·재테크', '입문', 'JoripLMS', unixepoch()*1000-6000, unixepoch()*1000),
  ('demo-messenger-stickers', 'messenger-stickers', '내 캐릭터로 메신저 이모티콘 첫 세트 만들기', '<p>일상 대화에 쓸 캐릭터를 만들고 같은 그림체로 감정과 몸짓을 바꿉니다. 작은 화면에서도 읽히는 이모티콘 8종을 완성합니다.</p>', 'published', 'paid', '디자인', '입문', 'JoripLMS', unixepoch()*1000-7000, unixepoch()*1000),
  ('demo-pdf-ebook', 'pdf-ebook', '내 노하우를 10쪽짜리 PDF 전자책으로 만들기', '<p>한 독자의 한 가지 질문을 골라 목차, 예시, 실습 페이지를 만듭니다. 표지와 본문을 편집하고 모바일에서 읽을 수 있는 PDF로 내보냅니다.</p>', 'published', 'paid', '창업·부업', '입문', 'JoripLMS', unixepoch()*1000-8000, unixepoch()*1000)
ON CONFLICT(id) DO NOTHING;

WITH practice(course_id, sort_order, title, content) AS (VALUES
  ('demo-marketplace-operations', 1, '주문 한 건을 출고 목록에 올리기', '<p>주문번호, 옵션, 수량, 출고 예정일, 처리 상태를 열로 만듭니다. 텀블러 흰색 2개와 검정 1개가 주문됐다고 가정하고 옵션별 가용 수량을 확인하세요. 출고 확인 전에는 상태를 준비 중으로 기록합니다.</p><p><strong>실습</strong> 주문 두 건을 기록하고 주소 확인, 상품 검수, 송장 입력 중 어느 항목을 누가 확인하는지 체크리스트에 적으세요.</p>'),
  ('demo-marketplace-operations', 2, '반품 접수와 재판매 가능 여부 기록하기', '<p>반품 번호, 사유, 회수 상태, 검수 결과, 후속 조치를 별도 표에 적고 주문번호로 출고 기록과 연결합니다. 박스만 훼손된 상품과 본품이 파손된 상품을 구분하는 검수 기준을 세웁니다.</p><p><strong>실습</strong> 오배송과 단순 변심 두 사례를 처리해 보고 공급업체와 판매 담당자에게 남길 기록을 분리하세요.</p>'),
  ('demo-marketplace-operations', 3, '품절 전에 확인할 재발주표 만들기', '<p>예시 상품의 가용재고가 18개, 하루 평균 판매량이 3개, 보충 소요일이 5일이면 보충 기간의 예상 판매량은 15개입니다. 판매량이 달라질 때를 가정해 기준선을 비교합니다.</p><p><strong>실습</strong> 가용재고, 예상 판매량, 입고 예정 수량을 표에 넣고 재발주를 검토할 상품에 표시하세요.</p>'),
  ('demo-search-blog', 1, '검색할 사람이 던질 질문 찾기', '<p>주제부터 쓰기 전에 독자가 해결하려는 상황을 한 문장으로 적습니다. 예를 들어 텀블러를 고르는 사람은 용량 비교, 세척법, 교체 시점을 각각 다르게 검색할 수 있습니다.</p><p><strong>실습</strong> 잘 아는 주제 하나를 고르고 독자가 검색할 질문 5개를 적으세요. 각 질문 옆에 비교, 방법, 문제 해결 중 하나를 표시합니다.</p>'),
  ('demo-search-blog', 2, '같은 주제를 서로 다른 글 세 편으로 나누기', '<p>질문마다 답을 한 문장으로 써 보고 답이 겹치는 질문을 한 글로 합칩니다. 세 편의 제목 아래에 요약, 예시, 독자가 다음에 할 일을 각각 한 줄로 적습니다.</p><p><strong>실습</strong> 1차시의 질문을 세 글로 나누고 독자가 한 글에서 다음 글로 이동해야 할 위치를 표시하세요.</p>'),
  ('demo-search-blog', 3, '첫 글 발행 전 읽는 순서 점검하기', '<p>제목 바로 아래에서 질문에 답하고, 소제목에 설명과 예시를 나눕니다. 발행할 때 날짜와 글 주소를 기록해 두고, 조회나 클릭 기록을 볼 수 있다면 같은 기간끼리 비교합니다.</p><p><strong>실습</strong> 세 글의 초안을 작성한 뒤 첫 문단만 읽고도 질문의 답을 찾을 수 있는지 확인하세요.</p>'),
  ('demo-ai-shop-support', 1, '예시 문의를 처리 유형으로 나누기', '<p>실제 고객 정보 대신 가상의 문의를 사용합니다. 배송 위치 질문, 옵션 교환 요청, 재입고 질문을 예로 들고 각각 주문 조회, 정책 확인, 상품 정보 확인으로 분류하세요.</p><p><strong>실습</strong> 예시 문의 6개를 만들고 정답 유형과 답변에 필요한 확인 항목을 표에 적습니다.</p>'),
  ('demo-ai-shop-support', 2, '확인한 정책으로 답변 초안 만들기', '<p>AI에 문의 내용, 확인된 정책 문구, 필요한 응답 형식을 함께 제공합니다. 예시 형식은 분류, 확인할 항목, 답변 초안 세 줄입니다. 정책에 없는 날짜나 비용은 담당자 확인으로 남기게 합니다.</p><p><strong>실습</strong> 같은 교환 문의에 정책을 제공한 경우와 생략한 경우를 비교하고 초안이 달라지는 부분을 기록하세요.</p>'),
  ('demo-ai-shop-support', 3, '발송 전 사람이 확인하는 단계 붙이기', '<p>초안 상태를 생성됨, 확인 필요, 승인으로 나눕니다. 실제로 고객에게 나가는 메시지는 재고나 처리 기한을 다시 확인한 뒤 승인하도록 흐름을 그립니다.</p><p><strong>실습</strong> 정보가 모자란 배송 문의, 정책 예외 요청, 분류가 둘 이상인 문의를 넣고 세 건 모두 확인 단계로 들어가는지 검증하세요.</p>'),
  ('demo-auction-practice', 1, '가상 경매 공고에서 기본정보 옮기기', '<p>가상 사건번호와 주소, 물건 종류, 기일, 최저매각가격을 한 줄씩 기록합니다. 공고가 바뀔 수 있으므로 문서를 확인한 날짜도 별도 열에 남깁니다.</p><p><strong>실습</strong> 모의 공고에 두 개의 물건번호가 있다고 가정하고 물건별 행을 따로 만든 뒤 비어 있는 칸을 확인 필요로 표시하세요.</p>'),
  ('demo-auction-practice', 2, '서류 간 불일치와 질문을 따로 기록하기', '<p>가상의 공고, 현황조사 요약, 매각물건명세서 요약에서 주소와 점유 관련 설명을 찾아 대조합니다. 판단이 어려운 항목은 근거가 있는 정보와 확인이 필요한 질문으로 나눕니다.</p><p><strong>실습</strong> 문서 두 곳에 서로 다른 점유 내용이 있다고 가정하고 사실, 출처, 확인 질문을 각각 한 줄로 작성하세요.</p>'),
  ('demo-auction-practice', 3, '모의 입찰을 진행할지 판단 기록하기', '<p>가상의 예산표에 가격, 정리 비용 가정, 여유자금을 별도 칸에 둡니다. 법적 권리관계 등 스스로 확인하기 어려운 항목은 별도 질문으로 남겨, 확인 전에는 모의 결과를 보류로 기록합니다.</p><p><strong>실습</strong> 예산 안에 드는 가상 사례와 중요 정보가 비어 있는 사례를 비교하고 각각의 판단 근거를 한 문장으로 정리하세요.</p>'),
  ('demo-affiliate-writing', 1, '독자의 선택 기준 3가지 정하기', '<p>예시로 자전거 출퇴근용 물병을 비교합니다. 출퇴근 거리와 세척 습관처럼 독자의 상황을 먼저 적고, 무게·세척 편의·잠금 방식처럼 두 제품에 공통으로 적용할 기준을 정합니다.</p><p><strong>실습</strong> 제품 두 개를 골라 실제로 확인 가능한 정보와 아직 확인하지 못한 정보를 분리해 표를 만드세요.</p>'),
  ('demo-affiliate-writing', 2, '비교 글과 제휴 관계 표시 초안 쓰기', '<p>비교 기준마다 두 제품의 장점과 제약을 같은 순서로 적습니다. 직접 사용한 부분과 공개 사양을 확인한 부분을 구분합니다. 제휴 관계가 있다면 독자가 링크를 누르기 전에 알 수 있도록 글에 드러냅니다.</p><p><strong>실습</strong> 표 아래에 각 제품이 맞는 사용자 유형을 한 문장씩 적고 글을 처음 읽는 사람이 관계 표시를 찾을 수 있는지 점검하세요.</p>'),
  ('demo-affiliate-writing', 3, '링크별 클릭을 기록하는 표 만들기', '<p>사용하는 도구에서 구분할 수 있도록 글, 링크 위치, 날짜를 열로 둡니다. 테스트로 같은 제품의 상단과 하단 링크를 눌러 각각 어떤 기록으로 나타나는지 확인합니다.</p><p><strong>실습</strong> 7일치 예시 링크 클릭을 입력한 뒤 클릭이 적은 위치 한 곳을 골라 다음에 확인할 가설을 적으세요.</p>'),
  ('demo-payday-budget', 1, '통장 거래를 주별로 정리하기', '<p>입금과 출금이 실제로 일어나는 날짜로 한 달을 나눕니다. 가상 거래로 월급일, 월세 출금일, 카드 결제일을 먼저 옮기고 매주 시작 잔액을 적습니다.</p><p><strong>실습</strong> 이번 달 5일 급여 입금, 10일 월세, 18일 카드 결제의 가상 거래를 넣고 잔액이 가장 낮은 주를 찾으세요.</p>'),
  ('demo-payday-budget', 2, '고정비·생활비·저축을 다른 열로 보기', '<p>반복되는 고정비, 주마다 달라지는 생활비, 다른 통장으로 옮긴 저축을 구분합니다. 두 통장의 합계를 볼 때 통장 간 이체 두 건은 서로 짝지어 표시합니다.</p><p><strong>실습</strong> 예시 거래 10건을 분류하고 월초 잔액, 입금 합계, 출금 합계로 월말 잔액을 계산하세요.</p>'),
  ('demo-payday-budget', 3, '예상하지 못한 지출을 넣고 다음 달 계획 고치기', '<p>20만 원의 가상 수리비를 한 주에 넣고 잔액 변화를 확인합니다. 예상 금액과 실제 금액을 나란히 기록하면 어떤 지출을 다음 달부터 미리 반영할지 찾기 쉽습니다.</p><p><strong>실습</strong> 수리비가 발생한 경우와 발생하지 않은 경우의 잔액을 비교하고 다음 달 표에 반영할 항목을 하나 고르세요.</p>'),
  ('demo-messenger-stickers', 1, '대화에서 자주 쓰는 표현 8개 고르기', '<p>인사, 감사, 동의, 미안함처럼 메시지에서 자주 등장하는 상황을 적습니다. 상황을 전달하는 데 필요한 표정이나 동작을 한 가지씩 붙입니다.</p><p><strong>실습</strong> 안녕, 고마워, 좋아, 미안, 축하, 잠깐만, 힘내, 잘 자를 스티커 한 칸씩에 스케치하세요.</p>'),
  ('demo-messenger-stickers', 2, '표정이 달라도 같은 캐릭터로 보이게 그리기', '<p>눈의 위치, 몸통 비율, 윤곽선 굵기처럼 유지할 규칙을 세 가지로 정합니다. 감정마다 눈썹, 입, 자세를 바꿔도 기본 실루엣은 유지합니다.</p><p><strong>실습</strong> 가장 헷갈리기 쉬운 두 스케치를 골라 글자를 가리고도 구별되도록 자세나 소품을 수정하세요.</p>'),
  ('demo-messenger-stickers', 3, '작은 화면과 두 가지 배경에서 시험하기', '<p>완성한 그림을 줄여 채팅 화면에 나란히 놓고 밝은 배경과 어두운 배경에서 표정을 확인합니다. 모서리에 잘리는 요소와 작아서 읽히지 않는 글자는 정리합니다.</p><p><strong>실습</strong> 화면 테스트를 마친 8종을 개별 파일로 저장하고 세트 미리보기 한 장도 만든 뒤 표현이 겹치는 쌍을 점검하세요.</p>'),
  ('demo-pdf-ebook', 1, '한 독자의 한 질문을 책의 주제로 정하기', '<p>예를 들어 모든 쇼핑몰 노하우 대신 첫 출고 때 무엇을 확인해야 하는지 한 문장에 담습니다. 읽기 전 상태와 마지막 페이지에서 할 수 있어야 하는 행동을 각각 적습니다.</p><p><strong>실습</strong> 독자 한 명을 가정하고 해결할 질문 하나, 완성 목표 하나, 제외할 주제 두 가지를 쓰세요.</p>'),
  ('demo-pdf-ebook', 2, '10쪽 분량을 예시와 실습으로 나누기', '<p>예시 구성은 표지 1쪽, 목표와 목차 1쪽, 설명 4쪽, 따라 할 예시 2쪽, 체크리스트 1쪽, 정리 1쪽입니다. 설명 한 쪽에는 핵심 주장 하나만 둡니다.</p><p><strong>실습</strong> 10개 페이지의 제목과 그 페이지를 읽고 할 일을 한 줄씩 작성하고, 가장 먼저 완성할 예시 페이지를 고르세요.</p>'),
  ('demo-pdf-ebook', 3, 'PDF로 내보내고 작은 화면에서 확인하기', '<p>표지, 본문, 링크를 넣고 PDF로 내보냅니다. 휴대폰에서 본문을 확대하지 않고 읽을 수 있는지, 페이지 이동과 외부 링크가 의도대로 작동하는지 확인합니다.</p><p><strong>실습</strong> 배포 후보 PDF를 한 번 열어 목차, 줄바꿈, 페이지 번호, 링크를 점검하고 수정 목록을 남기세요.</p>')
)
INSERT INTO lessons (id, course_id, title, content, sort_order, status, is_preview, is_required, duration_seconds, created_at, updated_at)
SELECT course_id || '-practice-' || sort_order, course_id, title, content, sort_order, 'published', sort_order=1, 1,
       CASE sort_order WHEN 1 THEN 300 WHEN 2 THEN 420 ELSE 480 END, unixepoch()*1000, unixepoch()*1000
FROM practice WHERE true
ON CONFLICT(id) DO NOTHING;

WITH offers(id, course_id, price) AS (VALUES
  ('db3fa1c4c9c14085b9346920c2a44e3c', 'demo-marketplace-operations', 29000),
  ('05220e3230c448169e39b2ccdf4048ea', 'demo-ai-shop-support', 29000),
  ('68d0b6e240734965976855a90a884f32', 'demo-auction-practice', 29000),
  ('a191d1fba2fb49baac679bf91d052074', 'demo-affiliate-writing', 19000),
  ('7d84773dd36a4ac38c3c0a7507506568', 'demo-messenger-stickers', 19000),
  ('d862a04ed5cf4de5895d835cc4ea2f49', 'demo-pdf-ebook', 19000)
)
INSERT INTO products (id, slug, name, description, price, status, catalog_type, taxable, created_at, updated_at)
SELECT o.id, c.slug, c.title, replace(replace(c.description, '<p>', ''), '</p>', ''), o.price, 'active', 'vod', 0, unixepoch()*1000, unixepoch()*1000
FROM offers o JOIN courses c ON c.id=o.course_id WHERE c.access_type='paid'
ON CONFLICT(id) DO NOTHING;

INSERT INTO product_vod_details (product_id, is_pass)
SELECT id, 0 FROM products WHERE id IN ('db3fa1c4c9c14085b9346920c2a44e3c','05220e3230c448169e39b2ccdf4048ea',
  '68d0b6e240734965976855a90a884f32','a191d1fba2fb49baac679bf91d052074','7d84773dd36a4ac38c3c0a7507506568','d862a04ed5cf4de5895d835cc4ea2f49')
ON CONFLICT(product_id) DO NOTHING;

INSERT INTO course_products (course_id, product_id, created_at)
SELECT c.id, p.id, unixepoch()*1000 FROM products p JOIN courses c ON c.slug=p.slug
WHERE p.id IN ('db3fa1c4c9c14085b9346920c2a44e3c','05220e3230c448169e39b2ccdf4048ea','68d0b6e240734965976855a90a884f32',
  'a191d1fba2fb49baac679bf91d052074','7d84773dd36a4ac38c3c0a7507506568','d862a04ed5cf4de5895d835cc4ea2f49')
ON CONFLICT(course_id, product_id) DO NOTHING;

INSERT INTO posts (slug, board, type, title, excerpt, body, published, status, visibility, approval_status, created_at, updated_at, published_at)
VALUES ('lms-practical-courses', 'notice', 'post', '새 강의 8개 · 창업부터 부동산·재테크까지', '블로그 글, 주문 체크리스트, 경매 점검표처럼 실습 결과물 하나를 완성해 보세요.',
  '<p>첫 주문부터 부동산 모의 입찰, 이모티콘과 전자책까지 직접 따라 해보는 실습 강의 8개가 열렸습니다. 각 강의의 1차시는 미리 볼 수 있습니다.</p><h2>창업·부업</h2><ul><li><a href="https://joriplms.joripspace.run/courses/marketplace-operations">쿠팡 판매 실전</a></li><li><a href="https://joriplms.joripspace.run/courses/search-blog">검색으로 방문자가 들어오는 블로그 만들기</a> · 무료</li><li><a href="https://joriplms.joripspace.run/courses/affiliate-writing">제휴마케팅 입문</a></li><li><a href="https://joriplms.joripspace.run/courses/pdf-ebook">10쪽짜리 PDF 전자책 만들기</a></li></ul><h2>부동산·재테크</h2><ul><li><a href="https://joriplms.joripspace.run/courses/auction-practice">부동산 경매 입문</a></li><li><a href="https://joriplms.joripspace.run/courses/payday-budget">월급날 돈 관리</a> · 무료</li></ul><h2>AI 활용·디자인</h2><ul><li><a href="https://joriplms.joripspace.run/courses/ai-shop-support">AI로 쇼핑몰 문의 정리하기</a></li><li><a href="https://joriplms.joripspace.run/courses/messenger-stickers">메신저 이모티콘 첫 세트 만들기</a></li></ul>',
  1, 'published', 'public', 'approved', unixepoch()*1000, unixepoch()*1000, unixepoch()*1000)
ON CONFLICT(slug) DO NOTHING;
