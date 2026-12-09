-- Storefront pricing and notices for the demo. Runs after demo-scale.sql and is safe to run again.

-- Each paid course is sold as its own product, with a list price to show the discount against.
INSERT OR IGNORE INTO products (id,slug,name,description,price,compare_at_price,status,catalog_type,taxable,image_key,created_at,updated_at)
SELECT v.column1, c.slug, c.title, v.column3, v.column4, v.column5, 'active', 'vod', 0, c.image_key, 10, 10
FROM (VALUES
  ('b56645bcf46b7879157341dd05b40362','javascript-first-steps','클릭 이벤트부터 화면 조작까지, 코딩이 처음인 분을 위한 자바스크립트 입문.',39000,59000),
  ('20d2117b3ed40acefa70f8fa16290256','practical-data-visualization','보고서에 바로 쓰는 차트 선택법과 시각화 원칙을 익힙니다.',49000,79000),
  ('9d437f663de5e97d6d10f4ba1bb0aef9','spreadsheet-dashboard','숫자만 바꾸면 갱신되는 주간 보고 대시보드를 직접 만듭니다.',45000,69000),
  ('5b7723683167336470c568ed6f34a6a7','work-automation','코딩 없이 반복 업무를 자동화하는 흐름을 설계합니다.',59000,89000),
  ('d8248e0227ab16dc8f1e3f7f4c7261a8','figma-auto-layout','화면이 바뀌어도 무너지지 않는 피그마 파일을 만듭니다.',39000,55000),
  ('4b298318429957500103ac8fdfb7d00d','ux-writing-basics','버튼 문구와 오류 메시지를 사용자 관점에서 다듬습니다.',29000,45000),
  ('7e3dfcf1652f203ff82600ef2a199778','design-portfolio-review','서류 합격을 부르는 포트폴리오 구성과 리뷰 방법을 배웁니다.',69000,99000),
  ('cfcaec6ba70e2aaa7e960da8b9c08031','web-accessibility-check','키보드와 화면 낭독기로 서비스 접근성을 점검합니다.',35000,49000),
  ('4033ac96b50d19be739a90af76b00935','ai-report-draft','자료 정리부터 사실 확인까지, AI와 보고서 초안을 완성합니다.',55000,79000),
  ('98522d6060c5c456608200f9c0f8872f','web-production-lab','작은 소개 페이지를 처음부터 끝까지 만들어 봅니다.',29000,49000)
) v JOIN courses c ON c.slug=v.column2;

INSERT OR IGNORE INTO product_vod_details (product_id,duration_days,is_pass)
SELECT id,NULL,0 FROM products WHERE id IN ('b56645bcf46b7879157341dd05b40362','20d2117b3ed40acefa70f8fa16290256','9d437f663de5e97d6d10f4ba1bb0aef9',
  '5b7723683167336470c568ed6f34a6a7','d8248e0227ab16dc8f1e3f7f4c7261a8','4b298318429957500103ac8fdfb7d00d','7e3dfcf1652f203ff82600ef2a199778',
  'cfcaec6ba70e2aaa7e960da8b9c08031','4033ac96b50d19be739a90af76b00935','98522d6060c5c456608200f9c0f8872f');

INSERT OR IGNORE INTO course_products (course_id,product_id,created_at)
SELECT c.id,p.id,10 FROM products p JOIN courses c ON c.slug=p.slug
WHERE p.id IN ('b56645bcf46b7879157341dd05b40362','20d2117b3ed40acefa70f8fa16290256','9d437f663de5e97d6d10f4ba1bb0aef9',
  '5b7723683167336470c568ed6f34a6a7','d8248e0227ab16dc8f1e3f7f4c7261a8','4b298318429957500103ac8fdfb7d00d','7e3dfcf1652f203ff82600ef2a199778',
  'cfcaec6ba70e2aaa7e960da8b9c08031','4033ac96b50d19be739a90af76b00935','98522d6060c5c456608200f9c0f8872f');

