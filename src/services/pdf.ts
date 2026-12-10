/**
 * PDF / print export. Native: expo-print renders HTML to a PDF file, then the share sheet opens.
 * Web: the HTML is printed from a hidden iframe (the browser's "Save as PDF").
 */
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { formatDate } from '@/domain/time';
import type { Certificate, Lesson, Module } from '@/types/models';
import { alpha } from '@/theme/tokens';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const baseCss = `
  @page { margin: 18mm 16mm; }
  body { font-family: -apple-system, "Segoe UI", Roboto, "Noto Sans", Arial, sans-serif; color: #17171A; line-height: 1.55; font-size: 12pt; }
  h1 { font-size: 22pt; margin: 0 0 4pt; color: #2F3846; }
  h2 { font-size: 14pt; margin: 18pt 0 6pt; color: #4A5870; border-bottom: 1px solid #ddd; padding-bottom: 3pt; }
  .meta { color: #666; font-size: 10pt; margin-bottom: 12pt; }
  .fact { background: #F8FAFB; border-left: 3px solid #7C8DA6; padding: 6pt 9pt; margin: 6pt 0; }
  table { border-collapse: collapse; width: 100%; }
  td { border-bottom: 1px solid #eee; padding: 4pt 6pt; vertical-align: top; }
  td.y { font-weight: 700; width: 22%; color: #4A5870; }
  .foot { margin-top: 24pt; font-size: 9pt; color: #888; }
`;

export function lessonHtml(lesson: Lesson, module?: Module, kind: 'full' | 'summary' = 'full'): string {
  const theory =
    kind === 'full'
      ? lesson.theory
          .map(
            (s) => `<h2>${esc(s.heading)}</h2>${s.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('')}${(s.untFacts ?? [])
              .map((f) => `<div class="fact"><b>ҰБТ:</b> ${esc(f)}</div>`)
              .join('')}`,
          )
          .join('')
      : '';
  const sum = lesson.summary;
  return `<!doctype html><html lang="kk"><head><meta charset="utf-8"><title>${esc(lesson.title)}</title><style>${baseCss}</style></head><body>
  <h1>${esc(lesson.title)}</h1>
  <div class="meta">TARIH 360 · ${module ? `${module.order}-модуль: ${esc(module.title)} · ` : ''}${kind === 'full' ? 'Толық теория және конспект' : 'Қысқаша конспект'}</div>
  <p>${esc(lesson.intro)}</p>
  ${theory}
  <h2>Негізгі түйіндер</h2><ul>${sum.essentials.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>
  <h2>Маңызды даталар</h2><table>${sum.dates.map((d) => `<tr><td class="y">${esc(d.year)}</td><td>${esc(d.text)}</td></tr>`).join('')}</table>
  ${sum.causeEffect.length ? `<h2>Себеп → салдар</h2><table>${sum.causeEffect.map((c) => `<tr><td>${esc(c.cause)}</td><td>→ ${esc(c.effect)}</td></tr>`).join('')}</table>` : ''}
  <h2>ҰБТ кеңестері</h2><ul>${sum.examTips.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>
  ${lesson.terms.length ? `<h2>Терминдер</h2><table>${lesson.terms.map((t) => `<tr><td class="y">${esc(t.term)}</td><td>${esc(t.definition)}</td></tr>`).join('')}</table>` : ''}
  <div class="foot">Оқу материалы TARIH 360 демо-нұсқасынан экспортталды.</div>
  </body></html>`;
}

export function certificateHtml(c: Certificate): string {
  return `<!doctype html><html lang="kk"><head><meta charset="utf-8"><title>Сертификат ${esc(c.number)}</title><style>
  @page { size: A4 landscape; margin: 0; }
  body { margin: 0; font-family: -apple-system, "Segoe UI", Roboto, Arial, sans-serif; }
  .wrap { box-sizing: border-box; width: 297mm; height: 210mm; padding: 18mm; background: linear-gradient(135deg, #0e0f12, #1a1d23 60%, #272d37); color: #F5F5F7; position: relative; }
  .frame { border: 2px solid ${alpha('accentPale', 0.6)}; border-radius: 18px; height: 100%; box-sizing: border-box; padding: 16mm; text-align: center; }
  .brand { letter-spacing: 6px; color: #D3DBE7; font-weight: 800; font-size: 20pt; }
  h1 { font-size: 34pt; margin: 14mm 0 4mm; }
  .name { font-size: 28pt; font-weight: 700; color: #fff; margin: 6mm 0; }
  .muted { color: #A1A1AA; font-size: 12pt; }
  .demo { position: absolute; top: 24mm; right: 26mm; border: 2px solid #FBBF24; color: #FBBF24; padding: 4px 12px; border-radius: 8px; font-weight: 800; transform: rotate(8deg); }
  </style></head><body><div class="wrap"><div class="frame">
  <div class="demo">ДЕМО</div>
  <div class="brand">TARIH 360</div>
  <h1>СЕРТИФИКАТ</h1>
  <div class="muted">Осы сертификат</div>
  <div class="name">${esc(c.studentName)}</div>
  <div class="muted">«${esc(c.courseTitle)}» курсын толық аяқтағанын растайды.<br/>Қорытынды нәтиже: ${c.finalScore}%</div>
  <p class="muted" style="margin-top:14mm">Берілген күні: ${formatDate(c.issuedAt, true)} · № ${esc(c.number)}</p>
  <p class="muted" style="font-size:9pt">Демонстрациялық құжат: ресми білім беру құжаты емес. Тексеру сервисі прототипте қосылмаған.</p>
  </div></div></body></html>`;
}

function printWeb(html: string) {
  const doc = (globalThis as { document?: Document }).document;
  if (!doc) return;
  const frame = doc.createElement('iframe');
  frame.style.position = 'fixed';
  frame.style.right = '0';
  frame.style.bottom = '0';
  frame.style.width = '0';
  frame.style.height = '0';
  frame.style.border = '0';
  doc.body.appendChild(frame);
  const w = frame.contentWindow;
  if (!w) return;
  w.document.open();
  w.document.write(html);
  w.document.close();
  setTimeout(() => {
    w.focus();
    w.print();
    setTimeout(() => frame.remove(), 1500);
  }, 300);
}

/** Exports HTML as a PDF. Returns a human-readable status. */
export async function exportPdf(html: string, fileTitle: string): Promise<'shared' | 'printed' | 'saved'> {
  if (Platform.OS === 'web') {
    printWeb(html);
    return 'printed';
  }
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: fileTitle, UTI: 'com.adobe.pdf' });
    return 'shared';
  }
  return 'saved';
}
