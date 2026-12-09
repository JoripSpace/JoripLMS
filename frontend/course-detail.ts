import { html, raw } from 'hono/html';
import type { CmsCourseDetail, CmsLessonSummary } from '../src/cms/contracts.ts';
import type { CourseStats } from '../cms/extensions/course-engagement.ts';
import { courseCover, discountOf, price, stars } from './course-ui.ts';
import { courseStories } from './course-story.ts';
import { demoImageUrl } from './demo-images.ts';
import { coursePath, lessonPath, minutes, type Html } from './views.ts';

export type DetailParts = {
  course: CmsCourseDetail; stats?: CourseStats; reviewCount: number; learning: boolean;
  crumbs: Html; actions: Html; wishlist: Html; reviews: Html | string; help?: Html; storefront: boolean;
};

const partSize = 4;
const lockIcon = raw('<svg class="lock" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2h.5A1.5 1.5 0 0 1 13.5 8.5v5A1.5 1.5 0 0 1 12 15H4a1.5 1.5 0 0 1-1.5-1.5v-5A1.5 1.5 0 0 1 4 7zm1.5 0h4V5a2 2 0 0 0-4 0z"/></svg>');
const playIcon = raw('<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7"/><path d="m6.5 5.2 4 2.8-4 2.8z"/></svg>');
const factIcons = {
  lessons: '<path d="M4 5h16v11H4zM8 20h8M12 16v4"/>',
  time: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  period: '<path d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5"/>',
  level: '<path d="M5 20V14M12 20V9M19 20V4"/>',
} as const;
const factIcon = (name: keyof typeof factIcons) => raw(`<svg viewBox="0 0 24 24" aria-hidden="true">${factIcons[name]}</svg>`);

// Storefront copy for the preview site. A real deployment fills these from the course description instead.
const audiences: Record<string, string[]> = {
  '디자인': ['화면을 만들 때마다 규칙이 흔들려 고민인 디자이너', '디자인 파일을 팀과 함께 관리해야 하는 실무자', '개발자와 같은 언어로 소통하고 싶은 기획자'],
  '개발': ['웹 개발을 처음 시작하는 입문자', '퍼블리싱 기본기를 다시 다지고 싶은 주니어', '직접 만든 결과물로 포트폴리오를 채우고 싶은 분'],
  '업무 활용': ['반복 업무에 매주 시간을 쏟고 있는 직장인', '숫자를 한눈에 보여주는 보고서가 필요한 분', '도구를 바꾸지 않고 일하는 방식을 개선하고 싶은 팀'],
  'AI 활용': ['AI를 업무에 써보고 싶지만 어디서 시작할지 모르는 분', '회의록·메일·보고서 작성 시간을 줄이고 싶은 직장인', '팀에 AI 활용법을 전파해야 하는 리더'],
  '커리어': ['이직·취업을 앞두고 포트폴리오를 정리하는 분', '프로젝트를 한 문장으로 설명하기 어려운 분', '서류와 면접에서 설득력을 높이고 싶은 분'],
};
const instructorBios: Record<string, string> = {
  '한서윤': '10년 차 프로덕트 디자이너. 핀테크와 커머스 서비스의 디자인 시스템을 처음부터 구축하고 운영했습니다.',
  '김도현': '웹 프론트엔드 개발자이자 교육자. 누적 수강생 2만 명과 함께 "처음 만드는 웹페이지"를 완성해 왔습니다.',
  '이지연': '데이터 분석가. 대기업 전략팀에서 매주 경영 보고서를 만들며 쌓은 시각화 노하우를 전합니다.',
  '박지훈': '업무 자동화 컨설턴트. 50개 이상 팀의 반복 업무를 노코드 도구로 자동화했습니다.',
  '정다은': 'UI 디자이너. 스타트업 세 곳의 피그마 디자인 파일을 정리하며 팀 협업 방식을 바꿔 왔습니다.',
  '오세린': 'UX 라이터·커리어 코치. 서비스 문구 가이드를 만들고, 디자이너 포트폴리오 리뷰를 300건 넘게 진행했습니다.',
  '이준호': '웹 접근성 전문가. 공공·금융 서비스의 접근성 인증 심사와 개선 컨설팅을 맡고 있습니다.',
  '문가은': 'AI 활용 트레이너. 기업 교육으로 직장인 5천 명에게 업무용 프롬프트 작성법을 가르쳤습니다.',
};
// Instructor avatars rendered by scripts/render-course-thumbs.mjs.
const instructorPhotos: Record<string, string> = {
  '한서윤': 'site/demo/instructor-han-seoyun-d05b718014.webp',
  '정다은': 'site/demo/instructor-jung-daeun-a837b4fc7e.webp',
  '김도현': 'site/demo/instructor-kim-dohyun-3beff05dbd.webp',
  '이지연': 'site/demo/instructor-lee-jiyeon-71d6aa3a5c.webp',
  '이준호': 'site/demo/instructor-lee-junho-0d601b01a1.webp',
  '문가은': 'site/demo/instructor-moon-gaeun-c699c944d8.webp',
  '오세린': 'site/demo/instructor-oh-serin-92c1221ce5.webp',
  '박지훈': 'site/demo/instructor-park-jihoon-d185a251a7.webp',
};
const faqs = [
  ['수강 기간이 있나요?', '무료 강의는 기간 제한 없이 들을 수 있고, 유료 강의는 강의별 수강 기간 동안 무제한으로 반복 수강할 수 있습니다.'],
  ['모바일에서도 들을 수 있나요?', 'PC, 태블릿, 스마트폰 브라우저에서 모두 수강할 수 있고 마지막으로 본 차시부터 이어서 학습합니다.'],
  ['수료증이 발급되나요?', '필수 차시를 모두 완료하면 내 강의에서 수료 상태를 확인할 수 있습니다.'],
  ['환불 규정이 궁금해요.', '결제 후 7일 이내, 수강 진도 10% 미만이면 전액 환불됩니다. 자세한 내용은 이용 안내를 확인해 주세요.'],
] as const;

