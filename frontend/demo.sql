-- Sample catalog for demo databases.
INSERT OR IGNORE INTO courses
  (id, slug, title, description, status, access_type, subject, level, instructor, created_at, updated_at)
VALUES
  ('demo-design', 'design-system-basics', '디자인 시스템 기초', '<p>반복해서 사용할 수 있는 화면 구성 요소를 설계하고, 팀이 공유할 UI 규칙을 만들어 봅니다.</p>', 'published', 'free', '디자인', '입문', '한서윤', 4, 4),
  ('demo-web', 'web-publishing-basics', '웹 퍼블리싱 입문', '<p>HTML과 CSS로 문서의 구조를 만들고, 여러 화면 크기에 대응하는 레이아웃을 연습합니다.</p>', 'published', 'free', '개발', '입문', '김도현', 3, 3),
  ('demo-data', 'practical-data-visualization', '실무 데이터 시각화', '<p>데이터에 맞는 차트를 고르고, 읽는 사람이 핵심을 쉽게 찾도록 표현하는 방법을 익힙니다.</p>', 'published', 'free', '업무 활용', '초급', '이지연', 2, 2),
  ('demo-automation', 'work-automation', '업무 자동화 시작하기', '<p>반복 업무를 작은 단계로 정리하고 입력, 처리, 결과를 연결하는 흐름을 설계합니다.</p>', 'published', 'free', '업무 활용', '입문', '박지훈', 1, 1);

UPDATE courses SET image_key = CASE id
  WHEN 'demo-design' THEN 'site/demo/course-cover-design-system-basics-00ab86292f.webp'
  WHEN 'demo-web' THEN 'site/demo/course-cover-web-publishing-basics-0ad822cf6f.webp'
  WHEN 'demo-data' THEN 'site/demo/course-cover-practical-data-visualization-4531a49f6b.webp'
  WHEN 'demo-automation' THEN 'site/demo/course-cover-work-automation-5194d920c4.webp'
END
WHERE (id, slug) IN (
  ('demo-design', 'design-system-basics'),
  ('demo-web', 'web-publishing-basics'),
  ('demo-data', 'practical-data-visualization'),
  ('demo-automation', 'work-automation')
);

INSERT OR IGNORE INTO lessons
  (id, course_id, title, content, sort_order, status, is_required, is_preview, duration_seconds, created_at, updated_at)
VALUES
  ('demo-design-preview', 'demo-design', '디자인 시스템이란?', '<p>디자인 시스템은 반복되는 판단을 줄이기 위한 공유 도구입니다. 버튼이나 입력창처럼 자주 쓰는 구성 요소와 사용 규칙을 함께 정리합니다.</p><p>자주 사용하는 앱에서 같은 역할을 맡지만 다르게 보이는 버튼을 찾아보세요. 어떤 차이가 필요한지 생각해 보세요.</p>', 1, 'published', 0, 1, 480, 1, 1),
  ('demo-design-components', 'demo-design', '컴포넌트 설계', '<p>컴포넌트는 재사용 가능한 UI 단위입니다. 역할을 먼저 정의한 다음 기본 상태, 비활성 상태, 키보드 초점 상태를 정리합니다.</p>', 2, 'published', 1, 0, 840, 1, 1),
  ('demo-design-patterns', 'demo-design', '패턴과 변형 관리', '<p>사용자의 목적이나 화면 맥락이 달라질 때 어떤 변형이 필요한지 판단해 봅니다.</p>', 3, 'published', 1, 0, 720, 1, 1),
  ('demo-web-markup', 'demo-web', 'HTML 문서의 구조', '<p>제목과 문단으로 내용을 구분하고, 링크에는 이동할 위치를 설명하는 문구를 붙입니다.</p>', 1, 'published', 1, 1, 420, 1, 1),
  ('demo-data-chart', 'demo-data', '질문에 맞는 차트', '<p>크기를 비교할 때는 막대, 시간에 따른 변화를 볼 때는 선을 먼저 고려해 봅니다.</p>', 1, 'published', 1, 1, 360, 1, 1),
  ('demo-automation-input', 'demo-automation', '반복 업무에서 입력 찾기', '<p>업무가 시작되는 사건과 필요한 정보, 최종 결과를 적고 세 항목을 연결해 봅니다.</p>', 1, 'published', 1, 1, 360, 1, 1);

