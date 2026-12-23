/** Opens PDF and PPTX bytes in a browser engine behind one small interface. Runs only inside `SlideDeck`. */
// The self-contained build: Metro cannot resolve the default export of tslib that ECharts needs.
import { buildPresentation, parseZipLazyMedia, PptxViewer, RECOMMENDED_ZIP_LIMITS } from '@aiden0z/pptx-renderer/browser';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.min.mjs';
// Registers the parser on this page: a separate worker file could not be loaded in the native web view.
import 'pdfjs-dist/legacy/build/pdf.worker.min.mjs';
import type { SlideFile } from '@/types/models';

export interface Deck {
  count: number;
  /** Size of a page in its own units; only the ratio matters. */
  size: (index: number) => Promise<{ width: number; height: number }>;
  /** Draws a page `width` CSS pixels wide into an empty element and returns its cleanup. */
  draw: (index: number, into: HTMLElement, width: number) => Promise<() => void>;
  close: () => void;
}

/** Phone browsers refuse larger canvases. */
const MAX_CANVAS_PIXELS = 16_000_000;

async function openPdf(data: ArrayBuffer): Promise<Deck> {
  // pdf.js takes over the buffer it is given, so it gets a copy.
  const task = getDocument({ data: new Uint8Array(data.slice(0)) });
  const pdf = await task.promise;
  const viewport = async (i: number, scale = 1) => (await pdf.getPage(i + 1)).getViewport({ scale });
  return {
    count: pdf.numPages,
    size: (i) => viewport(i),
    draw: async (i, into, width) => {
      const page = await pdf.getPage(i + 1);
      const base = page.getViewport({ scale: 1 });
      const height = (width * base.height) / base.width;
      const density = Math.min(Math.max(window.devicePixelRatio || 1, 2), Math.sqrt(MAX_CANVAS_PIXELS / (width * height)));
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(width * density);
      canvas.height = Math.floor(height * density);
      Object.assign(canvas.style, { display: 'block', width: `${width}px`, height: `${height}px` });
      const render = page.render({ canvas, viewport: page.getViewport({ scale: canvas.width / base.width }) });
      const cancel = () => {
        render.cancel();
        canvas.remove();
      };
      await render.promise;
      into.append(canvas);
      return cancel;
    },
    close: () => void task.destroy(),
  };
}

async function openPptx(data: ArrayBuffer): Promise<Deck> {
  const viewer = new PptxViewer(document.createElement('div'), { externalMedia: 'block', pdfjs: false });
  viewer.load(buildPresentation(await parseZipLazyMedia(data, RECOMMENDED_ZIP_LIMITS), { lazySlides: true }));
  if (!viewer.slideCount) throw new Error('No slides');
  return {
    count: viewer.slideCount,
    size: async () => ({ width: viewer.slideWidth, height: viewer.slideHeight }),
    draw: async (i, into, width) => {
      const handle = viewer.renderThumbnailToContainer(i, into, { width });
      await handle?.ready;
      return () => handle?.dispose();
    },
    close: () => viewer.destroy(),
  };
}

export const openDeck = (kind: SlideFile['kind'], data: ArrayBuffer): Promise<Deck> => (kind === 'pdf' ? openPdf(data) : openPptx(data));
