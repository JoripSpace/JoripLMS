// Renders the demo storefront images from the instructor studio photos in scripts/thumb-sources:
//   course-thumb-<slug>-<hash>.webp   960x600 course thumbnail with the marketing copy baked in
//   promo-<name>-<hash>.webp          2112x504 home banner with the copy baked in (promo-<name>-m: 780x560 for phones)
//   course-story-<slug>-<hash>.webp   1600x640 key visual that opens the course introduction
//   instructor-<name>-<hash>.webp     240x240 instructor avatar
// Run: node scripts/render-course-thumbs.mjs [chrome-path]
// Files are content-addressed (sha1:10), so unchanged output keeps its URL. Prints "kind<TAB>id<TAB>file<TAB>background".
import { createHash } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const assets = resolve('frontend/demo-assets');
const sources = resolve('scripts/thumb-sources');
const chrome = process.argv[2] ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
// SUIT, the typeface of the learner site. Set THUMB_FONT to a local font file to render offline.
const fontUrl = process.env.THUMB_FONT ? pathToFileURL(process.env.THUMB_FONT).href
  : 'https://cdn.jsdelivr.net/gh/sun-typeface/SUIT@2/fonts/variable/woff2/SUIT-Variable.woff2';
const thumbSize = { width: 960, height: 600 };
const promoSize = { width: 2112, height: 504 };
const promoMobileSize = { width: 780, height: 560 };
const storySize = { width: 1600, height: 640 };
const avatarSize = 240;
const backgroundTolerance = 34;

