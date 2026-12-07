-- Sample catalog for demo databases.
INSERT OR IGNORE INTO courses
  (id, slug, title, description, status, access_type, subject, level, instructor, created_at, updated_at)
VALUES
  ('demo-design', 'design-system-basics', '디자인 시스템 기초', '<p>반복해서 사용할 수 있는 화면 구성 요소를 설계하고, 팀이 공유할 UI 규칙을 만들어 봅니다.</p>', 'published', 'free', '디자인', '입문', '한서윤', 4, 4),
  ('demo-web', 'web-publishing-basics', '웹 퍼블리싱 입문', '<p>HTML과 CSS로 문서의 구조를 만들고, 여러 화면 크기에 대응하는 레이아웃을 연습합니다.</p>', 'published', 'free', '개발', '입문', '김도현', 3, 3),
  ('demo-data', 'practical-data-visualization', '실무 데이터 시각화', '<p>데이터에 맞는 차트를 고르고, 읽는 사람이 핵심을 쉽게 찾도록 표현하는 방법을 익힙니다.</p>', 'published', 'free', '업무 활용', '초급', '이지연', 2, 2),
  ('demo-automation', 'work-automation', '업무 자동화 시작하기', '<p>반복 업무를 작은 단계로 정리하고 입력, 처리, 결과를 연결하는 흐름을 설계합니다.</p>', 'published', 'free', '업무 활용', '입문', '박지훈', 1, 1);

UPDATE courses SET image_key = CASE id
  WHEN 'demo-design' THEN 'site/demo/design-system-cover-6e623049f8.webp'
  WHEN 'demo-web' THEN 'site/demo/web-publishing-cover-269d09112e.webp'
  WHEN 'demo-data' THEN 'site/demo/data-visualization-cover-73e83dd9d6.webp'
  WHEN 'demo-automation' THEN 'site/demo/work-automation-cover-a9ce83f386.webp'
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