UPDATE lessons SET video_url = 'https://vimeo.com/76979871', duration_seconds = 62
WHERE archived = 0 AND (id, course_id) IN (
  ('demo-design-preview', 'demo-design'),
  ('demo-design-components', 'demo-design'),
  ('demo-design-patterns', 'demo-design'),
  ('demo-web-markup', 'demo-web'),
  ('demo-data-chart', 'demo-data'),
  ('demo-automation-input', 'demo-automation')
);

INSERT INTO site_settings (setting_key,setting_value,updated_at) VALUES
  ('enabled_modules','["dashboard","users","lms","media","audit","modules","settings","shop","posts","inquiries","forms"]',unixepoch()*1000),
  ('shop_operating_status','open',unixepoch()*1000)
ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value,updated_at=excluded.updated_at;

INSERT OR IGNORE INTO courses
  (id,slug,title,description,status,access_type,subject,level,instructor,duration_days,created_at,updated_at)
VALUES
  ('demo-components','component-workshop','컴포넌트 실무','<p>버튼, 입력창, 카드의 상태와 변형을 정리하고 팀에서 함께 관리하는 컴포넌트 문서를 만듭니다.</p>','published','paid','디자인','초급','한서윤',30,6,6),
  ('demo-web-lab','web-production-lab','웹 제작 실습','<p>작은 소개 페이지를 만들며 시맨틱 HTML, 반응형 레이아웃과 접근성을 적용합니다.</p>','published','paid','개발','초급','김도현',30,5,5);

UPDATE courses SET image_key=CASE id
  WHEN 'demo-components' THEN 'site/demo/course-cover-component-workshop-2df9057963.webp'
  WHEN 'demo-web-lab' THEN 'site/demo/course-cover-web-production-lab-23812a5ca7.webp'
END
WHERE (id,slug) IN (('demo-components','component-workshop'),('demo-web-lab','web-production-lab'));

INSERT OR IGNORE INTO lessons
  (id,course_id,title,content,sort_order,status,is_required,is_preview,video_url,duration_seconds,created_at,updated_at)
VALUES
  ('demo-components-intro','demo-components','컴포넌트 요구사항 정리','<p>자주 반복되는 요소를 모아 상태와 사용 목적을 구분합니다.</p>',1,'published',0,1,'https://vimeo.com/76979871',62,1,1),
  ('demo-components-states','demo-components','상태와 변형 설계','<p>버튼을 기준으로 기본, 포커스, 비활성 상태를 정의합니다.</p>',2,'published',1,0,'https://vimeo.com/76979871',62,2,2),
  ('demo-web-lab-intro','demo-web-lab','페이지 구조 그리기','<p>방문자가 읽는 순서에 맞춰 머리글과 본문, 탐색 링크를 배치합니다.</p>',1,'published',0,1,'https://vimeo.com/76979871',62,1,1),
  ('demo-web-lab-responsive','demo-web-lab','반응형 페이지 완성','<p>그리드와 이미지 비율을 조정하고 작은 화면에서 조작 순서를 점검합니다.</p>',2,'published',1,0,'https://vimeo.com/76979871',62,2,2);

INSERT OR IGNORE INTO products
  (id,slug,name,description,price,status,catalog_type,taxable,created_at,updated_at)
VALUES
  ('36f1a8d5b3814096869009216475f00a','component-workshop','컴포넌트 실무','버튼·입력창·카드를 설계하고 팀에서 사용할 컴포넌트 문서를 만듭니다.',19000,'active','vod',0,1,1),
  ('91bfc350811a4b6da9be843b75dfb017','ui-starter-pass','UI 실무 스타터 수강권','컴포넌트 실무와 웹 제작 실습을 한 번에 시작하세요.',39000,'active','vod',0,2,2);

UPDATE products SET image_key=CASE slug
  WHEN 'component-workshop' THEN 'site/demo/course-cover-component-workshop-2df9057963.webp'
  WHEN 'ui-starter-pass' THEN 'site/demo/course-cover-web-production-lab-23812a5ca7.webp'
END
WHERE (id,slug) IN (('36f1a8d5b3814096869009216475f00a','component-workshop'),
                    ('91bfc350811a4b6da9be843b75dfb017','ui-starter-pass'));

INSERT OR IGNORE INTO product_vod_details (product_id,duration_days,is_pass) VALUES
  ('36f1a8d5b3814096869009216475f00a',30,0),('91bfc350811a4b6da9be843b75dfb017',30,1);

INSERT OR IGNORE INTO course_products (course_id,product_id,created_at) VALUES
  ('demo-components','36f1a8d5b3814096869009216475f00a',1),
  ('demo-components','91bfc350811a4b6da9be843b75dfb017',2),
  ('demo-web-lab','91bfc350811a4b6da9be843b75dfb017',2);

