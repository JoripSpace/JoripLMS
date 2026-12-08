-- More sample courses, learner reviews and wishlists for demo databases. Run after demo.sql.
INSERT OR IGNORE INTO courses
  (id,slug,title,description,status,access_type,subject,level,instructor,duration_days,created_at,updated_at)
VALUES
  ('demo-figma','figma-auto-layout','피그마 오토레이아웃 실전','<p>오토레이아웃과 컴포넌트 속성으로 화면 크기가 바뀌어도 무너지지 않는 디자인 파일을 만듭니다.</p><h2>이 강의에서 배우는 것</h2><ul><li>간격과 정렬 규칙을 오토레이아웃으로 옮깁니다.</li><li>컴포넌트 속성으로 변형을 줄입니다.</li></ul>','published','free','디자인','초급','정다은',NULL,unixepoch()*1000-5*86400000,unixepoch()*1000-5*86400000),
  ('demo-ux-writing','ux-writing-basics','UX 라이팅 첫걸음','<p>버튼, 안내 문구, 오류 메시지를 사용자가 바로 이해하는 말로 바꾸는 연습을 합니다.</p><h2>이 강의에서 배우는 것</h2><ul><li>행동을 이끄는 버튼 문구를 씁니다.</li><li>오류 메시지에 해결 방법을 담습니다.</li></ul>','published','free','디자인','입문','오세린',NULL,unixepoch()*1000-40*86400000,unixepoch()*1000-40*86400000),
  ('demo-js','javascript-first-steps','자바스크립트 첫걸음','<p>변수와 함수, 이벤트를 익히고 버튼을 누르면 화면이 바뀌는 작은 기능을 직접 만들어 봅니다.</p><h2>이 강의에서 배우는 것</h2><ul><li>값과 변수를 다룹니다.</li><li>클릭 이벤트로 화면을 바꿉니다.</li></ul>','published','free','개발','입문','김도현',NULL,unixepoch()*1000-12*86400000,unixepoch()*1000-12*86400000),
  ('demo-a11y','web-accessibility-check','웹 접근성 점검 실습','<p>키보드, 화면 낭독기, 색 대비 도구로 내 페이지를 점검하고 바로 고칠 수 있는 항목부터 개선합니다.</p><h2>이 강의에서 배우는 것</h2><ul><li>키보드만으로 페이지를 조작해 봅니다.</li><li>대체 텍스트와 제목 구조를 정리합니다.</li></ul>','published','free','개발','초급','이준호',NULL,unixepoch()*1000-50*86400000,unixepoch()*1000-50*86400000),
  ('demo-ai-prompt','ai-prompt-for-work','업무에 바로 쓰는 AI 프롬프트','<p>회의록 정리, 메일 초안, 자료 요약처럼 매일 하는 일을 AI에게 정확히 부탁하는 프롬프트 작성법을 익힙니다.</p><h2>이 강의에서 배우는 것</h2><ul><li>역할, 맥락, 형식을 담아 요청합니다.</li><li>결과를 검토하고 다시 다듬습니다.</li></ul>','published','free','AI 활용','입문','문가은',NULL,unixepoch()*1000-2*86400000,unixepoch()*1000-2*86400000),
  ('demo-ai-report','ai-report-draft','AI로 보고서 초안 만들기','<p>흩어진 자료를 모아 AI와 함께 보고서 뼈대를 세우고, 사실 확인과 문장 다듬기까지 이어서 진행합니다.</p><h2>이 강의에서 배우는 것</h2><ul><li>목차와 핵심 메시지를 먼저 정합니다.</li><li>AI가 만든 초안의 사실을 확인합니다.</li></ul>','published','free','AI 활용','초급','문가은',NULL,unixepoch()*1000-20*86400000,unixepoch()*1000-20*86400000),
  ('demo-sheet','spreadsheet-dashboard','스프레드시트 대시보드 만들기','<p>함수와 피벗, 차트를 조합해 매주 숫자만 바꾸면 갱신되는 업무 대시보드를 만듭니다.</p><h2>이 강의에서 배우는 것</h2><ul><li>원본 데이터와 요약 표를 분리합니다.</li><li>한눈에 읽히는 차트를 배치합니다.</li></ul>','published','free','업무 활용','초급','이지연',NULL,unixepoch()*1000-35*86400000,unixepoch()*1000-35*86400000),
  ('demo-portfolio','design-portfolio-review','포트폴리오 구성과 리뷰','<p>프로젝트를 문제, 과정, 결과의 흐름으로 정리하고 실제 리뷰 사례로 포트폴리오를 다듬습니다.</p><h2>이 강의에서 배우는 것</h2><ul><li>프로젝트마다 한 문장 요약을 만듭니다.</li><li>과정 이미지를 골라 흐름을 보여줍니다.</li></ul>','published','free','커리어','초급','오세린',NULL,unixepoch()*1000-8*86400000,unixepoch()*1000-8*86400000);