// accent: chip and highlight colour. photo: file name in scripts/thumb-sources without the extension.
export const thumbs = [
  { slug: 'design-system-basics', photo: 'han-seoyun', chip: ['BEST', '입문 필수'], lines: ['디자인 시스템,', '처음부터 제대로'], who: '한서윤', accent: '#1d4ed8' },
  { slug: 'component-workshop', photo: 'han-seoyun-2', chip: ['심화', '실무 프로젝트'], lines: ['버튼 하나도', '시스템답게'], who: '한서윤', accent: '#be123c' },
  { slug: 'web-publishing-basics', photo: 'kim-dohyun', chip: ['NEW', '2026 개정'], lines: ['HTML·CSS로', '첫 웹페이지'], who: '김도현', accent: '#0f766e' },
  { slug: 'web-production-lab', photo: 'kim-dohyun-2', chip: ['실습', '포트폴리오 완성'], lines: ['소개 페이지', '끝까지 완성'], who: '김도현', accent: '#b45309' },
  { slug: 'javascript-first-steps', photo: 'kim-dohyun-3', chip: ['왕초보', '코딩 첫걸음'], lines: ['클릭 한 번에', '움직이는 화면'], who: '김도현', accent: '#15803d' },
  { slug: 'practical-data-visualization', photo: 'lee-jiyeon', chip: ['실무', '보고서 필수'], lines: ['한눈에 읽히는', '차트 선택법'], who: '이지연', accent: '#6d28d9' },
  { slug: 'spreadsheet-dashboard', photo: 'lee-jiyeon-2', chip: ['업무 효율', '엑셀·시트'], lines: ['숫자만 바꾸면', '자동 대시보드'], who: '이지연', accent: '#047857' },
  { slug: 'work-automation', photo: 'park-jihoon', chip: ['업무 효율', '노코드'], lines: ['반복 업무,', '이제 자동으로'], who: '박지훈', accent: '#b45309' },
  { slug: 'figma-auto-layout', photo: 'jung-daeun', chip: ['NEW', '디자이너 추천'], lines: ['안 무너지는', '피그마 파일'], who: '정다은', accent: '#c2410c' },
  { slug: 'ux-writing-basics', photo: 'oh-serin', chip: ['입문', '기획자·디자이너'], lines: ['버튼 문구 하나로', '달라지는 클릭'], who: '오세린', accent: '#be185d' },
  { slug: 'design-portfolio-review', photo: 'oh-serin-2', chip: ['커리어', '취업·이직'], lines: ['서류 합격하는', '포트폴리오'], who: '오세린', accent: '#7e22ce' },
  { slug: 'web-accessibility-check', photo: 'lee-junho', chip: ['체크리스트', '실무 점검'], lines: ['모두가 쓰는 웹,', '접근성 점검'], who: '이준호', accent: '#1e40af' },
  { slug: 'ai-prompt-for-work', photo: 'moon-gaeun', chip: ['NEW', '인기 급상승'], lines: ['퇴근이 빨라지는', 'AI 프롬프트'], who: '문가은', accent: '#be123c' },
  { slug: 'ai-report-draft', photo: 'moon-gaeun-2', chip: ['AI 실무', '직장인 추천'], lines: ['보고서 초안,', 'AI와 30분 완성'], who: '문가은', accent: '#4338ca' },
];
export const promos = [
  { name: 'design-system', photo: 'han-seoyun-3', chip: '무료 공개', lines: ['흔들리지 않는 UI,', '규칙부터 세우세요'], sub: '팀이 함께 쓰는 디자인 시스템, 10개 차시로 끝내기', cta: '무료로 시작하기', accent: '#1d4ed8' },
  { name: 'ai-prompts', photo: 'moon-gaeun-3', chip: 'NEW', lines: ['칼퇴를 부르는', 'AI 프롬프트 공식'], sub: '회의록·메일·요약까지, 매일 30분을 돌려받는 법', cta: '강의 자세히 보기', accent: '#be123c' },
  { name: 'spreadsheet', photo: 'lee-jiyeon-3', chip: '35% 할인', lines: ['주간 보고,', '숫자만 바꾸면 끝'], sub: '한 번 만들어 계속 쓰는 스프레드시트 대시보드', cta: '강의 자세히 보기', accent: '#047857' },
];
// The key visual uses a different shot from the thumbnail so the detail page does not repeat its own cover.
export const stories = [
  { slug: 'design-system-basics', photo: 'han-seoyun-2', lines: ['규칙이 없으면', '화면은 매번 달라집니다'], sub: '버튼 하나부터 팀의 규칙으로 만드는 법을 알려드려요.', who: '한서윤', role: '프로덕트 디자이너 · 10년 차', accent: '#1d4ed8' },
  { slug: 'component-workshop', photo: 'han-seoyun-3', lines: ['컴포넌트는', '문서까지가 완성입니다'], sub: '상태와 변형을 정리해 팀이 같이 쓰는 문서를 만듭니다.', who: '한서윤', role: '프로덕트 디자이너 · 10년 차', accent: '#be123c' },
  { slug: 'web-publishing-basics', photo: 'kim-dohyun-2', lines: ['처음 만드는 웹페이지,', '구조부터 잡으면 쉽습니다'], sub: 'HTML과 CSS, 꼭 필요한 것만 순서대로 익혀요.', who: '김도현', role: '프론트엔드 개발자 · 교육자', accent: '#0f766e' },
  { slug: 'web-production-lab', photo: 'kim-dohyun-3', lines: ['따라 치는 코드 말고', '내 손으로 끝까지'], sub: '소개 페이지 하나를 구조부터 마무리 점검까지 완성합니다.', who: '김도현', role: '프론트엔드 개발자 · 교육자', accent: '#b45309' },
  { slug: 'javascript-first-steps', photo: 'kim-dohyun', lines: ['코딩이 처음이어도', '클릭하면 움직입니다'], sub: '값, 변수, 이벤트. 딱 세 가지로 화면을 움직여 봐요.', who: '김도현', role: '프론트엔드 개발자 · 교육자', accent: '#15803d' },
  { slug: 'practical-data-visualization', photo: 'lee-jiyeon-3', lines: ['좋은 차트는', '설명이 필요 없습니다'], sub: '데이터에 맞는 차트를 고르는 기준을 드립니다.', who: '이지연', role: '데이터 분석가', accent: '#6d28d9' },
  { slug: 'spreadsheet-dashboard', photo: 'lee-jiyeon', lines: ['매주 만드는 보고서,', '한 번만 만드세요'], sub: '숫자만 바꾸면 갱신되는 대시보드를 함께 만듭니다.', who: '이지연', role: '데이터 분석가', accent: '#047857' },
  { slug: 'work-automation', photo: 'park-jihoon-2', lines: ['반복 업무는', '사람이 할 일이 아닙니다'], sub: '코딩 없이 자동화 흐름을 설계하는 법을 알려드려요.', who: '박지훈', role: '업무 자동화 컨설턴트', accent: '#b45309' },
  { slug: 'figma-auto-layout', photo: 'jung-daeun-2', lines: ['문구가 길어져도', '무너지지 않는 파일'], sub: '오토레이아웃 규칙 몇 가지면 수정이 두렵지 않습니다.', who: '정다은', role: 'UI 디자이너', accent: '#c2410c' },
  { slug: 'ux-writing-basics', photo: 'oh-serin-2', lines: ['사용자는 화면을', '읽지 않고 훑습니다'], sub: '그래서 버튼 문구 하나가 클릭을 바꿉니다.', who: '오세린', role: 'UX 라이터 · 커리어 코치', accent: '#be185d' },
  { slug: 'design-portfolio-review', photo: 'oh-serin', lines: ['포트폴리오는 작품집이 아니라', '설득하는 문서입니다'], sub: '300건 넘게 리뷰하며 찾은 합격 구성을 나눕니다.', who: '오세린', role: 'UX 라이터 · 커리어 코치', accent: '#7e22ce' },
  { slug: 'web-accessibility-check', photo: 'lee-junho-2', lines: ['접근성은 배려가 아니라', '품질입니다'], sub: '키보드와 화면 낭독기로 직접 점검하는 법을 익혀요.', who: '이준호', role: '웹 접근성 전문가', accent: '#1e40af' },
  { slug: 'ai-prompt-for-work', photo: 'moon-gaeun-2', lines: ['AI에게 일 시키는 법,', '따로 있습니다'], sub: '역할·맥락·형식, 세 가지만 넣으면 결과가 달라져요.', who: '문가은', role: 'AI 활용 트레이너', accent: '#be123c' },
  { slug: 'ai-report-draft', photo: 'moon-gaeun-3', lines: ['빈 문서 앞에서', '더는 멈추지 마세요'], sub: '목차부터 사실 확인까지, AI와 30분에 초안을 끝냅니다.', who: '문가은', role: 'AI 활용 트레이너', accent: '#4338ca' },
];
export const avatars = ['han-seoyun', 'kim-dohyun', 'lee-jiyeon', 'park-jihoon', 'jung-daeun', 'oh-serin', 'lee-junho', 'moon-gaeun'];