UPDATE courses SET description=CASE id
  WHEN 'demo-design' THEN '<p>반복해서 사용할 수 있는 화면 구성 요소를 설계하고 팀이 공유할 UI 규칙을 만들어 봅니다.</p><h2>이 강의에서 배우는 것</h2><ul><li>화면마다 반복되는 문제를 디자인 규칙으로 정리합니다.</li><li>버튼과 입력창의 역할과 상태를 나눕니다.</li><li>상황에 따라 변형을 고를 수 있는 패턴을 만듭니다.</li></ul>'
  WHEN 'demo-web' THEN '<p>HTML과 CSS로 문서의 구조를 만들고 여러 화면 크기에 대응하는 레이아웃을 연습합니다.</p><h2>이 강의에서 배우는 것</h2><ul><li>시맨틱 HTML로 머리글과 본문을 구분합니다.</li><li>읽는 순서에 맞춰 제목과 링크를 배치합니다.</li></ul>'
  WHEN 'demo-components' THEN '<p>버튼, 입력창, 카드의 상태와 변형을 정리하고 팀에서 함께 관리하는 컴포넌트 문서를 만듭니다.</p><h2>이 강의에서 배우는 것</h2><ul><li>반복되는 화면 요소의 요구사항을 모읍니다.</li><li>상태와 변형을 한눈에 비교하는 문서를 만듭니다.</li></ul>'
  WHEN 'demo-web-lab' THEN '<p>작은 소개 페이지를 만들며 시맨틱 HTML, 반응형 레이아웃과 접근성을 적용합니다.</p><h2>이 강의에서 배우는 것</h2><ul><li>방문자가 읽는 순서대로 페이지 구조를 그립니다.</li><li>작은 화면과 키보드에서 레이아웃을 점검합니다.</li></ul>'
END
WHERE (id,slug) IN (('demo-design','design-system-basics'),('demo-web','web-publishing-basics'),
                    ('demo-components','component-workshop'),('demo-web-lab','web-production-lab'));

INSERT OR IGNORE INTO boards (slug,name,board_type,description,default_sort,created_at,updated_at) VALUES
  ('notice','공지사항','post','새 강의와 이용 소식을 전합니다.','created_desc',1,1),
  ('questions','수강생 질문','post','수강 중 자주 나오는 질문과 답변을 모았습니다.','created_desc',1,1),
  ('resources','학습 자료','post','강의를 따라 하며 활용할 수 있는 체크리스트와 노트입니다.','created_desc',1,1),
  ('reviews','수강 후기','post','강의를 마치고 남긴 학습 소감입니다.','created_desc',1,1),
  ('faq','자주 묻는 질문','faq','수강과 주문에 관한 도움말을 확인하세요.','created_desc',1,1);

INSERT OR IGNORE INTO posts
  (slug,board,type,title,excerpt,body,published,status,visibility,approval_status,created_at,updated_at,published_at)