UPDATE courses SET image_key=CASE id
  WHEN 'demo-figma' THEN 'site/demo/course-cover-figma-auto-layout-76eb3176da.webp'
  WHEN 'demo-ux-writing' THEN 'site/demo/course-cover-ux-writing-basics-263bd18521.webp'
  WHEN 'demo-js' THEN 'site/demo/course-cover-javascript-first-steps-f18e6dc485.webp'
  WHEN 'demo-a11y' THEN 'site/demo/course-cover-web-accessibility-check-3ffc850adf.webp'
  WHEN 'demo-ai-prompt' THEN 'site/demo/course-cover-ai-prompt-for-work-ddced323e5.webp'
  WHEN 'demo-ai-report' THEN 'site/demo/course-cover-ai-report-draft-284690826d.webp'
  WHEN 'demo-sheet' THEN 'site/demo/course-cover-spreadsheet-dashboard-276dcbd0ba.webp'
  WHEN 'demo-portfolio' THEN 'site/demo/course-cover-design-portfolio-review-33fbecd743.webp'
END
WHERE (image_key IS NULL OR image_key IN (
    'site/demo/ai-prompt-for-work-instructor-dd4fa2d725.webp',
    'site/demo/ai-report-draft-instructor-d71704fb29.webp',
    'site/demo/design-portfolio-review-instructor-8a9b7de7fc.webp',
    'site/demo/figma-auto-layout-instructor-c0635b3909.webp',
    'site/demo/javascript-first-steps-instructor-f8e6e7b129.webp',
    'site/demo/spreadsheet-dashboard-instructor-7be1e5bd87.webp',
    'site/demo/ux-writing-basics-instructor-26d2f784c0.webp',
    'site/demo/web-accessibility-check-instructor-3b50aea9f2.webp'
  )) AND (id,slug) IN (
  ('demo-figma','figma-auto-layout'),
  ('demo-ux-writing','ux-writing-basics'),
  ('demo-js','javascript-first-steps'),
  ('demo-a11y','web-accessibility-check'),
  ('demo-ai-prompt','ai-prompt-for-work'),
  ('demo-ai-report','ai-report-draft'),
  ('demo-sheet','spreadsheet-dashboard'),
  ('demo-portfolio','design-portfolio-review')
);

INSERT OR IGNORE INTO lessons
  (id,course_id,title,content,sort_order,status,is_required,is_preview,video_url,duration_seconds,created_at,updated_at)
