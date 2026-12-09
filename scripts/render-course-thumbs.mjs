// Renders the demo storefront images from the instructor studio photos in scripts/thumb-sources:
//   course-thumb-<slug>-<hash>.webp   960x600 course thumbnail with the marketing copy baked in
//   promo-<name>-<hash>.webp          1400x626 home banner art (copy is rendered as HTML over it)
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
const promoSize = { width: 1400, height: 626 };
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
  { name: 'design-system', photo: 'han-seoyun' },
  { name: 'ai-prompts', photo: 'moon-gaeun' },
  { name: 'spreadsheet', photo: 'lee-jiyeon-2' },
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

function promoPage(photo) {
  const spot = placement(photo, promoSize, 0.8, 0.06);
  return `${base(promoSize, photo, spot)}</style></head><body><img class="photo" src="${pathToFileURL(photo.file)}"></body></html>`;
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
    console.log(['promo', promo.name, await publish(`promo-${promo.name}`, promoSize, screenshot(work, `promo-${promo.name}`, promoPage(photo), promoSize)), photo.background].join('\t'));
  }
  for (const name of avatars) {
    const photo = await analyse(name);
    const frame = { width: avatarSize, height: avatarSize };
    console.log(['avatar', name, await publish(`instructor-${name}`, frame, screenshot(work, `avatar-${name}`, avatarPage(photo), frame)), photo.background].join('\t'));
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