VALUES
  ('lms-course-release','notice','post','새 강의, 컴포넌트 실무와 웹 제작 실습','디자인부터 웹 제작까지 이어서 배울 수 있습니다.','<p>컴포넌트 실무와 웹 제작 실습을 공개했습니다. 각 강의의 첫 차시는 무료로 볼 수 있고, UI 실무 스타터 수강권으로 두 강의를 함께 들을 수 있습니다.</p>',1,'published','public','approved',unixepoch()*1000,unixepoch()*1000,unixepoch()*1000),
  ('lms-study-guide','notice','post','수강을 시작하는 방법','강의를 고르고 내 강의에서 이어서 학습하세요.','<p>무료 강의는 강의 상세에서 수강을 시작하세요. 유료 강의는 수강권 결제가 끝나면 내 강의에 표시됩니다.</p>',1,'published','public','approved',unixepoch()*1000,unixepoch()*1000,unixepoch()*1000),
  ('lms-component-question','questions','post','컴포넌트와 패턴은 어떻게 구분하나요?','버튼과 검색 경험을 예로 들어 구분해 봅니다.','<p>버튼처럼 재사용되는 개별 요소는 컴포넌트입니다. 검색창, 결과 목록과 빈 화면을 묶어 문제를 해결하는 방식은 패턴에 가깝습니다.</p>',1,'published','public','approved',unixepoch()*1000,unixepoch()*1000,unixepoch()*1000),
  ('lms-design-checklist','resources','post','디자인 시스템 체크리스트','버튼 상태, 색상 대비, 변경 이력을 점검해 보세요.','<ul><li>기본·포커스·비활성 상태를 정의했는지 확인합니다.</li><li>문자와 배경의 대비를 확인합니다.</li><li>변경되는 규칙과 영향 받는 화면을 기록합니다.</li></ul>',1,'published','public','approved',unixepoch()*1000,unixepoch()*1000,unixepoch()*1000),
  ('lms-web-checklist','resources','post','웹 퍼블리싱 마무리 점검표','작은 화면과 키보드로 페이지를 점검하세요.','<ul><li>작은 화면에서 가로 스크롤이 없는지 확인합니다.</li><li>탭 키로 조작할 때 초점이 보이는지 확인합니다.</li><li>의미 있는 이미지에는 대체 텍스트를 붙입니다.</li></ul>',1,'published','public','approved',unixepoch()*1000,unixepoch()*1000,unixepoch()*1000),
  ('lms-review-design','reviews','post','디자인 시스템 기초','막연했던 디자인 규칙을 버튼과 입력창 예시로 풀어줘서, 팀 파일을 어떻게 정리할지 감이 잡혔어요.','<p>막연했던 디자인 규칙을 버튼과 입력창 예시로 풀어줘서, 팀 파일을 어떻게 정리할지 감이 잡혔어요.</p>',1,'published','public','approved',unixepoch()*1000,unixepoch()*1000,unixepoch()*1000),
  ('lms-review-web','reviews','post','웹 퍼블리싱 입문','태그부터 외우는 대신 화면을 직접 쪼개 보니 HTML 구조가 훨씬 자연스럽게 이해됐어요.','<p>태그부터 외우는 대신 화면을 직접 쪼개 보니 HTML 구조가 훨씬 자연스럽게 이해됐어요.</p>',1,'published','public','approved',unixepoch()*1000,unixepoch()*1000,unixepoch()*1000),
  ('lms-review-data','reviews','post','실무 데이터 시각화','차트를 예쁘게 만드는 것보다 먼저 어떤 질문에 답할지 정하는 단계가 가장 도움이 됐습니다.','<p>차트를 예쁘게 만드는 것보다 먼저 어떤 질문에 답할지 정하는 단계가 가장 도움이 됐습니다.</p>',1,'published','public','approved',unixepoch()*1000,unixepoch()*1000,unixepoch()*1000),
  ('lms-faq-payment','faq','post','결제하면 바로 수강할 수 있나요?','주문이 완료되면 내 강의에서 시작할 수 있습니다.','<p>결제가 완료되면 수강권이 적용됩니다. 내 강의로 이동해 이어서 수강하세요. 체험 결제에서는 실제로 청구되지 않습니다.</p>',1,'published','public','approved',unixepoch()*1000,unixepoch()*1000,unixepoch()*1000),
  ('lms-faq-progress','faq','post','학습 진도는 어디에서 확인하나요?','내 강의에서 차시 진도를 확인할 수 있습니다.','<p>차시에서 학습 완료를 누르면 내 강의에 진도가 표시됩니다. 체험 진도와 주문은 새 체험 세션에서 초기화됩니다.</p>',1,'published','public','approved',unixepoch()*1000,unixepoch()*1000,unixepoch()*1000),
  ('lms-faq-video','faq','post','영상이 재생되지 않아요','브라우저에서 영상 재생을 다시 시도해 보세요.','<p>페이지를 새로고침한 뒤 재생 버튼을 눌러보세요. Vimeo가 차단된 환경에서는 다른 네트워크나 브라우저에서 확인해 보세요.</p>',1,'published','public','approved',unixepoch()*1000,unixepoch()*1000,unixepoch()*1000);

INSERT OR IGNORE INTO forms (id,slug,title,description,kind,fields_json,consent_text,enabled,created_at,updated_at) VALUES
  ('demo-learning-inquiry','learning-inquiry','수강 문의','궁금한 수강 항목을 선택해 접수하세요.','consultation',
   '[{"key":"topic","label":"문의 유형","type":"select","required":true,"options":["강의 선택","영상 재생","수강 진도","수강권 구매"]}]',
   '문의 유형만 접수 기록에 저장됩니다.',1,1,1),
  ('demo-team-training','team-training','단체 교육 신청','교육 분야와 참여 인원 범위를 선택해 신청하세요.','consultation',
   '[{"key":"topic","label":"교육 분야","type":"select","required":true,"options":["디자인","웹 제작","데이터 시각화"]},{"key":"size","label":"교육 인원","type":"select","required":true,"options":["1~10명","11~30명","31명 이상"]}]',
   '선택한 교육 분야와 인원 범위만 접수 기록에 저장됩니다.',1,1,1);