-- A course only becomes paid once its own product is on sale, so it can never end up paid with nothing to buy.
UPDATE courses SET access_type='paid' WHERE access_type='free' AND slug IN ('javascript-first-steps','practical-data-visualization',
  'spreadsheet-dashboard','work-automation','figma-auto-layout','ux-writing-basics','design-portfolio-review','web-accessibility-check','ai-report-draft')
  AND EXISTS(SELECT 1 FROM course_products cp JOIN products p ON p.id=cp.product_id AND p.status='active' AND p.slug=courses.slug WHERE cp.course_id=courses.id);

UPDATE products SET compare_at_price=38000 WHERE id='36f1a8d5b3814096869009216475f00a' AND compare_at_price IS NULL;
UPDATE products SET compare_at_price=68000 WHERE id='91bfc350811a4b6da9be843b75dfb017' AND compare_at_price IS NULL;

-- Course products follow the course thumbnail. Only demo-rendered images are replaced, never one an operator uploaded.
UPDATE products SET image_key=(SELECT c.image_key FROM courses c WHERE c.slug=products.slug)
WHERE catalog_type='vod' AND (image_key IS NULL OR image_key LIKE 'site/demo/%')
  AND EXISTS(SELECT 1 FROM courses c JOIN course_products cp ON cp.course_id=c.id AND cp.product_id=products.id
    WHERE c.slug=products.slug AND c.image_key LIKE 'site/demo/%' AND c.image_key IS NOT products.image_key);

INSERT OR IGNORE INTO posts
  (slug,board,type,title,excerpt,body,published,status,visibility,approval_status,created_at,updated_at,published_at)
VALUES
  ('lms-team-training-open','notice','post','기업·단체 교육 신청 접수를 시작합니다','5인 이상 팀은 단체 교육으로 신청할 수 있습니다.','<p>5인 이상 팀을 위한 기업·단체 교육 접수를 시작합니다. 문의 메뉴의 단체 교육 신청서에 인원과 희망 일정을 남겨 주시면 담당자가 순서대로 안내해 드립니다.</p>',1,'published','public','approved',1793667600000,1793667600000,1793667600000),
  ('lms-lounge-questions','notice','post','학습 라운지에 수강생 질문 게시판이 열렸습니다','수강 중 막히는 부분을 함께 해결해요.','<p>학습 라운지에 수강생 질문 게시판을 열었습니다. 강의를 듣다 막히는 부분을 남기면 강사와 운영진이 답변을 정리해 드립니다.</p>',1,'published','public','approved',1794445200000,1794445200000,1794445200000),
  ('lms-ai-course-open','notice','post','[신규] AI 활용 강의 2종이 새로 열렸습니다','업무용 프롬프트와 보고서 초안 작성 강의를 만나 보세요.','<p>「업무에 바로 쓰는 AI 프롬프트」와 「AI로 보고서 초안 만들기」 강의를 공개했습니다. 두 강의 모두 첫 차시를 미리 볼 수 있습니다.</p>',1,'published','public','approved',1795136400000,1795136400000,1795136400000),
  ('lms-privacy-update','notice','post','개인정보처리방침 개정 안내 (시행일 2026. 12. 1.)','수집 항목과 보관 기간 표기를 정리했습니다.','<p>개인정보처리방침의 수집 항목과 보관 기간 표기를 알기 쉽게 정리했습니다. 개정된 방침은 2026년 12월 1일부터 적용됩니다.</p>',1,'published','public','approved',1795741200000,1795741200000,1795741200000),
  ('lms-year-end-event','notice','post','[이벤트] 연말 수강권 할인 안내 (~12. 31.)','UI 실무 스타터 수강권을 할인가로 만나 보세요.','<p>12월 31일까지 UI 실무 스타터 수강권을 할인가로 제공합니다. 수강권 하나로 컴포넌트 실무와 웹 제작 실습을 함께 들을 수 있습니다.</p>',1,'published','public','approved',1796086800000,1796086800000,1796086800000),
  ('lms-maintenance-1215','notice','post','[점검] 12월 15일(화) 02:00 – 04:00 서비스 점검 안내','점검 시간에는 강의 재생이 잠시 중단됩니다.','<p>안정적인 서비스를 위해 12월 15일(화) 02:00부터 04:00까지 시스템 점검을 진행합니다. 점검 시간에는 강의 재생과 결제가 잠시 중단됩니다.</p>',1,'published','public','approved',1796346000000,1796346000000,1796346000000);