VALUES
  ('demo-figma-intro','demo-figma','오토레이아웃의 기본 규칙','<p>간격, 패딩, 정렬 세 가지 규칙으로 요소를 배치합니다.</p>',1,'published',0,1,'https://vimeo.com/76979871',62,1,1),
  ('demo-figma-props','demo-figma','컴포넌트 속성 활용','<p>텍스트와 아이콘 속성으로 하나의 컴포넌트를 여러 상황에 씁니다.</p>',2,'published',1,0,'https://vimeo.com/76979871',62,2,2),
  ('demo-ux-writing-button','demo-ux-writing','버튼 문구 바꾸기','<p>확인, 완료 대신 사용자가 할 행동을 버튼에 적어 봅니다.</p>',1,'published',0,1,'https://vimeo.com/76979871',62,1,1),
  ('demo-ux-writing-error','demo-ux-writing','오류 메시지 다듬기','<p>무엇이 잘못됐고 어떻게 고치면 되는지 한 문장에 담습니다.</p>',2,'published',1,0,'https://vimeo.com/76979871',62,2,2),
  ('demo-js-values','demo-js','값과 변수','<p>숫자와 문자열을 변수에 담고 화면에 출력합니다.</p>',1,'published',0,1,'https://vimeo.com/76979871',62,1,1),
  ('demo-js-events','demo-js','클릭 이벤트','<p>버튼을 누르면 문구가 바뀌는 기능을 만듭니다.</p>',2,'published',1,0,'https://vimeo.com/76979871',62,2,2),
  ('demo-a11y-keyboard','demo-a11y','키보드로 점검하기','<p>탭 키만으로 모든 기능을 사용할 수 있는지 확인합니다.</p>',1,'published',0,1,'https://vimeo.com/76979871',62,1,1),
  ('demo-a11y-contrast','demo-a11y','색 대비와 대체 텍스트','<p>문자와 배경의 대비를 재고, 이미지에 알맞은 설명을 붙입니다.</p>',2,'published',1,0,'https://vimeo.com/76979871',62,2,2),
  ('demo-ai-prompt-basics','demo-ai-prompt','좋은 요청의 세 요소','<p>역할, 맥락, 원하는 형식을 나눠 적으면 결과가 안정됩니다.</p>',1,'published',0,1,'https://vimeo.com/76979871',62,1,1),
  ('demo-ai-prompt-meeting','demo-ai-prompt','회의록 요약 실습','<p>회의 메모를 결정 사항과 할 일로 나눠 요약해 봅니다.</p>',2,'published',1,0,'https://vimeo.com/76979871',62,2,2),
  ('demo-ai-prompt-mail','demo-ai-prompt','메일 초안 다듬기','<p>상대와 목적에 맞춰 메일의 어조와 길이를 조정합니다.</p>',3,'published',1,0,'https://vimeo.com/76979871',62,3,3),
  ('demo-ai-report-outline','demo-ai-report','목차와 핵심 메시지','<p>보고서를 읽을 사람과 결론을 먼저 정하고 목차를 세웁니다.</p>',1,'published',0,1,'https://vimeo.com/76979871',62,1,1),
  ('demo-ai-report-check','demo-ai-report','초안 사실 확인','<p>숫자와 인용을 원본 자료와 대조하는 순서를 익힙니다.</p>',2,'published',1,0,'https://vimeo.com/76979871',62,2,2),
  ('demo-sheet-data','demo-sheet','원본 데이터 정리','<p>한 줄에 한 건씩 기록하는 원본 표를 만듭니다.</p>',1,'published',0,1,'https://vimeo.com/76979871',62,1,1),
  ('demo-sheet-chart','demo-sheet','요약 표와 차트','<p>피벗으로 요약하고 주간 추이를 차트로 보여줍니다.</p>',2,'published',1,0,'https://vimeo.com/76979871',62,2,2),
  ('demo-portfolio-story','demo-portfolio','프로젝트 이야기 구성','<p>문제, 과정, 결과의 순서로 프로젝트를 정리합니다.</p>',1,'published',0,1,'https://vimeo.com/76979871',62,1,1),
  ('demo-portfolio-review','demo-portfolio','리뷰로 다듬기','<p>실제 리뷰 의견을 반영해 첫 화면과 설명을 고칩니다.</p>',2,'published',1,0,'https://vimeo.com/76979871',62,2,2);

INSERT OR IGNORE INTO users (id,email,name,status,email_verified_at,created_at,updated_at) VALUES
  ('demo-reviewer-01','reviewer01@joriplms-demo.invalid','김민지','active',1,1,1),
  ('demo-reviewer-02','reviewer02@joriplms-demo.invalid','이서준','active',1,1,1),
  ('demo-reviewer-03','reviewer03@joriplms-demo.invalid','박하은','active',1,1,1),
  ('demo-reviewer-04','reviewer04@joriplms-demo.invalid','최도윤','active',1,1,1),
  ('demo-reviewer-05','reviewer05@joriplms-demo.invalid','정유나','active',1,1,1),
  ('demo-reviewer-06','reviewer06@joriplms-demo.invalid','강지호','active',1,1,1),
  ('demo-reviewer-07','reviewer07@joriplms-demo.invalid','조수아','active',1,1,1),
  ('demo-reviewer-08','reviewer08@joriplms-demo.invalid','윤태민','active',1,1,1);

