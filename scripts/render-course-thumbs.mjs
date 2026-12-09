// Renders the demo course thumbnails: the approved instructor covers with the marketing copy baked into the image,
// the way commercial course stores ship them. Run: node scripts/render-course-thumbs.mjs [chrome-path]
// Output: frontend/demo-assets/course-thumb-<slug>-<sha1:10>.webp (content-addressed, so identical copy keeps its URL).
import { createHash } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const assets = resolve('frontend/demo-assets');
const chrome = process.argv[2] ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const fontFile = process.env.THUMB_FONT ?? 'C:/Windows/Fonts/NotoSansKR-VF.ttf';
const width = 960;
const height = 600;

// tone: [chip background, highlight colour]
export const thumbs = [
  { slug: 'design-system-basics', chip: ['BEST', '입문 필수'], lines: ['디자인 시스템,', '처음부터 제대로'], who: '한서윤', tone: ['#1d4ed8', '#1d4ed8'] },
  { slug: 'web-publishing-basics', chip: ['NEW', '2026 개정'], lines: ['HTML·CSS로', '첫 웹페이지'], who: '김도현', tone: ['#0f766e', '#0f766e'] },
  { slug: 'practical-data-visualization', chip: ['실무', '보고서 필수'], lines: ['한눈에 읽히는', '차트 선택법'], who: '이지연', tone: ['#7c3aed', '#6d28d9'] },
  { slug: 'work-automation', chip: ['업무 효율', '노코드'], lines: ['반복 업무,', '이제 자동으로'], who: '박지훈', tone: ['#15803d', '#15803d'] },
  { slug: 'component-workshop', chip: ['심화', '실무 프로젝트'], lines: ['버튼 하나도', '시스템답게'], who: '한서윤', tone: ['#be123c', '#be123c'] },
  { slug: 'web-production-lab', chip: ['실습', '포트폴리오 완성'], lines: ['소개 페이지', '끝까지 완성'], who: '김도현', tone: ['#0369a1', '#0369a1'] },
  { slug: 'figma-auto-layout', chip: ['NEW', '디자이너 추천'], lines: ['안 무너지는', '피그마 파일'], who: '정다은', tone: ['#c2410c', '#c2410c'] },
  { slug: 'ux-writing-basics', chip: ['입문', '기획자·디자이너'], lines: ['버튼 문구 하나로', '달라지는 클릭'], who: '오세린', tone: ['#a21caf', '#a21caf'] },
  { slug: 'javascript-first-steps', chip: ['왕초보', '코딩 첫걸음'], lines: ['클릭 한 번에', '움직이는 화면'], who: '김도현', tone: ['#b45309', '#b45309'] },
  { slug: 'web-accessibility-check', chip: ['체크리스트', '실무 점검'], lines: ['모두가 쓰는 웹,', '접근성 점검'], who: '이준호', tone: ['#334155', '#1e40af'] },
  { slug: 'ai-prompt-for-work', chip: ['NEW', '인기 급상승'], lines: ['퇴근이 빨라지는', 'AI 프롬프트'], who: '문가은', tone: ['#e11d48', '#be123c'] },
  { slug: 'ai-report-draft', chip: ['AI 실무', '직장인 추천'], lines: ['보고서 초안,', 'AI와 30분 완성'], who: '문가은', tone: ['#4338ca', '#4338ca'] },
  { slug: 'spreadsheet-dashboard', chip: ['업무 효율', '엑셀·시트'], lines: ['숫자만 바꾸면', '자동 대시보드'], who: '이지연', tone: ['#047857', '#047857'] },
  { slug: 'design-portfolio-review', chip: ['커리어', '취업·이직'], lines: ['서류 합격하는', '포트폴리오'], who: '오세린', tone: ['#9333ea', '#7e22ce'] },
];

const escape = (text) => text.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

function page(thumb, background) {
  const [chipBg, accent] = thumb.tone;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Thumb; src: url('${pathToFileURL(fontFile)}'); font-weight: 100 900; }
* { margin: 0; box-sizing: border-box; }
html, body { width: ${width}px; height: ${height}px; overflow: hidden; }
body { position: relative; font-family: Thumb, sans-serif; color: #0b1220; letter-spacing: -0.03em; }
.bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.veil { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(255,255,255,.55) 0%, rgba(255,255,255,.18) 46%, rgba(255,255,255,0) 60%); }
.copy { position: absolute; left: 64px; bottom: 92px; width: 400px; }
h1 span { display: block; white-space: nowrap; }
.chip { display: inline-flex; align-items: stretch; height: 44px; border-radius: 8px; overflow: hidden; font-size: 24px; font-weight: 700; margin-bottom: 26px; box-shadow: 0 6px 16px rgba(15,23,42,.12); }
.chip b { display: flex; align-items: center; padding: 0 14px; background: ${chipBg}; color: #fff; font-weight: 800; letter-spacing: 0; }
.chip span { display: flex; align-items: center; padding: 0 14px; background: #0b1220; color: #fff; }
h1 { font-size: 64px; line-height: 1.17; font-weight: 850; letter-spacing: -0.045em; }
h1 em { font-style: normal; color: ${accent}; }
.who { position: absolute; left: 66px; bottom: 44px; font-size: 24px; font-weight: 600; color: rgba(11,18,32,.62); }
</style></head><body>
<img class="bg" src="${pathToFileURL(background)}"><div class="veil"></div>
<div class="copy"><div class="chip"><b>${escape(thumb.chip[0])}</b><span>${escape(thumb.chip[1])}</span></div>
<h1><span>${escape(thumb.lines[0])}</span><span><em>${escape(thumb.lines[1])}</em></span></h1></div>
<script>for (const h of document.querySelectorAll('h1')) { let size = 64; while (size > 46 && [...h.children].some(s => s.scrollWidth > 400)) h.style.fontSize = (size -= 2) + 'px'; }</script>
<div class="who">${escape(thumb.who)} 강사</div>
</body></html>`;
}

function sourceCover(slug) {
  const file = readdirSync(assets).find((name) => name.startsWith(`course-cover-${slug}-`) && name.endsWith('.webp'));
  if (!file) throw new Error(`missing source cover for ${slug}`);
  return join(assets, file);
}

async function render(thumb, work) {
  const background = join(work, `${thumb.slug}-bg.png`);
  await sharp(sourceCover(thumb.slug)).png().toFile(background);
  const htmlFile = join(work, `${thumb.slug}.html`);
  const shot = join(work, `${thumb.slug}.png`);
  writeFileSync(htmlFile, page(thumb, background));
  const result = spawnSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    `--window-size=${width},${height}`, `--screenshot=${shot}`, '--default-background-color=00000000', pathToFileURL(htmlFile).href], { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(`chrome failed for ${thumb.slug}: ${result.stderr}`);
  const bytes = await sharp(readFileSync(shot)).resize(width, height).webp({ quality: 84, effort: 6 }).toBuffer();
  const hash = createHash('sha1').update(bytes).digest('hex').slice(0, 10);
  for (const old of readdirSync(assets).filter((name) => name.startsWith(`course-thumb-${thumb.slug}-`))) unlinkSync(join(assets, old));
  const name = `course-thumb-${thumb.slug}-${hash}.webp`;
  writeFileSync(join(assets, name), bytes);
  return name;
}

const work = mkdtempSync(join(tmpdir(), 'course-thumbs-'));
try {
  const only = process.env.THUMB_ONLY;
  for (const thumb of thumbs.filter((item) => !only || item.slug === only)) console.log(`${thumb.slug}\t${await render(thumb, work)}`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