// The first sentence of the description works as the one-line promise under the title.
const won = (value: number) => `${value.toLocaleString('ko-KR')}원`;
const joined = (...items: string[]) => items.filter(Boolean).join(' · ');
const lead = (text: string) => /^.*?[.!?](?=\s|$)/.exec(text.trim())?.[0] ?? text.trim();

export function duration(seconds: number) {
  if (seconds <= 0) return '';
  const total = Math.ceil(seconds / 60);
  if (total < 60) return `${total}분`;
  return `${Math.floor(total / 60)}시간${total % 60 ? ` ${total % 60}분` : ''}`;
}

function curriculum(slug: string, lessons: CmsLessonSummary[], learning: boolean) {
  const parts: CmsLessonSummary[][] = [];
  for (let index = 0; index < lessons.length; index += partSize) parts.push(lessons.slice(index, index + partSize));
  return html`<div class="curriculum-parts">${parts.map((part, partIndex) => html`<details class="curriculum-part" ${partIndex < 2 ? raw('open') : ''}>
    <summary><span class="part-label">PART ${partIndex + 1}</span><strong>${partIndex * partSize + 1}강 – ${partIndex * partSize + part.length}강</strong>
      <span class="part-meta">${joined(`${part.length}개 차시`, duration(part.reduce((sum, lesson) => sum + lesson.duration_seconds, 0)))}</span></summary>
    <ol class="part-lessons">${part.map((lesson, index) => {
      const open = learning || Boolean(lesson.is_preview);
      const number = partIndex * partSize + index + 1;
      const row = html`<span class="lesson-no">${String(number).padStart(2, '0')}</span>
        <span class="lesson-name">${lesson.title}${lesson.is_preview && !learning ? html`<span class="preview-tag">미리보기</span>` : ''}${open ? '' : html`<span class="sr-only">(수강 등록 후 열림)</span>`}</span>
        <span class="lesson-time">${open ? playIcon : lockIcon}${minutes(lesson.duration_seconds)}</span>`;
      return html`<li class="${open ? '' : 'locked'}">${open ? html`<a href="${lessonPath(slug, lesson.id)}">${row}</a>` : html`<div>${row}</div>`}</li>`;
    })}</ol></details>`)}</div>`;
}