INSERT OR IGNORE INTO joriplms_course_reviews (id,course_id,user_id,rating,body,status,created_at,updated_at) VALUES
  ('demo-review-01','demo-design','demo-reviewer-01',5,'막연했던 디자인 규칙을 버튼과 입력창 예시로 풀어줘서 팀 파일을 어떻게 정리할지 감이 잡혔어요.','published',unixepoch()*1000-1*3600000,unixepoch()*1000-1*3600000),
  ('demo-review-02','demo-design','demo-reviewer-02',5,'상태별로 컴포넌트를 나누는 기준이 명확해서 바로 회사 디자인 파일에 적용했습니다.','published',unixepoch()*1000-30*3600000,unixepoch()*1000-30*3600000),
  ('demo-review-03','demo-design','demo-reviewer-03',4,'입문자에게 딱 맞는 분량이에요. 패턴 부분 예시가 조금 더 있으면 좋겠어요.','published',unixepoch()*1000-55*3600000,unixepoch()*1000-55*3600000),
  ('demo-review-04','demo-design','demo-reviewer-04',5,'짧은 차시라 출퇴근길에 하나씩 보기 좋았고, 체크리스트가 특히 유용했습니다.','published',unixepoch()*1000-80*3600000,unixepoch()*1000-80*3600000),
  ('demo-review-05','demo-design','demo-reviewer-05',5,'디자이너와 개발자가 같은 언어로 이야기하게 된 계기가 된 강의예요.','published',unixepoch()*1000-120*3600000,unixepoch()*1000-120*3600000),
  ('demo-review-06','demo-design','demo-reviewer-06',5,'규칙을 문서로 남기는 방법까지 알려줘서 팀 온보딩 자료로도 쓰고 있어요.','published',unixepoch()*1000-160*3600000,unixepoch()*1000-160*3600000),
  ('demo-review-07','demo-web','demo-reviewer-02',5,'태그부터 외우는 대신 화면을 직접 쪼개 보니 HTML 구조가 훨씬 자연스럽게 이해됐어요.','published',unixepoch()*1000-6*3600000,unixepoch()*1000-6*3600000),
  ('demo-review-08','demo-web','demo-reviewer-07',4,'반응형 레이아웃을 처음 제대로 이해했어요. 실습 파일이 있으면 더 좋겠습니다.','published',unixepoch()*1000-40*3600000,unixepoch()*1000-40*3600000),
  ('demo-review-09','demo-web','demo-reviewer-08',5,'시맨틱 태그를 왜 써야 하는지 납득이 되니 코드가 깔끔해졌습니다.','published',unixepoch()*1000-70*3600000,unixepoch()*1000-70*3600000),
  ('demo-review-10','demo-web','demo-reviewer-03',5,'완전 처음인데도 따라가기 쉬웠어요. 다음 강의도 바로 신청했습니다.','published',unixepoch()*1000-100*3600000,unixepoch()*1000-100*3600000),
  ('demo-review-11','demo-web','demo-reviewer-05',4,'설명이 차분하고 정확해요. 마지막 점검표 덕분에 실수를 많이 줄였습니다.','published',unixepoch()*1000-140*3600000,unixepoch()*1000-140*3600000),
  ('demo-review-12','demo-components','demo-reviewer-01',5,'버튼 하나에 이렇게 많은 상태가 있다는 걸 알고 나니 화면 품질이 달라졌어요.','published',unixepoch()*1000-12*3600000,unixepoch()*1000-12*3600000),
  ('demo-review-13','demo-components','demo-reviewer-04',5,'컴포넌트 문서 템플릿을 그대로 가져다 써서 팀 리뷰 시간이 절반으로 줄었습니다.','published',unixepoch()*1000-50*3600000,unixepoch()*1000-50*3600000),
  ('demo-review-14','demo-components','demo-reviewer-06',4,'실무 예시가 많아 좋았어요. 접근성 관련 내용이 조금 더 있었으면 합니다.','published',unixepoch()*1000-90*3600000,unixepoch()*1000-90*3600000),
  ('demo-review-15','demo-components','demo-reviewer-08',5,'디자인 시스템 기초를 듣고 이어서 들으니 흐름이 자연스럽게 이어졌어요.','published',unixepoch()*1000-130*3600000,unixepoch()*1000-130*3600000),
  ('demo-review-16','demo-data','demo-reviewer-03',5,'차트를 예쁘게 만드는 것보다 어떤 질문에 답할지 정하는 단계가 가장 도움이 됐습니다.','published',unixepoch()*1000-20*3600000,unixepoch()*1000-20*3600000),
  ('demo-review-17','demo-data','demo-reviewer-05',4,'보고서에 넣는 차트를 고를 때 기준이 생겼어요. 색 선택 팁도 좋았습니다.','published',unixepoch()*1000-75*3600000,unixepoch()*1000-75*3600000),
  ('demo-review-18','demo-data','demo-reviewer-07',4,'짧지만 핵심만 담겨 있어요. 실제 데이터로 연습하는 과제가 있으면 더 좋겠어요.','published',unixepoch()*1000-110*3600000,unixepoch()*1000-110*3600000),
  ('demo-review-19','demo-data','demo-reviewer-02',5,'팀장님께 받은 피드백이 확 줄었습니다. 막대와 선을 고르는 기준이 명쾌해요.','published',unixepoch()*1000-150*3600000,unixepoch()*1000-150*3600000),
  ('demo-review-20','demo-automation','demo-reviewer-06',4,'반복 업무를 입력, 처리, 결과로 나눠 보니 자동화할 부분이 바로 보였어요.','published',unixepoch()*1000-26*3600000,unixepoch()*1000-26*3600000),
  ('demo-review-21','demo-automation','demo-reviewer-08',5,'코딩 없이도 업무 흐름을 정리하는 방법을 배워서 바로 써먹었습니다.','published',unixepoch()*1000-96*3600000,unixepoch()*1000-96*3600000),
  ('demo-review-22','demo-automation','demo-reviewer-01',4,'입문자에게 친절한 강의예요. 도구별 예시가 더 있었으면 좋겠어요.','published',unixepoch()*1000-170*3600000,unixepoch()*1000-170*3600000),
  ('demo-review-23','demo-web-lab','demo-reviewer-04',5,'소개 페이지를 끝까지 완성해 보니 자신감이 붙었어요. 포트폴리오에 바로 넣었습니다.','published',unixepoch()*1000-15*3600000,unixepoch()*1000-15*3600000),
  ('demo-review-24','demo-web-lab','demo-reviewer-07',5,'작은 화면에서 점검하는 순서를 알려줘서 모바일 버그를 많이 잡았습니다.','published',unixepoch()*1000-65*3600000,unixepoch()*1000-65*3600000),
  ('demo-review-25','demo-web-lab','demo-reviewer-03',5,'입문 강의 다음 단계로 딱 좋아요. 실습 위주라 지루할 틈이 없었습니다.','published',unixepoch()*1000-125*3600000,unixepoch()*1000-125*3600000),
  ('demo-review-26','demo-figma','demo-reviewer-05',5,'오토레이아웃이 왜 깨지는지 드디어 이해했어요. 파일 정리가 훨씬 쉬워졌습니다.','published',unixepoch()*1000-3*3600000,unixepoch()*1000-3*3600000),
  ('demo-review-27','demo-figma','demo-reviewer-02',5,'컴포넌트 속성 활용 파트가 특히 좋았어요. 변형 개수가 절반으로 줄었습니다.','published',unixepoch()*1000-45*3600000,unixepoch()*1000-45*3600000),
  ('demo-review-28','demo-figma','demo-reviewer-08',4,'핵심만 빠르게 짚어줘서 좋았어요. 고급 활용 편도 나오면 좋겠습니다.','published',unixepoch()*1000-85*3600000,unixepoch()*1000-85*3600000),
  ('demo-review-29','demo-ai-prompt','demo-reviewer-06',5,'역할과 형식을 같이 적으라는 팁 하나로 결과가 완전히 달라졌어요.','published',unixepoch()*1000-2*3600000,unixepoch()*1000-2*3600000),
  ('demo-review-30','demo-ai-prompt','demo-reviewer-01',5,'회의록 요약 실습을 그대로 따라 했더니 매주 한 시간씩 아끼고 있습니다.','published',unixepoch()*1000-9*3600000,unixepoch()*1000-9*3600000),
  ('demo-review-31','demo-ai-prompt','demo-reviewer-04',5,'AI를 처음 쓰는 팀원들에게 추천했어요. 예시가 업무 상황 그대로라 좋습니다.','published',unixepoch()*1000-28*3600000,unixepoch()*1000-28*3600000),
  ('demo-review-32','demo-ai-prompt','demo-reviewer-07',4,'짧고 실용적이에요. 결과를 검토하는 체크리스트가 특히 유용했습니다.','published',unixepoch()*1000-60*3600000,unixepoch()*1000-60*3600000),
  ('demo-review-33','demo-js','demo-reviewer-03',5,'버튼을 눌러 화면이 바뀌는 걸 처음 만들어 봤는데 정말 재밌었어요.','published',unixepoch()*1000-18*3600000,unixepoch()*1000-18*3600000),
  ('demo-review-34','demo-js','demo-reviewer-05',4,'개념 설명이 쉬워요. 연습 문제가 조금 더 있으면 좋겠습니다.','published',unixepoch()*1000-88*3600000,unixepoch()*1000-88*3600000),
  ('demo-review-35','demo-ux-writing','demo-reviewer-02',5,'오류 메시지를 바꿨더니 고객 문의가 눈에 띄게 줄었습니다.','published',unixepoch()*1000-200*3600000,unixepoch()*1000-200*3600000),
  ('demo-review-36','demo-ux-writing','demo-reviewer-08',4,'버튼 문구 하나에도 기준이 필요하다는 걸 배웠어요.','published',unixepoch()*1000-260*3600000,unixepoch()*1000-260*3600000),
  ('demo-review-37','demo-sheet','demo-reviewer-06',5,'매주 손으로 만들던 보고 표를 자동으로 바꿨어요. 강의 하나로 업무가 바뀌었습니다.','published',unixepoch()*1000-300*3600000,unixepoch()*1000-300*3600000),
  ('demo-review-38','demo-ai-report','demo-reviewer-07',5,'초안을 AI에게 맡기고 사실 확인에 집중하니 보고서 쓰는 시간이 크게 줄었어요.','published',unixepoch()*1000-36*3600000,unixepoch()*1000-36*3600000),
  ('demo-review-39','demo-a11y','demo-reviewer-04',5,'키보드로만 우리 서비스를 써 보니 고칠 곳이 정말 많았어요. 눈이 뜨이는 강의입니다.','published',unixepoch()*1000-400*3600000,unixepoch()*1000-400*3600000);