const escape = (text) => text.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const hex = (rgb) => '#' + rgb.map((value) => Math.round(value).toString(16).padStart(2, '0')).join('');

// The studio photos have a flat backdrop, so the subject is every pixel that differs from the corner colour.
const analysed = new Map();
async function analyse(photo) {
  if (analysed.has(photo)) return analysed.get(photo);
  const file = join(sources, `${photo}.webp`);
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const at = (x, y) => (y * width + x) * 3;
  const background = [0, 1, 2].map((channel) => {
    const values = [];
    for (let y = 8; y < 48; y += 2) for (let x = 8; x < 48; x += 2) values.push(data[at(x, y) + channel]);
    return values.sort((a, b) => a - b)[values.length >> 1];
  });
  const subject = (x, y) => {
    const i = at(x, y);
    return Math.abs(data[i] - background[0]) + Math.abs(data[i + 1] - background[1]) + Math.abs(data[i + 2] - background[2]) > backgroundTolerance;
  };
  const columns = new Array(width).fill(0);
  const rows = new Array(height).fill(0);
  for (let y = 0; y < height; y += 2) for (let x = 0; x < width; x += 2) if (subject(x, y)) { columns[x] += 1; rows[y] += 1; }
  const minimum = 6;
  const left = columns.findIndex((count) => count >= minimum);
  const right = columns.findLastIndex((count) => count >= minimum);
  const top = rows.findIndex((count) => count >= minimum);
  const bottom = rows.findLastIndex((count) => count >= minimum);
  // The head is the widest run of subject pixels in the top fifth of the figure.
  const headBottom = top + Math.round((bottom - top) * 0.2);
  let headLeft = width; let headRight = 0;
  for (let y = top; y < headBottom; y += 2) for (let x = left; x <= right; x += 2) if (subject(x, y)) { headLeft = Math.min(headLeft, x); headRight = Math.max(headRight, x); }
  const result = { file, width, height, background: hex(background), left, right, top, bottom, headCenter: (headLeft + headRight) / 2, headWidth: headRight - headLeft };
  analysed.set(photo, result);
  return result;
}

