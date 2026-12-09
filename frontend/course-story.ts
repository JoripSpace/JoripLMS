// Storefront introduction for the preview courses: a key visual rendered by scripts/render-course-thumbs.mjs
// and the before/after copy shown under it. A real deployment writes this in the course description instead.
export type CourseStory = { image: string; changes: readonly (readonly [before: string, after: string])[]; result: string };

export const courseStories: Record<string, CourseStory> = {
  'design-system-basics': {
    image: 'site/demo/course-story-design-system-basics-6fdfde2655.webp',
    changes: [
      ['화면마다 버튼 모양과 간격이 달라요', '버튼·입력창의 역할과 상태가 표로 정리돼요'],
      ['"이건 왜 이렇게 했어요?"에 답하기 어려워요', '결정의 근거를 규칙 문서로 보여줄 수 있어요'],
      ['새 화면을 만들 때마다 처음부터 고민해요', '패턴을 골라 쓰니 시안 속도가 빨라져요'],
    ],
    result: '팀 공용 UI 규칙 문서 1부',
  },
  'component-workshop': {
    image: 'site/demo/course-story-component-workshop-f5bd251389.webp',
    changes: [
      ['컴포넌트는 많은데 어떤 걸 써야 할지 몰라요', '상태·변형 기준이 한눈에 보이는 문서가 생겨요'],
      ['디자인과 개발 결과가 자꾸 어긋나요', '같은 이름과 속성으로 소통해요'],
      ['수정할 때마다 여러 화면을 고쳐야 해요', '한 곳을 고치면 전체에 반영돼요'],
    ],
    result: '버튼·입력창·카드 컴포넌트 문서',
  },
  'web-publishing-basics': {
    image: 'site/demo/course-story-web-publishing-basics-d156e4f0b8.webp',
    changes: [
      ['HTML 태그가 너무 많아 어디서 시작할지 몰라요', '꼭 쓰는 태그로 문서 구조를 잡을 수 있어요'],
      ['CSS를 고치면 다른 곳이 깨져요', '레이아웃 원리를 알고 원하는 곳만 바꿔요'],
      ['모바일에서 화면이 엉망이 돼요', '화면 크기에 맞춰 배치를 바꿀 수 있어요'],
    ],
    result: '반응형으로 동작하는 첫 웹페이지',
  },
  'web-production-lab': {
    image: 'site/demo/course-story-web-production-lab-4454486a8a.webp',
    changes: [
      ['강의는 들었는데 혼자서는 못 만들겠어요', '빈 파일에서 시작해 페이지를 완성해요'],
      ['포트폴리오에 넣을 결과물이 없어요', '직접 만든 소개 페이지가 남아요'],
      ['마무리 점검을 어떻게 하는지 몰라요', '접근성과 반응형 체크리스트로 검수해요'],
    ],
    result: '내 손으로 완성한 소개 페이지',
  },
  'javascript-first-steps': {
    image: 'site/demo/course-story-javascript-first-steps-10a3836044.webp',
    changes: [
      ['코드만 보면 겁부터 나요', '값·변수·이벤트 세 가지로 시작해요'],
      ['따라 쳐도 왜 되는지 모르겠어요', '한 줄씩 바꿔 보며 원리를 이해해요'],
      ['버튼을 눌러도 아무 일도 안 일어나요', '클릭에 반응하는 화면을 직접 만들어요'],
    ],
    result: '클릭하면 움직이는 인터랙션 예제',
  },
  'practical-data-visualization': {
    image: 'site/demo/course-story-practical-data-visualization-79d0508a7d.webp',
    changes: [
      ['막대, 선, 원… 어떤 차트를 써야 할지 몰라요', '데이터 유형별 차트 선택 기준이 생겨요'],
      ['차트를 넣어도 메시지가 안 읽혀요', '제목과 강조만으로 결론이 보여요'],
      ['보고 때마다 설명이 길어져요', '차트 한 장으로 설득해요'],
    ],
    result: '보고서용 차트 선택 가이드',
  },
  'spreadsheet-dashboard': {
    image: 'site/demo/course-story-spreadsheet-dashboard-1364c02f5f.webp',
    changes: [
      ['매주 같은 표를 복사해 다시 만들어요', '숫자만 바꾸면 보고서가 갱신돼요'],
      ['원본 데이터가 뒤죽박죽이에요', '분석하기 좋은 형태로 정리해요'],
      ['숫자는 많은데 한눈에 안 들어와요', '요약 표와 차트가 있는 한 장 대시보드'],
    ],
    result: '자동 갱신되는 주간 보고 대시보드',
  },
  'work-automation': {
    image: 'site/demo/course-story-work-automation-5d9f042309.webp',
    changes: [
      ['복사·붙여넣기로 하루가 끝나요', '반복 작업이 알아서 돌아가요'],
      ['자동화는 개발자만 하는 줄 알았어요', '코딩 없이 흐름을 설계해요'],
      ['무엇부터 자동화할지 모르겠어요', '효과가 큰 업무부터 고르는 기준이 생겨요'],
    ],
    result: '내 업무에 맞춘 자동화 흐름 1개',
  },
  'figma-auto-layout': {
    image: 'site/demo/course-story-figma-auto-layout-76950d094a.webp',
    changes: [
      ['문구가 길어지면 레이아웃이 깨져요', '내용에 맞춰 늘어나는 컴포넌트를 만들어요'],
      ['화면 하나 고치는 데 한참 걸려요', '속성만 바꿔 여러 변형을 만들어요'],
      ['개발 화면이 시안과 달라요', '실제 구현과 같은 구조로 설계해요'],
    ],
    result: '수정에 강한 피그마 화면 파일',
  },
  'ux-writing-basics': {
    image: 'site/demo/course-story-ux-writing-basics-9201a4f86f.webp',
    changes: [
      ['버튼에 뭐라고 써야 할지 매번 고민돼요', '행동이 드러나는 문구 원칙이 생겨요'],
      ['오류 메시지가 딱딱하고 불친절해요', '원인과 해결 방법을 알려주는 문장을 써요'],
      ['담당자마다 말투가 달라요', '서비스 문구 기준을 정리해요'],
    ],
    result: '우리 서비스 문구 체크리스트',
  },
  'design-portfolio-review': {
    image: 'site/demo/course-story-design-portfolio-review-2b771f8293.webp',
    changes: [
      ['작업물은 많은데 뭘 넣어야 할지 몰라요', '지원 직무에 맞춰 프로젝트를 골라요'],
      ['과정 설명이 길고 장황해요', '문제–해결–결과로 한 페이지에 담아요'],
      ['서류에서 계속 떨어져요', '리뷰 기준으로 스스로 다듬어요'],
    ],
    result: '프로젝트 1건을 정리한 포트폴리오 페이지',
  },
  'web-accessibility-check': {
    image: 'site/demo/course-story-web-accessibility-check-5d79edfb1f.webp',
    changes: [
      ['접근성, 무엇부터 봐야 할지 막막해요', '체크리스트 순서대로 점검해요'],
      ['키보드로는 메뉴가 안 열려요', '초점 이동과 조작 순서를 바로잡아요'],
      ['화면 낭독기를 써 본 적이 없어요', '직접 들어 보고 문제를 찾아요'],
    ],
    result: '우리 서비스 접근성 점검표',
  },
  'ai-prompt-for-work': {
    image: 'site/demo/course-story-ai-prompt-for-work-e581f70f36.webp',
    changes: [
      ['AI가 엉뚱한 답만 내놔요', '역할·맥락·형식으로 원하는 답을 받아요'],
      ['회의록 정리에 한 시간씩 써요', '요약과 할 일 목록이 바로 나와요'],
      ['좋은 프롬프트를 매번 다시 써요', '팀과 함께 쓰는 프롬프트 모음이 생겨요'],
    ],
    result: '바로 쓰는 업무용 프롬프트 모음',
  },
  'ai-report-draft': {
    image: 'site/demo/course-story-ai-report-draft-fe1a46d38a.webp',
    changes: [
      ['빈 문서 앞에서 30분을 보내요', '목차와 핵심 메시지부터 뽑아요'],
      ['AI가 쓴 내용을 믿어도 될지 모르겠어요', '사실 확인 순서대로 검증해요'],
      ['초안이 늘 마감 직전에 나와요', '30분 안에 검토 가능한 초안을 만들어요'],
    ],
    result: '검증까지 마친 보고서 초안 1부',
  },
};