INSERT OR IGNORE INTO joriplms_course_wishlists (user_id,course_id,created_at) VALUES
  ('demo-reviewer-01','demo-ai-prompt',1),('demo-reviewer-02','demo-ai-prompt',1),('demo-reviewer-03','demo-ai-prompt',1),
  ('demo-reviewer-04','demo-figma',1),('demo-reviewer-05','demo-figma',1),('demo-reviewer-06','demo-design',1),
  ('demo-reviewer-07','demo-design',1),('demo-reviewer-08','demo-components',1),('demo-reviewer-01','demo-web-lab',1),
  ('demo-reviewer-02','demo-js',1),('demo-reviewer-03','demo-portfolio',1),('demo-reviewer-05','demo-portfolio',1);

UPDATE joriplms_course_reviews SET reply_body=CASE id
  WHEN 'demo-review-03' THEN '좋은 의견 감사합니다. 패턴 차시에 버튼·입력창 외 예시를 두 가지 더 추가했어요.'
  WHEN 'demo-review-08' THEN '실습 파일을 학습 자료 게시판에 올려 두었습니다. 함께 따라 해 보세요!'
  WHEN 'demo-review-29' THEN '도움이 되셨다니 기쁩니다. 다음 업데이트에서 보고서 프롬프트 예시도 소개할게요.'
END, reply_at=unixepoch()*1000, reply_by='demo'
WHERE id IN ('demo-review-03','demo-review-08','demo-review-29') AND reply_body IS NULL;