function instructorCard(course: CmsCourseDetail, storefront: boolean) {
  const bio = (storefront ? instructorBios[course.instructor] : undefined)
    ?? `${course.subject || '실무'} 분야의 경험을 바탕으로 바로 쓸 수 있는 방법을 전합니다.`;
  const avatar = storefront ? demoImageUrl(instructorPhotos[course.instructor] ?? '') : null;
  const photo = avatar
    ? html`<img class="instructor-photo" src=${avatar} width="88" height="88" alt="" loading="lazy">`
    : html`<span class="instructor-photo instructor-initial" aria-hidden="true">${course.instructor.slice(0, 1)}</span>`;
  return html`<section class="detail-panel" id="instructor" aria-labelledby="instructor-heading">
    <div class="section-heading"><h2 id="instructor-heading">강사 소개</h2></div>
    <div class="instructor-card">${photo}
      <div><strong>${course.instructor}<small>강사</small></strong><p>${bio}</p></div></div>
  </section>`;
}

export function courseDetailPage(parts: DetailParts) {
  const { course, stats, reviewCount, learning } = parts;
  const lessonSeconds = course.lessons.reduce((sum, item) => sum + item.duration_seconds, 0);
  const hasReviews = parts.reviews !== '';
  const period = course.duration_days ? `${course.duration_days}일` : parts.storefront ? '평생 소장' : '제한 없음';
  const totalTime = duration(lessonSeconds);
  const facts = [
    { icon: 'lessons' as const, label: '강의 구성', value: `${course.lessons.length}개 차시` },
    { icon: 'time' as const, label: '총 학습 시간', value: totalTime || '-' },
    { icon: 'period' as const, label: '수강 기간', value: period },
    { icon: 'level' as const, label: '난이도', value: course.level || '전체' },
  ];
  const audience = parts.storefront ? audiences[course.subject] : undefined;
  const rating = stats?.rating ?? null;
  const discount = discountOf(course, stats);
  const story = parts.storefront && Object.hasOwn(courseStories, course.slug) ? courseStories[course.slug] : undefined;
  const storyImage = story ? demoImageUrl(story.image) : null;
  return html`${parts.crumbs}
    <div class="detail-grid detail-store"><section class="detail-main">
      <div class="detail-cover">${courseCover(course, true)}</div>
      <header class="detail-head">
        <div class="detail-labels">${[course.subject, course.level].filter(Boolean).map(label => html`<span>${label}</span>`)}</div>
        <h1>${course.title}</h1>
        ${lead(course.description) ? html`<p class="detail-lead">${lead(course.description)}</p>` : ''}
        <div class="detail-summary">${rating !== null && hasReviews ? html`<a class="detail-rating" href="#reviews">${stars(rating)}<strong>${rating.toFixed(1)}</strong><span>(${reviewCount.toLocaleString('ko-KR')})</span></a>` : ''}
          <span>${course.instructor} 강사</span><span>찜 ${(stats?.wishlistCount ?? 0).toLocaleString('ko-KR')}</span></div>
      </header>
      <ul class="detail-facts">${facts.map(fact => html`<li>${factIcon(fact.icon)}<span>${fact.label}</span><strong>${fact.value}</strong></li>`)}</ul>
      <nav class="detail-tabs" aria-label="강의 정보"><a href="#intro">강의 소개</a><a href="#curriculum">커리큘럼 <small>${course.lessons.length}</small></a>
        ${course.instructor ? html`<a href="#instructor">강사 소개</a>` : ''}${hasReviews ? html`<a href="#reviews">수강 후기 <small>${reviewCount.toLocaleString('ko-KR')}</small></a>` : ''}</nav>
      <section class="detail-panel" id="intro" aria-label="강의 소개">
        ${storyImage ? html`<img class="story-visual" src="${storyImage}" width="1600" height="640" alt="${course.instructor} 강사가 전하는 강의 소개" loading="lazy">` : ''}
        <div class="prose">${course.descriptionHtml ? raw(course.descriptionHtml) : course.description}</div></section>
      ${story ? html`<section class="detail-panel" aria-labelledby="change-heading"><div class="section-heading"><h2 id="change-heading">수강 전과 후, 이렇게 달라져요</h2></div>
        <ol class="change-list">${story.changes.map(([before, after]) => html`<li><p class="change-before"><span>수강 전</span>${before}</p>
          <p class="change-after"><span>수강 후</span>${after}</p></li>`)}</ol>
        <p class="change-result"><span>완강하면 남는 것</span><strong>${story.result}</strong></p></section>` : ''}
      ${audience ? html`<section class="detail-panel" aria-labelledby="audience-heading"><div class="section-heading"><h2 id="audience-heading">이런 분께 추천해요</h2></div>
        <ul class="audience-list">${audience.map(item => html`<li>${item}</li>`)}</ul></section>` : ''}
      <section class="detail-panel" id="curriculum" aria-labelledby="curriculum-heading">
        <div class="section-heading"><h2 id="curriculum-heading">커리큘럼</h2><span class="meta">${joined(`${course.lessons.length}개 차시`, totalTime)}</span></div>
        ${course.lessons.length ? curriculum(course.slug, course.lessons, learning) : html`<p>공개된 차시가 없습니다.</p>`}
        ${parts.help ?? ''}
      </section>
      ${course.instructor ? instructorCard(course, parts.storefront) : ''}
      ${parts.reviews}
      ${parts.storefront ? html`<section class="detail-panel" aria-labelledby="faq-heading"><div class="section-heading"><h2 id="faq-heading">자주 묻는 질문</h2></div>
        <div class="detail-faq">${faqs.map(([q, a]) => html`<details><summary>${q}</summary><p>${a}</p></details>`)}</div></section>` : ''}
    </section>
    <aside class="detail-side" id="course-actions" aria-label="수강 신청"><div class="card side-card">
      <p class="side-title">${course.title}</p>
      ${discount ? html`<div class="side-price"><s><span class="sr-only">정가 </span>${won(discount.list)}</s>
          <p><em><span class="sr-only">할인율 </span>${discount.percent}%</em><strong class="price">${won(discount.sale)}</strong></p>
          <span>${discount.months}개월 할부 시 <b>월 ${won(discount.monthly)}</b></span></div>`
        : html`<strong class="price${course.access_type === 'free' ? ' is-free' : ''}">${price(course)}</strong>`}
      <ul class="side-benefits"><li>${joined(`${course.lessons.length}개 차시`, totalTime)}</li><li>${course.duration_days ? `${course.duration_days}일 동안 반복 수강` : parts.storefront ? '기간 제한 없이 평생 소장' : '수강 기간 제한 없음'}</li>
        <li>PC·모바일 이어보기</li>${parts.storefront ? html`<li>수강생 전용 학습 라운지</li>` : ''}</ul>
      <div class="actions">${parts.actions}${parts.wishlist}</div>
    </div></aside></div>
    <div class="mobile-cta"><div><strong>${discount ? html`<em>${discount.percent}%</em> ${won(discount.sale)}` : price(course)}</strong><span>${course.lessons.length}개 차시</span></div>
      <a class="button" href="${learning ? `${coursePath(course.slug)}/continue` : '#course-actions'}">${learning ? '이어서 학습하기' : '수강 신청하기'}</a></div>`;
}