// Places the photo so the figure fills the frame height and stands at `anchor` (0..1) of its width.
function placement(photo, frame, anchor, headroom) {
  const figure = photo.bottom - photo.top;
  const scale = (frame.height * (1 - headroom)) / figure;
  const center = (photo.left + photo.right) / 2;
  let x = frame.width * anchor - center * scale;
  x = Math.min(x, frame.width - 24 - photo.right * scale); // keep the figure inside the right edge
  return { scale, x, y: frame.height * headroom - photo.top * scale, figureLeft: x + photo.left * scale };
}

const base = (frame, photo, spot) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Thumb; src: url('${fontUrl}'); font-weight: 100 900; }
* { margin: 0; box-sizing: border-box; }
html, body { width: ${frame.width}px; height: ${frame.height}px; overflow: hidden; }
body { position: relative; background: ${photo.background}; font-family: Thumb, sans-serif; color: #0b1220; letter-spacing: -0.03em; }
.photo { position: absolute; left: ${spot.x}px; top: ${spot.y}px; width: ${photo.width * spot.scale}px; height: ${photo.height * spot.scale}px; }`;

function thumbPage(thumb, photo) {
  const spot = placement(photo, thumbSize, 0.76, 0.07);
  const room = Math.max(250, Math.min(520, Math.round(spot.figureLeft - 56 - 30)));
  return `${base(thumbSize, photo, spot)}
.copy { position: absolute; left: 56px; bottom: 104px; width: ${room}px; }
.chip { display: inline-flex; align-items: stretch; height: 52px; border-radius: 9px; overflow: hidden; font-size: 28px; font-weight: 700; margin-bottom: 26px; }
.chip b { display: flex; align-items: center; padding: 0 16px; background: ${thumb.accent}; color: #fff; font-weight: 800; letter-spacing: 0; }
.chip span { display: flex; align-items: center; padding: 0 16px; background: #0b1220; color: #fff; }
h1 { font-size: 74px; line-height: 1.16; font-weight: 800; letter-spacing: -0.05em; }
h1 span { display: block; white-space: nowrap; }
h1 em { font-style: normal; color: ${thumb.accent}; }
.who { position: absolute; left: 58px; bottom: 46px; font-size: 30px; font-weight: 650; color: rgba(11,18,32,.64); }
</style></head><body>
<img class="photo" src="${pathToFileURL(photo.file)}">
<div class="copy"><div class="chip"><b>${escape(thumb.chip[0])}</b><span>${escape(thumb.chip[1])}</span></div>
<h1><span>${escape(thumb.lines[0])}</span><span><em>${escape(thumb.lines[1])}</em></span></h1></div>
<div class="who">${escape(thumb.who)} 강사</div>
<script>for (const h of document.querySelectorAll('h1')) { let size = 74; while (size > 40 && [...h.children].some(s => s.scrollWidth > ${room})) h.style.fontSize = (size -= 2) + 'px'; }</script>
</body></html>`;
}

const fit = (selector, size, minimum, room) => `<script>for (const h of document.querySelectorAll('${selector}')) { let size = ${size}; while (size > ${minimum} && [...h.children].some(s => s.scrollWidth > ${room})) h.style.fontSize = (size -= 2) + 'px'; }</script>`;

// Wide banner: copy on the left, the instructor right of centre so the carousel controls stay clear in the corner.
function promoPage(promo, photo) {
  const spot = placement(photo, promoSize, 0.7, 0.05);
  const left = 150;
  const room = Math.max(520, Math.round(spot.figureLeft - left - 60));
  return `${base(promoSize, photo, spot)}
.copy { position: absolute; left: ${left}px; top: 50%; transform: translateY(-50%); width: ${room}px; }
.chip { display: inline-flex; align-items: center; height: 46px; padding: 0 18px; border-radius: 23px; background: ${promo.accent}; color: #fff; font-size: 25px; font-weight: 800; letter-spacing: -0.01em; margin-bottom: 22px; }
h1 { font-size: 80px; line-height: 1.18; font-weight: 800; letter-spacing: -0.05em; }
h1 span { display: block; white-space: nowrap; }
h1 em { font-style: normal; color: ${promo.accent}; }
p { margin-top: 20px; font-size: 31px; font-weight: 550; color: rgba(11,18,32,.72); white-space: nowrap; }
.cta { display: inline-flex; align-items: center; gap: 10px; height: 62px; margin-top: 30px; padding: 0 30px; border-radius: 31px; background: #0b1220; color: #fff; font-size: 27px; font-weight: 700; letter-spacing: -0.02em; }
</style></head><body>
<img class="photo" src="${pathToFileURL(photo.file)}">
<div class="copy"><div class="chip">${escape(promo.chip)}</div>
<h1><span>${escape(promo.lines[0])}</span><span><em>${escape(promo.lines[1])}</em></span></h1>
<p>${escape(promo.sub)}</p><div class="cta">${escape(promo.cta)} <span>→</span></div></div>
${fit('h1', 80, 52, room)}
</body></html>`;
}

function promoMobilePage(promo, photo) {
  const spot = placement(photo, promoMobileSize, 0.74, 0.2);
  const room = Math.max(380, Math.round(spot.figureLeft - 44 + 110));
  return `${base(promoMobileSize, photo, spot)}
.copy { position: absolute; left: 44px; top: 50px; width: ${room}px; }
.chip { display: inline-flex; align-items: center; height: 44px; padding: 0 18px; border-radius: 22px; background: ${promo.accent}; color: #fff; font-size: 24px; font-weight: 800; margin-bottom: 20px; }
h1 { font-size: 62px; line-height: 1.2; font-weight: 800; letter-spacing: -0.05em; text-shadow: 0 0 18px ${photo.background}, 0 0 18px ${photo.background}; }
h1 span { display: block; white-space: nowrap; }
h1 em { font-style: normal; color: ${promo.accent}; }
.cta { position: absolute; left: 44px; bottom: 66px; display: inline-flex; align-items: center; gap: 10px; height: 64px; padding: 0 30px; border-radius: 32px; background: #0b1220; color: #fff; font-size: 27px; font-weight: 700; }
</style></head><body>
<img class="photo" src="${pathToFileURL(photo.file)}">
<div class="copy"><div class="chip">${escape(promo.chip)}</div>
<h1><span>${escape(promo.lines[0])}</span><span><em>${escape(promo.lines[1])}</em></span></h1></div>
<div class="cta">${escape(promo.cta)} <span>→</span></div>
${fit('h1', 62, 40, room)}
</body></html>`;
}

function storyPage(story, photo) {
  const spot = placement(photo, storySize, 0.78, 0.06);
  const left = 96;
  const room = Math.max(560, Math.round(spot.figureLeft - left - 40));
  return `${base(storySize, photo, spot)}
.copy { position: absolute; left: ${left}px; top: 50%; transform: translateY(-50%); width: ${room}px; }
.mark { font-size: 120px; line-height: .6; font-weight: 900; color: ${story.accent}; height: 62px; }
h1 { font-size: 72px; line-height: 1.22; font-weight: 800; letter-spacing: -0.05em; }
h1 span { display: block; white-space: nowrap; }
h1 em { font-style: normal; color: ${story.accent}; }
p { margin-top: 26px; font-size: 31px; line-height: 1.45; font-weight: 500; color: rgba(11,18,32,.74); max-width: ${room}px; }
.who { margin-top: 44px; display: flex; align-items: center; gap: 16px; font-size: 28px; font-weight: 800; }
.who i { width: 44px; height: 4px; background: #0b1220; }
.who span { font-weight: 550; color: rgba(11,18,32,.62); }
</style></head><body>
<img class="photo" src="${pathToFileURL(photo.file)}">
<div class="copy"><div class="mark">“</div>
<h1><span>${escape(story.lines[0])}</span><span><em>${escape(story.lines[1])}</em></span></h1>
<p>${escape(story.sub)}</p>
<div class="who"><i></i>${escape(story.who)} 강사 <span>${escape(story.role)}</span></div></div>
${fit('h1', 72, 44, room)}
</body></html>`;
}

function avatarPage(photo) {
  const frame = { width: avatarSize, height: avatarSize };
  const scale = avatarSize / (photo.headWidth * 1.9);
  const spot = { scale, x: avatarSize / 2 - photo.headCenter * scale, y: avatarSize * 0.1 - photo.top * scale };
  return `${base(frame, photo, spot)}</style></head><body><img class="photo" src="${pathToFileURL(photo.file)}"></body></html>`;
}

function screenshot(work, id, pageHtml, frame) {
  const htmlFile = join(work, `${id}.html`);
  const shot = join(work, `${id}.png`);
  writeFileSync(htmlFile, pageHtml);
  const result = spawnSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--allow-file-access-from-files', '--virtual-time-budget=8000',
    `--window-size=${frame.width},${frame.height}`, `--screenshot=${shot}`, pathToFileURL(htmlFile).href], { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(`chrome failed for ${id}: ${result.stderr}`);
  return readFileSync(shot);
}

async function publish(prefix, frame, png) {
  const bytes = await sharp(png).resize(frame.width, frame.height).webp({ quality: 86, effort: 6 }).toBuffer();
  const hash = createHash('sha1').update(bytes).digest('hex').slice(0, 10);
  const pattern = new RegExp(`^${prefix}-[a-f0-9]{10}\\.webp$`);
  for (const old of readdirSync(assets).filter((name) => pattern.test(name))) unlinkSync(join(assets, old));
  const name = `${prefix}-${hash}.webp`;
  writeFileSync(join(assets, name), bytes);
  return name;
}

const work = mkdtempSync(join(tmpdir(), 'course-thumbs-'));
try {
  for (const thumb of thumbs) {
    const photo = await analyse(thumb.photo);
    console.log(['thumb', thumb.slug, await publish(`course-thumb-${thumb.slug}`, thumbSize, screenshot(work, thumb.slug, thumbPage(thumb, photo), thumbSize)), photo.background].join('\t'));
  }
  for (const promo of promos) {
    const photo = await analyse(promo.photo);
    console.log(['promo', promo.name, await publish(`promo-${promo.name}`, promoSize, screenshot(work, `promo-${promo.name}`, promoPage(promo, photo), promoSize)), photo.background].join('\t'));
    console.log(['promo-m', promo.name, await publish(`promo-${promo.name}-m`, promoMobileSize, screenshot(work, `promo-${promo.name}-m`, promoMobilePage(promo, photo), promoMobileSize)), photo.background].join('\t'));
  }
  for (const story of stories) {
    const photo = await analyse(story.photo);
    console.log(['story', story.slug, await publish(`course-story-${story.slug}`, storySize, screenshot(work, `story-${story.slug}`, storyPage(story, photo), storySize)), photo.background].join('\t'));
  }
  for (const name of avatars) {
    const photo = await analyse(name);
    const frame = { width: avatarSize, height: avatarSize };
    console.log(['avatar', name, await publish(`instructor-${name}`, frame, screenshot(work, `avatar-${name}`, avatarPage(photo), frame)), photo.background].join('\t'));
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
